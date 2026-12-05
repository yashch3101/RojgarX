import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground, 
  KeyboardAvoidingView, 
  Platform, 
  Animated,
  ActivityIndicator,
  Modal
} from 'react-native';

import { api } from '../services/api';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const OtpScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();

  const email = route?.params?.email;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<Array<TextInput | null>>([]);
  
  // Success Animation States
  const [isSuccess, setIsSuccess] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Resend OTP escalating cooldown: 30s -> 60s (1 min) -> 300s (5 min)
  const [resendCount, setResendCount] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [popupData, setPopupData] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
  });

  const showCustomPopup = (
    title: string,
    message: string,
    type: 'success' | 'error' = 'success'
  ) => {
    setPopupData({ visible: true, title, message, type });
  };

  const getCooldownSeconds = (attemptAfterSend: number) => {
    if (attemptAfterSend <= 1) return 30;   // 1st resend -> 30 sec
    if (attemptAfterSend === 2) return 60;   // 2nd resend -> 1 min
    return 300;                              // 3rd+ resend -> 5 min
  };

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    if (mins > 0) {
      return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
    }
    return `${secs}s`;
  };

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || isResending) return;

    if (!email) {
      showCustomPopup(
        'Email Missing',
        'Email information is missing. Please go back and enter your email again.',
        'error'
      );
      return;
    }

    try {
      setIsResending(true);

      await api.post('/auth/send-otp', null, {
        params: {
          email: email.trim().toLowerCase(),
        },
      });

      const nextCount = resendCount + 1;
      setResendCount(nextCount);
      setSecondsLeft(getCooldownSeconds(nextCount));
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();

      setStatusBanner(`New 6-digit OTP sent to ${email.trim().toLowerCase()}`);
      setTimeout(() => setStatusBanner(null), 4000);

      showCustomPopup(
        'OTP Sent',
        `A new 6-digit verification code has been sent to ${email.trim().toLowerCase()}.`,
        'success'
      );
    } catch (error: any) {
      console.log('Resend OTP Error:', error);
      const message =
        error?.response?.data?.detail ||
        'Could not resend OTP. Please try again.';
      showCustomPopup('Resend Failed', message, 'error');
    } finally {
      setIsResending(false);
    }
  };

  // Auto-focus logic for OTP inputs
  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    // Move to next input if text is entered
    if (text.length === 1 && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Move to previous input on Backspace if current box is empty
    if (e.nativeEvent.key === 'Backspace' && otp[index] === '' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    if (isVerifying) return;
    const enteredOtp = otp.join('').trim();

    // Email missing protection
    if (!email) {
      showCustomPopup(
        'Email Missing',
        'Email information is missing. Please go back and enter your email again.',
        'error'
      );
      return;
    }

    // OTP incomplete
    if (enteredOtp.length !== 6) {
      showCustomPopup(
        'Invalid OTP',
        'Please enter the complete 6-digit verification code.',
        'error'
      );
      return;
    }

    try {
      setIsVerifying(true);
      const response = await api.post('/auth/verify-otp', null, {
        params: {
          email: email.trim().toLowerCase(),
          otp: enteredOtp,
        },
      });

      console.log('Verify OTP response:', response.data);

      const accessToken = response.data?.access_token;

      if (!accessToken) {
        showCustomPopup(
          'Verification Error',
          'Verification succeeded but access token was not received.',
          'error'
        );
        return;
      }

      // Save JWT token
      await AsyncStorage.setItem('access_token', accessToken);

      console.log('Access Token saved successfully');

      // Success animation
      setIsSuccess(true);

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 15,
          friction: 4,
          useNativeDriver: true,
        }),

        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Backend se next route lo
      const nextRoute = response.data?.next_route;

      // Only navigate AFTER successful verification
      setTimeout(() => {
        const targetScreen = nextRoute === 'home' ? 'MainTabs' : 'ResumeUpload';
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: targetScreen }],
          })
        );
      }, 2000);
    } catch (error: any) {
      console.log('Verify OTP Error:', error);

      const message =
        error?.response?.data?.detail ||
        'OTP verification failed. Please try again.';

      showCustomPopup('Verification Failed', message, 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      <ImageBackground 
        source={{ uri: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=1000&auto=format&fit=crop' }} 
        style={styles.backgroundImage}
      >
        <LinearGradient
          colors={['transparent', 'rgba(5, 11, 20, 0.6)', '#050B14', '#050B14']}
          locations={[0, 0.4, 0.7, 1]}
          style={styles.gradientOverlay}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.contentContainer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}
          >
            
            <View style={styles.topSpace} />

            {isSuccess ? (
              <Animated.View style={[styles.successContainer, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
                <View style={styles.successIconWrapper}>
                  <Feather name="check" size={40} color="#FFFFFF" />
                </View>
                <Text style={styles.successTitle}>Verified Successfully!</Text>
                <Text style={styles.successSubtitle}>Taking you to your dashboard...</Text>
              </Animated.View>
            ) : (
              <View style={styles.formContainer}>
                
                {/* Title Section */}
                <View style={styles.titleWrapper}>
                  <Text style={styles.welcomeText}>Verify OTP</Text>
                  <Text style={styles.subtitleText}>Enter the 6-digit code sent to your email</Text>
                </View>

                {/* 6-Digit OTP Input Row */}
                <View style={styles.otpRow}>
                  {otp.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={(ref) => { inputRefs.current[index] = ref; }}
                      style={styles.otpBox}
                      keyboardType="number-pad"
                      maxLength={1}
                      value={digit}
                      onChangeText={(text) => handleOtpChange(text, index)}
                      onKeyPress={(e) => handleKeyPress(e, index)}
                      textAlign="center"
                    />
                  ))}
                </View>

                {/* Resend Code & Inline Status Banner */}
                <View style={styles.resendSection}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={[
                      styles.resendPill,
                      secondsLeft > 0 && styles.resendPillDisabled,
                    ]}
                    onPress={handleResendOtp}
                    disabled={secondsLeft > 0 || isResending}
                  >
                    <Feather
                      name={secondsLeft > 0 ? 'clock' : 'refresh-cw'}
                      size={13}
                      color={secondsLeft > 0 ? '#94A3B8' : '#FF6B00'}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.resendText,
                        secondsLeft > 0 && styles.resendDisabledText,
                      ]}
                    >
                      {isResending
                        ? 'Sending OTP...'
                        : secondsLeft > 0
                          ? `Resend in ${formatCountdown(secondsLeft)}`
                          : 'Resend code'}
                    </Text>
                  </TouchableOpacity>

                  {statusBanner && (
                    <View style={styles.statusToast}>
                      <Feather
                        name="check-circle"
                        size={14}
                        color="#10B981"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.statusToastText} numberOfLines={2}>
                        {statusBanner}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Verify Button */}
                <TouchableOpacity
                  style={[styles.verifyBtn, isVerifying && { opacity: 0.7 }]}
                  onPress={handleVerify}
                  activeOpacity={0.8}
                  disabled={isVerifying}
                >
                  {isVerifying ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.verifyBtnText}>Verify</Text>
                  )}
                </TouchableOpacity>

              </View>
            )}

          </KeyboardAvoidingView>
        </LinearGradient>
      </ImageBackground>
      {/* Styled RojgarX Popup Modal */}
      <Modal
        visible={popupData.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setPopupData((prev) => ({ ...prev, visible: false }))}
      >
        <View style={styles.popupBackdrop}>
          <View style={styles.popupCard}>
            <View
              style={[
                styles.popupIconCircle,
                {
                  backgroundColor:
                    popupData.type === 'success'
                      ? 'rgba(16, 185, 129, 0.16)'
                      : 'rgba(239, 68, 68, 0.16)',
                  borderColor:
                    popupData.type === 'success'
                      ? 'rgba(16, 185, 129, 0.4)'
                      : 'rgba(239, 68, 68, 0.4)',
                },
              ]}
            >
              <Feather
                name={popupData.type === 'success' ? 'mail' : 'alert-circle'}
                size={24}
                color={popupData.type === 'success' ? '#10B981' : '#EF4444'}
              />
            </View>

            <Text style={styles.popupTitle}>{popupData.title}</Text>
            <Text style={styles.popupMessage}>{popupData.message}</Text>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.popupBtn}
              onPress={() => setPopupData((prev) => ({ ...prev, visible: false }))}
            >
              <Text style={styles.popupBtnText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    flex: 1,
    width: '100%',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 25,
  },
  topSpace: {
    flex: 1, 
  },
  formContainer: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  titleWrapper: {
    alignItems: 'center',
    marginBottom: 35,
  },
  welcomeText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitleText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
    paddingHorizontal: 5,
  },
  otpBox: {
    width: 45,
    height: 55,
    backgroundColor: '#E2E8F0', 
    borderRadius: 12,
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  verifyBtn: {
    backgroundColor: '#FF6B00', 
    height: 55,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  
  // Success Animation Styles
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
  },
  successIconWrapper: {
    width: 80,
    height: 80,
    backgroundColor: '#10B981',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
  resendSection: {
    alignItems: 'center',
    marginBottom: 26,
    gap: 10,
  },
  resendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(14, 22, 41, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 0, 0.45)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  resendPillDisabled: {
    borderColor: '#1E293B',
    backgroundColor: 'rgba(14, 22, 41, 0.72)',
  },
  resendText: {
    color: '#FF6B00',
    fontSize: 13,
    fontWeight: '700',
  },
  resendDisabledText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  statusToast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    maxWidth: '100%',
  },
  statusToastText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  popupBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  popupCard: {
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 22,
    alignItems: 'center',
  },
  popupIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  popupTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  popupMessage: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  popupBtn: {
    width: '100%',
    backgroundColor: '#FF6B00',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  popupBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default OtpScreen;