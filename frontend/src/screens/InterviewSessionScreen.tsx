import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Animated,
  Easing,
  TextInput,
  ActivityIndicator,
  Modal,
  AppState,
  AppStateStatus,
} from 'react-native';

import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
} from 'expo-audio';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { Ionicons, Feather } from '@expo/vector-icons';

import FaceIntegrityMonitor from "../components/FaceIntegrityMonitor";

import {
  submitInterviewAnswer,
  transcribeInterviewAudio,
  recordIntegrityEvent,
  InterviewQuestion,
  IntegrityEventType,
} from '../services/api';

import * as ScreenCapture from 'expo-screen-capture';


const InterviewSessionScreen = ({ navigation, route }: any) => {

  const insets = useSafeAreaInsets();


  const [popup, setPopup] = useState<{
    visible: boolean;
    type: 'warning' | 'error' | 'confirm';
    title: string;
    message: string;
    confirmText?: string;
    onConfirm?: () => void;
  }>({ visible: false, type: 'warning', title: '', message: '' });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = useCallback(
    (
      type: 'warning' | 'error' | 'confirm',
      title: string,
      message: string,
      onConfirm?: () => void,
      confirmText = 'OK'
    ) => {
      popupOpacity.setValue(0);
      popupScale.setValue(0.85);
      setPopup({ visible: true, type, title, message, confirmText, onConfirm });
      Animated.parallel([
        Animated.timing(popupOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(popupScale, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }),
      ]).start();
    },
    [popupOpacity, popupScale]
  );

  const closePopup = (runConfirm = false) => {
    const callback = runConfirm ? popup.onConfirm : undefined;
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(popupScale, { toValue: 0.9, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setPopup((prev) => ({ ...prev, visible: false }));
      if (callback) callback();
    });
  };


  const isScreenFocused = useIsFocused();

  /* =====================================================
     ROUTE DATA
  ===================================================== */

  const { sessionId, question: initialQuestion } =
    route?.params || {};


  /* =====================================================
     SAFETY CHECK
  ===================================================== */

  useEffect(() => {

    if (!sessionId) {

      console.error(
        'InterviewSessionScreen: sessionId is missing'
      );

      showPopup(
        'error',
        'Interview Error',
        'Interview session ID is missing. Please start the interview again.',
        () => navigation.goBack()
      );

    }

    if (!initialQuestion) {

      console.error(
        'InterviewSessionScreen: initialQuestion is missing'
      );

    }

  }, [sessionId, initialQuestion]);


  /* =====================================================
     STATE
  ===================================================== */

  const [question, setQuestion] =
    useState<InterviewQuestion | null>(
      initialQuestion || null
    );

  const [answer, setAnswer] =
    useState('');

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [isRecording, setIsRecording] = useState(false);

  const [isTranscribing, setIsTranscribing] =
    useState(false);

  /* =====================================================
   CAMERA
  ===================================================== */

  const [isCameraEnabled, setIsCameraEnabled] =
    useState(true);

  /* =====================================================
   INTERVIEW INTEGRITY MONITORING
  ===================================================== */

  type PendingIntegrityEvent = {
    eventType: IntegrityEventType;
    description?: string;
    durationSeconds?: number;
    metadata?: Record<string, any>;
  };

  const integrityQueueRef = useRef<
    PendingIntegrityEvent[]
  >([]);

  const integrityProcessingRef = useRef(false);

  const integrityCooldownRef = useRef<
    Record<string, number>
  >({});

  const appStateRef = useRef(AppState.currentState);

  const interviewActiveRef = useRef(true);

  const appBackgroundStartedAtRef =
  useRef<number | null>(null);

  const appSwitchCountRef =
    useRef(0);

  const lastAppBackgroundDurationRef =
    useRef(0);

  const previousFaceStatusRef = useRef<string | null>(null);

  const [cameraFacing, setCameraFacing] =
    useState<'front' | 'back'>('front');

  const [audioLevel, setAudioLevel] = useState(0);
  const noiseFloorRef = useRef(-55);
  const speechActiveRef = useRef(false);
  const meteringSamplesRef = useRef<number[]>([]);
  const recordingActionRef = useRef(false);
  const submitActionRef = useRef(false);
  const mountedRef = useRef(true);

  const audioRecorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });

  // Expo SDK 57 exposes `metering` through RecorderState, not RecordingStatus.
  // Poll it while recording so the waveform reacts to the user's voice.
  const recorderState = useAudioRecorderState(audioRecorder, 250);

  useEffect(() => {
    const metering = recorderState.metering;

    if (!isRecording || typeof metering !== 'number' || !Number.isFinite(metering)) {
      setAudioLevel(0);
      speechActiveRef.current = false;
      return;
    }

    // expo-audio metering is reported in dBFS (normally around -160 .. 0).
    // A fixed low threshold makes normal phone-mic background noise look like
    // speech, so we first learn the local noise floor and then require a clear
    // voice-level jump above it.
    const samples = meteringSamplesRef.current;

    if (samples.length < 8) {
      samples.push(metering);

      if (samples.length === 8) {
        const sorted = [...samples].sort((a, b) => a - b);
        noiseFloorRef.current = sorted[Math.floor(sorted.length / 2)];
      }

      setAudioLevel(0);
      speechActiveRef.current = false;
      return;
    }

    // Slowly adapt the noise floor only when the user is NOT speaking.
    // This prevents the waveform from getting stuck on because of a noisy room.
    if (!speechActiveRef.current && metering < noiseFloorRef.current + 4) {
      noiseFloorRef.current =
        noiseFloorRef.current * 0.92 + metering * 0.08;
    }

    // Speech must be clearly above both the learned room noise and a sensible
    // absolute floor. This is intentionally much higher than the old -54 dBFS
    // threshold that was triggering on background noise.
    const startThreshold = Math.max(
      -38,
      noiseFloorRef.current + 9
    );

    // Slight hysteresis stops the waveform from rapidly flickering at the
    // boundary between speech and silence.
    const stopThreshold = startThreshold - 3;

    if (!speechActiveRef.current && metering >= startThreshold) {
      speechActiveRef.current = true;
    } else if (speechActiveRef.current && metering < stopThreshold) {
      speechActiveRef.current = false;
    }

    if (!speechActiveRef.current) {
      setAudioLevel(0);
      return;
    }

    // Convert the detected speech level to 0..1 for the visualizer.
    const normalized = Math.max(
      0,
      Math.min(1, (metering + 45) / 45)
    );

    setAudioLevel((previous) => {
      if (Math.abs(previous - normalized) < 0.05) {
        return previous;
      }

      return normalized;
    });
  }, [isRecording, recorderState.metering]);

  const [questionStartTime, setQuestionStartTime] =
    useState(Date.now());

  const [questionNumber, setQuestionNumber] =
    useState(
      initialQuestion?.question_number || 1
    );

  const [totalQuestions, setTotalQuestions] =
    useState(1);


  /* =====================================================
     INTERVIEW TIMER
  ===================================================== */

  const interviewStartTimeRef = useRef<number>(
    initialQuestion?.asked_at
      ? new Date(initialQuestion.asked_at).getTime()
      : Date.now()
  );

  const [elapsedSeconds, setElapsedSeconds] =
    useState(() => {

      const startTime =
        initialQuestion?.asked_at
          ? new Date(
              initialQuestion.asked_at
            ).getTime()
          : Date.now();

      return Math.max(
        0,
        Math.floor(
          (Date.now() - startTime) / 1000
        )
      );
    });


  /* =====================================================
     ANIMATIONS
  ===================================================== */

  const fadeAnim =
    useRef(new Animated.Value(0)).current;

  const slideAnim =
    useRef(new Animated.Value(20)).current;

  const waveAnims =
    useRef(
      [...Array(10)].map(
        () => new Animated.Value(0.3)
      )
    ).current;

  /* =====================================================
   SEND INTEGRITY EVENT
  ===================================================== */

  const sendIntegrityEvent = useCallback(async (
    eventType: IntegrityEventType,
    description?: string,
    durationSeconds?: number,
    metadata?: Record<string, any>
  ) => {

    if (!sessionId || !interviewActiveRef.current || !mountedRef.current) {
      return;
    }

    const phase =
      metadata?.phase || 'default';

    /*
     * Cooldown is keyed by event + phase.
     *
     * This is important for APP_BACKGROUND because:
     * background_started
     * and
     * background_completed
     * are two different observations.
     */
    const cooldownKey =
      `${eventType}:${phase}`;

    const now = Date.now();
    const lastSent =
      integrityCooldownRef.current[cooldownKey] || 0;

    /*
     * Keep the normal 10-second client cooldown,
     * but do not let it collapse different APP_BACKGROUND phases.
     */
    if (
      now - lastSent < 10000 &&
      !(
        eventType === 'APP_BACKGROUND' &&
        (
          phase === 'background_started' ||
          phase === 'background_completed'
        )
      )
    ) {
      console.log(
        `⏳ Integrity event skipped due to cooldown: ${eventType}:${phase}`
      );
      return;
    }

    /*
     * Avoid stacking the exact same event/phase repeatedly.
     */
    const alreadyQueued =
      integrityQueueRef.current.some(
        (item) =>
          item.eventType === eventType &&
          (
            item.metadata?.phase ||
            'default'
          ) === phase
      );

    if (alreadyQueued) {
      console.log(
        `⏳ Integrity event already queued: ${eventType}:${phase}`
      );
      return;
    }

    integrityQueueRef.current.push({
      eventType,
      description,
      durationSeconds,
      metadata,
    });

    /*
     * Another request is already processing the queue.
     * It will pick this event up.
     */
    if (integrityProcessingRef.current) {
      return;
    }

    integrityProcessingRef.current = true;

    try {
      while (
        integrityQueueRef.current.length > 0 &&
        interviewActiveRef.current
      ) {
        const event =
          integrityQueueRef.current.shift();

        if (!event) {
          continue;
        }

        const eventPhase =
          event.metadata?.phase ||
          'default';

        const eventCooldownKey =
          `${event.eventType}:${eventPhase}`;

        integrityCooldownRef.current[
          eventCooldownKey
        ] = Date.now();

        console.log(
          '🚨 INTEGRITY EVENT:',
          event.eventType,
          {
            description:
              event.description,
            durationSeconds:
              event.durationSeconds,
            metadata:
              event.metadata,
          }
        );

        const result =
          await recordIntegrityEvent(
            sessionId,
            {
              event_type:
                event.eventType,
              description:
                event.description,
              duration_seconds:
                event.durationSeconds,
              metadata:
                event.metadata,
            }
          );

        console.log(
          '✅ INTEGRITY RESPONSE:',
          JSON.stringify(
            result,
            null,
            2
          )
        );

        /*
         * Backend decides:
         * continue / warning / terminate.
         */
        if (result?.action === 'warning' && mountedRef.current && interviewActiveRef.current) {
          showPopup(
            'warning',
            'Interview Integrity Warning',
            result?.message ||
              'Please remain focused on the interview and keep your camera and microphone available.'
          );
        }

        if (result?.action === 'terminate') {
          interviewActiveRef.current = false;
          integrityQueueRef.current = [];

          showPopup(
            'error',
            'Interview Terminated',
            result?.message ||
              'The interview has been terminated because of an integrity violation.',
            () => navigation.goBack()
          );

          break;
        }
      }
    } catch (error: any) {
      /*
       * Integrity monitoring must NEVER crash
       * or block the interview.
       */
      console.error(
        '❌ INTEGRITY EVENT ERROR:',
        error?.response?.data ||
          error?.message ||
          error
      );
    } finally {
      integrityProcessingRef.current =
        false;
    }
  }, [navigation, sessionId]);


  /* =====================================================
   SCREEN CAPTURE PROTECTION
  ===================================================== */

  useEffect(() => {
    let mounted = true;

    const enableProtection = async () => {
      try {
        await ScreenCapture.preventScreenCaptureAsync(
          'rojgarx-interview'
        );

        if (mounted) {
          console.log(
            '🔒 SCREEN CAPTURE PROTECTION ENABLED'
          );
        }
      } catch (error) {
        console.error(
          'SCREEN CAPTURE PROTECTION ERROR:',
          error
        );
      }
    };

    enableProtection();

    return () => {
      mounted = false;

      ScreenCapture.allowScreenCaptureAsync(
        'rojgarx-interview'
      ).catch(() => {});
    };
  }, []);

  /* =====================================================
     NATIVE RESOURCE LIFECYCLE
     Release microphone resources whenever this screen loses focus.
     The camera itself is unmounted while unfocused in the JSX below.
  ===================================================== */

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (isScreenFocused) return;

    const releaseAudio = async () => {
      try {
        if (audioRecorder.isRecording) {
          await audioRecorder.stop();
        }
      } catch (error) {
        console.warn('⚠️ AUDIO CLEANUP ERROR:', error);
      } finally {
        try {
          await setAudioModeAsync({
            allowsRecording: false,
            playsInSilentMode: true,
          });
        } catch (error) {
          console.warn('⚠️ AUDIO MODE CLEANUP ERROR:', error);
        }
      }

      recordingActionRef.current = false;
      speechActiveRef.current = false;
      meteringSamplesRef.current = [];

      if (mountedRef.current) {
        setIsRecording(false);
        setIsTranscribing(false);
        setAudioLevel(0);
      }
    };

    void releaseAudio();
  }, [isScreenFocused, audioRecorder]);


  /* =====================================================
   PRODUCTION APP SWITCH / FOCUS MONITOR
===================================================== */

useEffect(() => {
  const handleAppStateChange = (
    nextAppState: AppStateStatus
  ) => {
    if (!mountedRef.current || !isScreenFocused) {
      appStateRef.current = nextAppState;
      return;
    }

    const previousState =
      appStateRef.current;

    console.log(
      '📱 APP STATE:',
      previousState,
      '→',
      nextAppState
    );

    /*
     * USER LEFT INTERVIEW
     */
    if (
      previousState === 'active' &&
      nextAppState !== 'active' &&
      interviewActiveRef.current
    ) {
      appBackgroundStartedAtRef.current =
        Date.now();

      appSwitchCountRef.current += 1;

      console.log(
        '🚨 INTERVIEW LEFT',
        {
          switchCount:
            appSwitchCountRef.current,
          nextState: nextAppState,
        }
      );

      /*
       * Immediately record that the app was
       * backgrounded.
       *
       * Duration will be calculated when the
       * candidate returns.
       */
      sendIntegrityEvent(
        'APP_BACKGROUND',
        'Interview application moved to background.',
        0,
        {
          previous_state: previousState,
          next_state: nextAppState,
          platform: Platform.OS,
          switch_count:
            appSwitchCountRef.current,
          phase: 'background_started',
        }
      );
    }

    /*
     * USER RETURNED
     */
    if (
      previousState !== 'active' &&
      nextAppState === 'active' &&
      interviewActiveRef.current
    ) {
      const startedAt =
        appBackgroundStartedAtRef.current;

      const durationSeconds =
        startedAt
          ? Math.max(
              0,
              Math.round(
                (Date.now() - startedAt) /
                  1000
              )
            )
          : 0;

      lastAppBackgroundDurationRef.current =
        durationSeconds;

      console.log(
        '✅ RETURNED TO INTERVIEW',
        {
          durationSeconds,
          switchCount:
            appSwitchCountRef.current,
        }
      );

      /*
       * Record the actual time spent outside
       * the interview.
       */
      sendIntegrityEvent(
        'APP_BACKGROUND',
        'Candidate returned after leaving the interview.',
        durationSeconds,
        {
          previous_state: previousState,
          next_state: nextAppState,
          platform: Platform.OS,
          switch_count:
            appSwitchCountRef.current,
          phase: 'background_completed',
        }
      );

      appBackgroundStartedAtRef.current =
        null;
    }

    appStateRef.current =
      nextAppState;
  };

  const subscription =
    AppState.addEventListener(
      'change',
      handleAppStateChange
    );

  return () => {
    subscription.remove();
  };
}, [sessionId]);


  /* =====================================================
   SCREEN LOAD
  ===================================================== */

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),

      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);


  /* =====================================================
     REAL-TIME AUDIO WAVEFORM
  ===================================================== */

  const isVoiceDetected = isRecording && audioLevel > 0.10;

  useEffect(() => {
    if (!isVoiceDetected) {
      waveAnims.forEach((anim) => {
        anim.stopAnimation();
        anim.setValue(0.08);
      });
      return;
    }

    const animations = waveAnims.map((anim, index) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 0.7 + Math.random() * 0.8,
            duration: 150 + index * 16,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.25 + Math.random() * 0.35,
            duration: 130 + index * 12,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return loop;
    });

    return () => animations.forEach((animation) => animation.stop());
  }, [isVoiceDetected]);

  /* =====================================================
     REAL INTERVIEW TIMER
  ===================================================== */

  useEffect(() => {

    const updateTimer = () => {

      const elapsed = Math.max(
        0,
        Math.floor(
          (Date.now() -
            interviewStartTimeRef.current) /
            1000
        )
      );

      setElapsedSeconds(elapsed);
    };

    updateTimer();

    const timer = setInterval(
      updateTimer,
      1000
    );

    return () => {
      clearInterval(timer);
    };

  }, []);



  /* =====================================================
     FORMAT INTERVIEW TIMER
  ===================================================== */

  const formatInterviewTime = (
    totalSeconds: number
  ) => {

    const hours = Math.floor(
      totalSeconds / 3600
    );

    const minutes = Math.floor(
      (totalSeconds % 3600) / 60
    );

    const seconds =
      totalSeconds % 60;

    if (hours > 0) {

      return `${String(hours).padStart(2, '0')}:${String(
        minutes
      ).padStart(
        2,
        '0'
      )}:${String(seconds).padStart(
        2,
        '0'
      )}`;

    }

    return `${String(minutes).padStart(
      2,
      '0'
    )}:${String(seconds).padStart(
      2,
      '0'
    )}`;
  };


  /* =====================================================
     QUESTION CONTEXT
     
     This uses the metadata already attached to the
     current interview question.

     project = resume/project context
     skill   = skill/context being evaluated
     difficulty = question difficulty
  ===================================================== */

  const hasProjectContext =
    Boolean(
      question?.project &&
      question.project.trim()
    );

  const hasSkillContext =
    Boolean(
      question?.skill &&
      question.skill.trim()
    );

  const questionSource =
    hasProjectContext
      ? 'PROJECT-BASED'
      : hasSkillContext
      ? 'SKILL-BASED'
      : 'GENERAL';


  /* =====================================================
     FACE INTEGRITY CALLBACK
  ===================================================== */

  const handleFaceStatusChange = useCallback(
    (status: string, faceCount: number) => {
      const previousStatus = previousFaceStatusRef.current;
      previousFaceStatusRef.current = status;

      if (status === 'SINGLE_FACE_DETECTED') {
        if (previousStatus === 'NO_FACE_DETECTED') {
          void sendIntegrityEvent(
            'FACE_REAPPEARED',
            "Candidate's face was detected again after being absent.",
            undefined,
            {
              face_count: faceCount,
              camera_facing: cameraFacing,
              source: 'face_detector',
            }
          );
        }
        return;
      }

      if (status === 'NO_FACE_DETECTED') {
        void sendIntegrityEvent(
          'FACE_NOT_DETECTED',
          "Candidate's face was not detected by the camera.",
          undefined,
          {
            face_count: 0,
            camera_facing: cameraFacing,
            source: 'face_detector',
          }
        );
        return;
      }

      if (status === 'MULTIPLE_FACES_DETECTED') {
        void sendIntegrityEvent(
          'MULTIPLE_FACES',
          `Multiple faces detected during interview (${faceCount}).`,
          undefined,
          {
            face_count: faceCount,
            camera_facing: cameraFacing,
            source: 'face_detector',
          }
        );
      }
    },
    [cameraFacing, sendIntegrityEvent]
  );


  /* =====================================================
     START AUDIO RECORDING
  ===================================================== */

  const startRecording = async () => {
    if (recordingActionRef.current) return;
    if (!isScreenFocused || isSubmitting || isTranscribing) return;

    recordingActionRef.current = true;

    try {
      const permission = await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        showPopup(
          'warning',
          'Microphone Permission',
          'Microphone permission is required to record your answer.'
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      noiseFloorRef.current = -55;
      speechActiveRef.current = false;
      meteringSamplesRef.current = [];

      if (mountedRef.current) {
        setAudioLevel(0);
        setIsRecording(true);
        setAnswer('');
      }

      console.log('🎙️ Recording started');
    } catch (error) {
      console.error('❌ START RECORDING ERROR:', error);

      try {
        if (audioRecorder.isRecording) await audioRecorder.stop();
      } catch {}

      try {
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
      } catch {}

      if (mountedRef.current) {
        setIsRecording(false);
        showPopup(
          'error',
          'Microphone Unavailable',
          'The microphone could not be started. Please try again.'
        );
      }
    } finally {
      recordingActionRef.current = false;
    }
  };


  /* =====================================================
    TRANSCRIPTION HELPERS
  ===================================================== */

  const wait = (milliseconds: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, milliseconds);
    });


  const getTranscriptionErrorMessage = (error: any) => {
    const status = error?.response?.status;
    const detail = error?.response?.data?.detail;
    const message = error?.response?.data?.message;

    if (status === 413) {
      return 'The recording is too large. Please give a shorter answer and try again.';
    }

    if (status === 408 || status === 504) {
      return 'The transcription service took too long to respond. Please try again.';
    }

    if (status >= 500) {
      return 'The transcription service is temporarily unavailable. Please try again.';
    }

    if (
      typeof detail === 'string' &&
      detail.trim()
    ) {
      return detail;
    }

    if (
      typeof message === 'string' &&
      message.trim()
    ) {
      return message;
    }

    if (
      error?.message === 'Network Error' ||
      error?.code === 'ERR_NETWORK'
    ) {
      return 'Unable to reach the transcription service. Please check your internet connection and try again.';
    }

    return 'Unable to transcribe your answer. You can try again or type your answer manually.';
  };


  /*
  * Production-safe transcription retry.
  *
  * Android sometimes needs a short amount of time
  * after audioRecorder.stop() to completely flush
  * the M4A file.
  */
  const transcribeWithRetry = async (
    uri: string
  ) => {

    let lastError: any = null;

    const MAX_ATTEMPTS = 2;

    for (
      let attempt = 1;
      attempt <= MAX_ATTEMPTS;
      attempt += 1
    ) {

      try {

        console.log(
          `🔄 TRANSCRIPTION ATTEMPT ${attempt}/${MAX_ATTEMPTS}`
        );

        const result =
          await transcribeInterviewAudio(uri);

        /*
        * Important:
        * If transcription succeeded, immediately
        * return. No retry / error handling after this.
        */

        console.log(
          '✅ TRANSCRIPTION SUCCESS'
        );

        return result;

      } catch (error: any) {

        lastError = error;

        const status =
          error?.response?.status;

        const code =
          error?.code;

        const message =
          error?.message;

        const isNetworkError =
          code === 'ERR_NETWORK' ||
          message === 'Network Error' ||
          !error?.response;

        /*
        * 4xx validation errors should NOT be retried.
        *
        * Example:
        * 422 Field required
        *
        * That means the request itself is invalid.
        */
        const isClientValidationError =
          status >= 400 &&
          status < 500 &&
          status !== 408 &&
          status !== 429;

        const isRetryable =
          isNetworkError ||
          status === 408 ||
          status === 429 ||
          status >= 500;

        /*
        * If this is the final attempt OR the error
        * is definitely not retryable, stop here.
        */

        if (
          attempt === MAX_ATTEMPTS ||
          isClientValidationError ||
          !isRetryable
        ) {

          console.error(
            '❌ TRANSCRIPTION FAILED:',
            {
              attempt,
              status,
              code,
              message,
            }
          );

          throw error;
        }

        /*
        * Temporary failure.
        *
        * Do NOT show an Alert.
        * Do NOT mark transcription as failed yet.
        */

        console.warn(
          `⚠️ Temporary transcription failure. Retrying...`
        );

        console.warn({
          attempt,
          code,
          message,
          status,
        });

        /*
        * Give Android/network time to settle
        * before retrying the upload.
        */
        await wait(1500);
      }
    }

    throw lastError;
  };


  /* =====================================================
    STOP AUDIO RECORDING
  ===================================================== */

  const stopRecording = async () => {

    if (recordingActionRef.current) {
      return;
    }

    if (
      !isRecording &&
      !audioRecorder.isRecording
    ) {
      return;
    }

    recordingActionRef.current = true;

    if (mountedRef.current) {
      setIsRecording(false);
      setAudioLevel(0);
      setIsTranscribing(true);
    }

    speechActiveRef.current = false;
    meteringSamplesRef.current = [];

    let audioUri: string | null = null;

    try {

      console.log(
        '🛑 Stopping recording...'
      );

      /*
      * --------------------------------------------------
      * STEP 1
      * Stop recorder
      * --------------------------------------------------
      */

      if (audioRecorder.isRecording) {

        await audioRecorder.stop();

      }

      /*
      * --------------------------------------------------
      * STEP 2
      * Get generated audio URI
      * --------------------------------------------------
      */

      audioUri =
        audioRecorder.uri ?? null;

      if (!audioUri) {

        throw new Error(
          'Recorded audio URI is missing.'
        );

      }

      console.log(
        '🎧 Audio URI:',
        audioUri
      );

      /*
      * --------------------------------------------------
      * STEP 3
      * IMPORTANT ANDROID FIX
      *
      * Android can return the URI slightly before
      * the M4A file has completely finished flushing.
      *
      * Waiting here prevents the first multipart
      * upload from randomly producing ERR_NETWORK.
      * --------------------------------------------------
      */

      console.log(
        '⏳ Finalizing audio file...'
      );

      await wait(1000);

      console.log(
        '✅ Audio file finalized'
      );

      /*
      * --------------------------------------------------
      * STEP 4
      * Release microphone mode BEFORE network request.
      *
      * Camera remains untouched.
      * --------------------------------------------------
      */

      try {

        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });

      } catch (audioModeError) {

        console.warn(
          '⚠️ Audio mode restore warning:',
          audioModeError
        );

      }

      /*
      * --------------------------------------------------
      * STEP 5
      * Transcription
      * --------------------------------------------------
      */

      console.log(
        '🔄 Starting transcription...'
      );

      const result =
        await transcribeWithRetry(
          audioUri
        );

      /*
      * --------------------------------------------------
      * STEP 6
      * Validate response
      * --------------------------------------------------
      */

      console.log(
        '📝 TRANSCRIPTION RESULT:',
        JSON.stringify(
          result,
          null,
          2
        )
      );

      const transcript =
        result?.transcript?.trim();

      if (!transcript) {

        if (
          mountedRef.current &&
          isScreenFocused
        ) {

          showPopup(
            'warning',
            'No Speech Detected',
            'We could not detect speech in that recording. Please try again or type your answer manually.'
          );

        }

        return;
      }

      /*
      * --------------------------------------------------
      * STEP 7
      * Put transcript into answer box
      * --------------------------------------------------
      */

      if (
        mountedRef.current &&
        isScreenFocused
      ) {

        setAnswer(
          transcript
        );

        console.log(
          '✅ Transcript inserted into answer box'
        );

      }

    } catch (error: any) {

      /*
      * At this point BOTH attempts failed,
      * so this is a real transcription failure.
      */

      console.error(
        '❌ TRANSCRIPTION FAILED AFTER RETRIES:',
        {
          status:
            error?.response?.status,
          data:
            error?.response?.data,
          message:
            error?.message,
          code:
            error?.code,
        }
      );

      if (
        mountedRef.current &&
        isScreenFocused
      ) {

        showPopup(
          'error',
          'Transcription Failed',
          getTranscriptionErrorMessage(error)
        );

      }

    } finally {

      /*
      * --------------------------------------------------
      * ALWAYS RESTORE AUDIO STATE
      * --------------------------------------------------
      */

      try {

        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });

      } catch (error) {

        console.warn(
          '⚠️ Final audio mode cleanup failed:',
          error
        );

      }

      if (mountedRef.current) {

        setIsRecording(false);

        setIsTranscribing(false);

        setAudioLevel(0);

      }

      recordingActionRef.current = false;

    }
  };


  /* =====================================================
    TOGGLE RECORDING
  ===================================================== */

  const handleMicPress = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  /* =====================================================
   CAMERA CONTROLS
  ===================================================== */

  const handleCameraPress = () => {
  const nextState = !isCameraEnabled;

  setIsCameraEnabled(nextState);

  if (!nextState) {
    sendIntegrityEvent(
      'CAMERA_DISABLED',
      'Candidate manually disabled the camera.',
      undefined,
      {
        source: 'camera_button',
        camera_facing: cameraFacing,
      }
    );
  } else {
    sendIntegrityEvent(
      'CAMERA_RESTORED',
      'Candidate restored the camera.',
      undefined,
      {
        source: 'camera_button',
        camera_facing: cameraFacing,
      }
    );
  }
};

  const handleCameraFlip = () => {
    if (
      !isScreenFocused ||
      !isCameraEnabled ||
      isSubmitting ||
      isTranscribing ||
      isRecording
    ) {
      return;
    }

    setCameraFacing((previous) =>
      previous === 'front' ? 'back' : 'front'
    );
  };

  /* =====================================================
     SUBMIT ANSWER
  ===================================================== */

  const handleSubmitAnswer = async () => {

    if (!sessionId) {
      showPopup('error', 'Interview Error', 'Session ID is missing. Please restart the interview.');
      return;
    }


    if (!question?.id) {
      showPopup('error', 'Interview Error', 'Question ID is missing. Please restart the interview.');
      return;
    }


    if (!answer.trim()) {
      showPopup('warning', 'Answer Required', 'Please provide an answer before continuing.');
      return;
    }


    if (isSubmitting) {
      return;
    }


    try {

      setIsSubmitting(true);


      /* =================================================
         CALCULATE RESPONSE DURATION
      ================================================= */

      const responseDurationSeconds =
        Math.max(
          0,
          Math.floor(
            (Date.now() - questionStartTime) /
              1000
          )
        );


      console.log(
        '================================'
      );

      console.log(
        'SUBMITTING INTERVIEW ANSWER'
      );

      console.log({
        sessionId,
        questionId: question.id,
        transcript: answer.trim(),
        responseDurationSeconds,

        // Question context
        category: question.category,
        difficulty: question.difficulty,
        skill: question.skill,
        project: question.project,
        questionSource,
      });

      console.log(
        '================================'
      );


      /* =================================================
         API CALL
      ================================================= */

      const response =
        await submitInterviewAnswer(
          sessionId,
          question.id,
          answer.trim(),
          responseDurationSeconds
        );


      console.log(
        '================================'
      );

      console.log(
        'ANSWER RESPONSE:'
      );

      console.log(
        JSON.stringify(
          response,
          null,
          2
        )
      );

      console.log(
        '================================'
      );


      /* =================================================
         INTERVIEW COMPLETED
      ================================================= */

      if (
        response?.interview_completed ===
        true
      ) {

        interviewActiveRef.current = false;

        const finalSessionId =
          response?.session?.id ||
          sessionId;


        console.log(
          '================================'
        );

        console.log(
          'INTERVIEW COMPLETED'
        );

        console.log(
          'FINAL SESSION ID:',
          finalSessionId
        );

        console.log(
          '================================'
        );


        if (!finalSessionId) {
          showPopup('error', 'Interview Error', 'Interview completed, but session ID could not be found.');
          return;
        }


        navigation.replace(
          'InterviewCompleted',
          {
            sessionId:
              finalSessionId,
          }
        );


        return;
      }


      /* =================================================
         NEXT QUESTION
      ================================================= */

      if (response?.next_question) {

        const nextQuestion =
          response.next_question;


        console.log(
          'NEXT QUESTION:',
          JSON.stringify(
            nextQuestion,
            null,
            2
          )
        );


        console.log(
          'NEXT QUESTION CONTEXT:',
          {
            category:
              nextQuestion.category,

            difficulty:
              nextQuestion.difficulty,

            skill:
              nextQuestion.skill,

            project:
              nextQuestion.project,

            source:
              nextQuestion.project
                ? 'PROJECT-BASED'
                : nextQuestion.skill
                ? 'SKILL-BASED'
                : 'GENERAL',
          }
        );


        setQuestion(
          nextQuestion
        );


        setQuestionNumber(
          nextQuestion.question_number
        );


        setTotalQuestions(
          response?.session?.total_questions ||
          totalQuestions
        );


        setAnswer('');


        setQuestionStartTime(
          Date.now()
        );


        return;
      }


      /* =================================================
         NO NEXT QUESTION
      ================================================= */

      showPopup('error', 'Interview Error', 'No next question was returned by the server.');


    } catch (error: any) {

      console.log(
        '================================'
      );

      console.log(
        'SUBMIT ANSWER ERROR:'
      );

      console.log(
        error?.response?.data ||
        error?.message ||
        error
      );

      console.log(
        '================================'
      );


      showPopup(
        'error',
        'Submission Failed',
        error?.response?.data?.detail || 'Unable to submit your answer. Please try again.'
      );


    } finally {

      setIsSubmitting(false);

    }

  };


  /* =====================================================
     END INTERVIEW
  ===================================================== */

    const handleEndCall = () => {
    showPopup(
      'confirm',
      'End Interview?',
      'Are you sure you want to end the interview?',
      () => {
        interviewActiveRef.current = false;
        integrityQueueRef.current = [];
        navigation.goBack();
      },
      'End Interview'
    );
  };


  /* =====================================================
     NO QUESTION SAFETY UI
  ===================================================== */

  if (!question) {

    return (

      <View
        style={[
          styles.mainContainer,
          {
            paddingTop:
              insets.top,
          },
        ]}
      >

        <View
          style={styles.errorContainer}
        >

          <Text
            style={styles.errorTitle}
          >
            Interview Error
          </Text>

          <Text
            style={styles.errorMessage}
          >
            Unable to load the interview question.
          </Text>

          <TouchableOpacity
            style={styles.errorButton}
            onPress={() =>
              navigation.goBack()
            }
          >

            <Text
              style={
                styles.errorButtonText
              }
            >
              Go Back
            </Text>

          </TouchableOpacity>

        </View>

      </View>

    );

  }


  /* =====================================================
     UI
  ===================================================== */

  return (

    <View
      style={[
        styles.mainContainer,
        {
          paddingTop:
            insets.top,

          paddingBottom:
            insets.bottom > 0
              ? insets.bottom + 10
              : 20,
        },
      ]}
    >

      {/* =================================================
          HEADER
      ================================================= */}

      <View style={styles.header}>

        <TouchableOpacity
          onPress={() =>
            navigation.goBack()
          }
          activeOpacity={0.7}
          style={styles.iconButton}
        >

          <Ionicons
            name="arrow-back"
            size={24}
            color="#FFFFFF"
          />

        </TouchableOpacity>


        <View
          style={
            styles.questionCounter
          }
        >

          <Text
            style={
              styles.questionCounterText
            }
          >
            Question {questionNumber}
            {totalQuestions > 1
              ? ` / ${totalQuestions}`
              : ''}
          </Text>

        </View>


        <View
          style={styles.timerContainer}
        >

          <Feather
            name="clock"
            size={14}
            color="#FF6B00"
          />

          <Text
            style={styles.timerText}
          >
            {formatInterviewTime(
              elapsedSeconds
            )}
          </Text>

        </View>

      </View>


      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.contentWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >

        {/* =================================================
            QUESTION CARD
        ================================================= */}

        <View
          style={styles.questionCard}
        >

          <Text
            style={styles.categoryText}
          >
            {question.category?.toUpperCase()}
          </Text>

          <Text
            style={styles.questionText}
          >
            {question.question_text}
          </Text>

        </View>


        {/* =================================================
            RESUME / QUESTION CONTEXT
        ================================================= */}

        <View
          style={styles.contextCard}
        >

          <View
            style={styles.contextHeader}
          >

            <View
              style={styles.contextTitleRow}
            >

              <Ionicons
                name="document-text-outline"
                size={17}
                color="#FF6B00"
              />

              <Text
                style={styles.contextTitle}
              >
                Question Context
              </Text>

            </View>

            <View
              style={styles.sourceBadge}
            >

              <Text
                style={styles.sourceBadgeText}
              >
                {questionSource}
              </Text>

            </View>

          </View>


          <View
            style={styles.contextDivider}
          />


          <View
            style={styles.contextItems}
          >

            {hasProjectContext && (

              <View
                style={styles.contextItem}
              >

                <View
                  style={styles.contextIcon}
                >

                  <Ionicons
                    name="folder-outline"
                    size={16}
                    color="#A78BFA"
                  />

                </View>

                <View
                  style={styles.contextTextContainer}
                >

                  <Text
                    style={styles.contextLabel}
                  >
                    PROJECT
                  </Text>

                  <Text
                    style={styles.contextValue}
                    numberOfLines={1}
                  >
                    {question.project}
                  </Text>

                </View>

              </View>

            )}


            {hasSkillContext && (

              <View
                style={styles.contextItem}
              >

                <View
                  style={styles.contextIcon}
                >

                  <Ionicons
                    name="code-slash-outline"
                    size={16}
                    color="#38BDF8"
                  />

                </View>

                <View
                  style={styles.contextTextContainer}
                >

                  <Text
                    style={styles.contextLabel}
                  >
                    SKILL
                  </Text>

                  <Text
                    style={styles.contextValue}
                    numberOfLines={1}
                  >
                    {question.skill}
                  </Text>

                </View>

              </View>

            )}


            <View
              style={styles.contextItem}
            >

              <View
                style={styles.contextIcon}
              >

                <Ionicons
                  name="speedometer-outline"
                  size={16}
                  color="#FBBF24"
                />

              </View>

              <View
                style={styles.contextTextContainer}
              >

                <Text
                  style={styles.contextLabel}
                >
                  DIFFICULTY
                </Text>

                <Text
                  style={styles.contextValue}
                >
                  {question.difficulty || 'Not specified'}
                </Text>

              </View>

            </View>

          </View>

        </View>


        {/* =================================================
                LIVE CAMERA
            ================================================= */}

            <View style={styles.videoContainer}>
              {isScreenFocused && isCameraEnabled ? (
                <FaceIntegrityMonitor
                  enabled={isScreenFocused && isCameraEnabled}
                  cameraFacing={cameraFacing}
                  showDebug={false}
                  onStatusChange={handleFaceStatusChange}
                />
              ) : (
                <View style={styles.cameraOffContainer}>
                  <Ionicons
                    name="videocam-off-outline"
                    size={42}
                    color="#64748B"
                  />
                  <Text style={styles.cameraOffText}>
                    {isCameraEnabled ? 'Camera paused' : 'Camera is off'}
                  </Text>
                  <Text style={styles.cameraOffSubText}>
                    {isCameraEnabled
                      ? 'Camera will resume when the interview screen is active'
                      : 'Tap the camera button to turn it on'}
                  </Text>
                </View>
              )}
            </View>


        {/* =================================================
            WAVEFORM
        ================================================= */}

        <View
          style={[
            styles.waveformSection,
            !isRecording && styles.waveformHidden,
          ]}
        >
          {isRecording ? (
            <>
              <View style={styles.wavesContainer}>
                {[...waveAnims, ...[...waveAnims].reverse()].map((anim, i) => (
                  <Animated.View
                    key={i}
                    style={[
                      styles.waveBar,
                      {
                        transform: [{ scaleY: anim }],
                        opacity: isVoiceDetected
                          ? i % 2 === 0 ? 0.95 : 0.65
                          : 0.18,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.listeningText}>
                {isVoiceDetected
                  ? 'Listening... Tap mic to stop'
                  : 'Listening... Speak to answer'}
              </Text>
            </>
          ) : (
            <Text style={styles.listeningText}>
              {isTranscribing
                ? 'Transcribing...'
                : answer
                ? 'Transcript ready'
                : 'Tap mic to answer'}
            </Text>
          )}
        </View>

        {/* =================================================
            ANSWER INPUT
        ================================================= */}

        <TextInput
          value={answer}
          onChangeText={setAnswer}
          placeholder="Type your answer here..."
          placeholderTextColor="#64748B"
          multiline
          style={styles.answerInput}
          textAlignVertical="top"
          editable={
            !isSubmitting &&
            !isRecording &&
            !isTranscribing
          }
        />


        {/* =================================================
            CONTROLS
        ================================================= */}

        <View
          style={styles.controlsContainer}
        >

          <TouchableOpacity
            style={[
              styles.controlBtn,
              isRecording && styles.recordingBtn,
              (isSubmitting || isTranscribing) &&
                styles.controlBtnDisabled,
            ]}
            activeOpacity={0.7}
            onPress={handleMicPress}
            disabled={
              isSubmitting ||
              isTranscribing
            }
          >
            {isTranscribing ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Feather
                name={
                  isRecording
                    ? 'mic'
                    : 'mic-off'
                }
                size={22}
                color="#FFFFFF"
              />
            )}
          </TouchableOpacity>


          <TouchableOpacity
            style={[
              styles.controlBtn,
              isCameraEnabled && styles.cameraActiveBtn,
              (isSubmitting || isTranscribing) &&
                styles.controlBtnDisabled,
            ]}
            activeOpacity={0.7}
            onPress={handleCameraPress}
            disabled={
              isSubmitting ||
              isTranscribing
            }
          >
            <Feather
              name={
                isCameraEnabled
                  ? 'video'
                  : 'video-off'
              }
              size={22}
              color="#FFFFFF"
            />
          </TouchableOpacity>


          <TouchableOpacity
            style={[
              styles.controlBtn,
              !isCameraEnabled &&
                styles.controlBtnDisabled,
            ]}
            activeOpacity={0.7}
            onPress={handleCameraFlip}
            disabled={
              !isCameraEnabled ||
              isSubmitting ||
              isTranscribing
            }
          >
            <Ionicons
              name="camera-reverse-outline"
              size={24}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* Submit */}

          <TouchableOpacity
            style={[
              styles.submitBtn,
              (isSubmitting ||
                isRecording ||
                isTranscribing) &&
                styles.submitBtnDisabled,
            ]}
            activeOpacity={0.8}
            onPress={
              handleSubmitAnswer
            }
            disabled={
              isSubmitting ||
              isRecording ||
              isTranscribing
            }
          >

            {isSubmitting ? (

              <ActivityIndicator
                color="#FFFFFF"
              />

            ) : (

              <Feather
                name="arrow-right"
                size={24}
                color="#FFFFFF"
              />

            )}

          </TouchableOpacity>

        </View>


        {/* =================================================
            END INTERVIEW
        ================================================= */}

        <TouchableOpacity
          style={
            styles.endInterviewBtn
          }
          onPress={handleEndCall}
          disabled={
            isSubmitting ||
            isRecording ||
            isTranscribing
          }
        >

          <Feather
            name="phone-off"
            size={18}
            color="#FFFFFF"
          />

          <Text
            style={
              styles.endInterviewText
            }
          >
            End Interview
          </Text>

        </TouchableOpacity>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ANIMATED POPUP MODAL */}
      <Modal
        transparent
        visible={popup.visible}
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => closePopup(false)}
      >
        <Animated.View style={[styles.alertBackdrop, { opacity: popupOpacity }]}>
          <Animated.View
            style={[
              styles.alertCard,
              {
                borderColor:
                  popup.type === 'warning'
                    ? 'rgba(245, 158, 11, 0.4)'
                    : 'rgba(239, 68, 68, 0.4)',
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <View
              style={[
                styles.alertIconBadge,
                {
                  backgroundColor:
                    popup.type === 'warning'
                      ? 'rgba(245, 158, 11, 0.14)'
                      : 'rgba(239, 68, 68, 0.14)',
                },
              ]}
            >
              <Ionicons
                name={
                  popup.type === 'warning'
                    ? 'warning'
                    : popup.type === 'confirm'
                      ? 'call'
                      : 'alert-circle'
                }
                size={34}
                color={popup.type === 'warning' ? '#F59E0B' : '#EF4444'}
              />
            </View>

            <Text style={styles.alertTitle}>{popup.title}</Text>
            <Text style={styles.alertMessage}>{popup.message}</Text>

            {popup.type === 'confirm' ? (
              <View style={styles.alertBtnRow}>
                <TouchableOpacity
                  style={styles.alertCancelBtn}
                  activeOpacity={0.8}
                  onPress={() => closePopup(false)}
                >
                  <Text style={styles.alertCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.alertConfirmBtn, { backgroundColor: '#EF4444' }]}
                  activeOpacity={0.85}
                  onPress={() => closePopup(true)}
                >
                  <Text style={styles.alertButtonText}>
                    {popup.confirmText || 'End'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.alertConfirmBtn,
                  {
                    width: '100%',
                    backgroundColor: popup.type === 'warning' ? '#F59E0B' : '#FF6B00',
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => closePopup(true)}
              >
                <Text style={styles.alertButtonText}>
                  {popup.confirmText || 'Got It'}
                </Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>

    </View>
  );
};


/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({

  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },


  /* HEADER */

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },


  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },

  recordingBtn: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },

  controlBtnDisabled: {
    opacity: 0.5,
  },

  questionCounter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0E1629',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#1E293B',
    minWidth: 0,
  },


  questionCounterText: {
    color: '#FF6B00',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },


  timerContainer: {
    width: 70,
    paddingHorizontal: 7,
    paddingVertical: 7,
    borderRadius: 15,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },


  timerText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },


  /* CONTENT */

  keyboardAvoidingView: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },

  contentWrapper: {
    width: '100%',
    paddingHorizontal: 14,
    alignSelf: 'center',
  },


  /* QUESTION */

  questionCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 107, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 0, 0.3)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 16,
    marginTop: 8,
    marginBottom: 10,
    alignItems: 'center',
  },


  categoryText: {
    color: '#FF6B00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },


  questionText: {
    width: '100%',
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
    flexShrink: 1,
  },


  /* =====================================================
     QUESTION CONTEXT
  ===================================================== */

  contextCard: {
    width: '100%',
    backgroundColor: '#0B1426',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 10,
    overflow: 'hidden',
  },


  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },


  contextTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },


  contextTitle: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },


  sourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 107, 0, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 0, 0.25)',
  },


  sourceBadgeText: {
    color: '#FF8A3D',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },


  contextDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 9,
  },


  contextItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: 8,
  },


  contextItem: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 85,
    flexDirection: 'row',
    alignItems: 'center',
  },


  contextIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#111C31',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },


  contextTextContainer: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
  },


  contextLabel: {
    color: '#64748B',
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },


  contextValue: {
    color: '#E2E8F0',
    fontSize: 10,
    fontWeight: '600',
    flexShrink: 1,
  },


  /* VIDEO */

  videoContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
    backgroundColor: '#0E1629',
    alignSelf: 'center',
  },


  videoFeed: {
    width: '100%',
    height: '100%',
  },

  cameraOffContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0E1629',
  },

  cameraOffText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
  },

  cameraOffSubText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 5,
  },

  cameraActiveBtn: {
    borderColor: '#22C55E',
    backgroundColor: '#12351F',
  },


  /* WAVE */

  waveformSection: {
    alignItems: 'center',
    minHeight: 68,
    paddingVertical: 8,
    justifyContent: 'center',
  },

  waveformHidden: {
    minHeight: 44,
  },


  wavesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    gap: 4,
    marginBottom: 6,
  },


  waveBar: {
    width: 4,
    height: 24,
    backgroundColor: '#FF6B00',
    borderRadius: 2,
  },


  listeningText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },


  /* ANSWER */

  answerInput: {
    minHeight: 100,
    maxHeight: 180,
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 14,
    alignSelf: 'stretch',
  },


  /* CONTROLS */

  controlsContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 2,
  },


  controlBtn: {
    width: 48,
    height: 48,
    flexShrink: 0,
    borderRadius: 24,
    backgroundColor: '#0E1629',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  submitBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF6B00',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 2,
    elevation: 8,
  },


  submitBtnDisabled: {
    opacity: 0.6,
  },


  /* END */

  endInterviewBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },


  endInterviewText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },


  /* ERROR */

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },


  errorTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 10,
  },


  errorMessage: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },


  errorButton: {
    backgroundColor: '#FF6B00',
    paddingHorizontal: 30,
    paddingVertical: 13,
    borderRadius: 12,
  },


  errorButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  alertBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  alertCard: {
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    elevation: 18,
  },
  alertIconBadge: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  alertMessage: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  alertBtnRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  alertCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#1E293B',
    alignItems: 'center',
  },
  alertCancelText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '700',
  },
  alertConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

});


export default InterviewSessionScreen;