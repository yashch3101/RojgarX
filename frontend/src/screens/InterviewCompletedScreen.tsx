import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  ScrollView,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Ionicons,
  FontAwesome5,
} from '@expo/vector-icons';

import {
  getInterviewResult,
} from '../services/api';


/* =========================================================
   TYPES
========================================================= */

type QuestionItem = {
  question_id?: string;
  question_number?: number;
  category?: string;
  difficulty?: string;
  question_text?: string;
  skill?: string;
  project?: string;

  expected_concepts?: string[];
  generation_reason?: string;

  answer?: string | null;
  response_duration_seconds?: number | null;
  answered_at?: string | null;

  score?: number | null;

  correctness_score?: number | null;
  conceptual_clarity_score?: number | null;
  depth_score?: number | null;
  relevance_score?: number | null;
  communication_score?: number | null;

  is_correct?: boolean | null;

  evaluation?: any;

  strengths?: any[];
  weaknesses?: any[];
  missing_concepts?: any[];

  integrity_penalty?: number | null;
};


/* =========================================================
   MAIN SCREEN
========================================================= */

const InterviewCompletedScreen = ({
  navigation,
  route,
}: any) => {

  const insets = useSafeAreaInsets();


  /* =====================================================
     SESSION ID
  ===================================================== */

  const sessionId =
    route?.params?.sessionId || null;


  /* =====================================================
     STATE
  ===================================================== */

  const [result, setResult] =
    useState<any>(null);

  const [loading, setLoading] =
    useState(true);

  const [expandedQuestion, setExpandedQuestion] =
    useState<number | null>(null);

  const [error, setError] =
    useState<string | null>(null);


  /* =====================================================
     ANIMATIONS
  ===================================================== */

  const fadeAnim =
    useRef(
      new Animated.Value(0)
    ).current;

  const tickScaleAnim =
    useRef(
      new Animated.Value(0)
    ).current;

  const slideUpAnim =
    useRef(
      new Animated.Value(30)
    ).current;


  /* =====================================================
     LOAD RESULT
  ===================================================== */

  useEffect(() => {

    let mounted = true;

    let tickTimeout: ReturnType<
      typeof setTimeout
    > | null = null;


    /* =====================================================
       RUN ANIMATIONS
    ===================================================== */

    const runAnimations = () => {

      Animated.parallel([

        Animated.timing(
          fadeAnim,
          {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }
        ),

        Animated.spring(
          slideUpAnim,
          {
            toValue: 0,
            tension: 20,
            friction: 7,
            useNativeDriver: true,
          }
        ),

      ]).start();


      tickTimeout = setTimeout(() => {

        Animated.spring(
          tickScaleAnim,
          {
            toValue: 1,
            tension: 50,
            friction: 5,
            useNativeDriver: true,
          }
        ).start();

      }, 300);

    };


    runAnimations();


    /* =====================================================
       FETCH RESULT
    ===================================================== */

    const loadResult = async () => {

      if (!sessionId) {

        console.error(
          'InterviewCompletedScreen: sessionId missing'
        );

        if (mounted) {

          setError(
            'Interview session ID is missing.'
          );

          setLoading(false);

        }

        return;
      }


      console.log(
        '================================'
      );

      console.log(
        'LOADING FINAL INTERVIEW RESULT'
      );

      console.log(
        'SESSION ID:',
        sessionId
      );

      console.log(
        '================================'
      );


      /*
       * Result generation may take a little
       * time after the final answer.
       *
       * Try multiple times instead of
       * immediately showing "--".
       */

      const maxAttempts = 6;

      const retryDelay = 1500;


      for (
        let attempt = 1;
        attempt <= maxAttempts;
        attempt++
      ) {

        try {

          console.log(
            `RESULT REQUEST ATTEMPT ${attempt}/${maxAttempts}`
          );


          const response =
            await getInterviewResult(
              sessionId
            );


          console.log(
            'FINAL RESULT RESPONSE:',
            JSON.stringify(
              response,
              null,
              2
            )
          );


          /*
           * Some API wrappers return
           * response.data while others
           * return data directly.
           */

          const responseData =
            response?.data ??
            response;


          if (
            responseData &&
            typeof responseData === 'object'
          ) {

            /*
             * If result is present,
             * stop polling.
             */

            const hasResult =
              responseData?.result ||
              responseData?.scores ||
              responseData?.evaluation ||
              responseData?.summary ||
              responseData?.questions ||
              responseData?.overall_score !==
                undefined ||
              responseData?.overallScore !==
                undefined ||
              responseData?.technical_score !==
                undefined ||
              responseData?.behavioral_score !==
                undefined;


            if (hasResult) {

              if (mounted) {

                setResult(
                  responseData
                );

                setError(null);

                setLoading(false);

              }

              console.log(
                'FINAL RESULT FOUND'
              );

              return;
            }


            /*
             * Even if no explicit score is
             * present, preserve the response
             * for debugging on final attempt.
             */

            if (
              attempt === maxAttempts
            ) {

              if (mounted) {

                setResult(
                  responseData
                );

                setLoading(false);

              }

              return;
            }

          }

        } catch (err: any) {

          console.error(
            `RESULT REQUEST ERROR ${attempt}:`,
            err?.response?.data ||
            err?.message ||
            err
          );


          /*
           * Don't immediately fail.
           * The backend may still be generating
           * the final evaluation.
           */

          if (
            attempt === maxAttempts
          ) {

            if (mounted) {

              setError(
                err?.response?.data?.detail ||
                'Unable to load interview result.'
              );

              setLoading(false);

            }

            return;
          }

        }


        /*
         * Wait before next attempt.
         */

        if (
          attempt < maxAttempts
        ) {

          await new Promise(
            resolve =>
              setTimeout(
                resolve,
                retryDelay
              )
          );

        }

      }

    };


    loadResult();


    return () => {

      mounted = false;

      if (tickTimeout) {
        clearTimeout(tickTimeout);
      }

    };

  }, [sessionId]);


  /* =====================================================
     FIND NUMERIC SCORE
  ===================================================== */

  const findNumericScore = (
    source: any,
    possibleKeys: string[],
    visited = new Set<any>()
  ): number | null => {

    if (
      source === null ||
      source === undefined
    ) {
      return null;
    }


    if (
      typeof source !== 'object'
    ) {
      return null;
    }


    /*
     * Prevent circular object issues.
     */

    if (visited.has(source)) {
      return null;
    }

    visited.add(source);


    /*
     * Check keys at current level first.
     */

    for (
      const key of possibleKeys
    ) {

      const value =
        source?.[key];


      if (
        value !== null &&
        value !== undefined &&
        value !== ''
      ) {

        const numericValue =
          Number(value);


        if (
          Number.isFinite(
            numericValue
          )
        ) {

          return numericValue;

        }

      }

    }


    /*
     * Search nested objects.
     */

    for (
      const key of Object.keys(source)
    ) {

      const child =
        source[key];


      if (
        child &&
        typeof child === 'object'
      ) {

        const nestedValue =
          findNumericScore(
            child,
            possibleKeys,
            visited
          );


        if (
          nestedValue !== null
        ) {

          return nestedValue;

        }

      }

    }


    return null;

  };


  /* =====================================================
     SCORE SOURCE
  ===================================================== */

  const scoreSource =
    result?.scores ??
    result?.result ??
    result?.data ??
    result?.summary ??
    result?.evaluation ??
    result;


  /* =====================================================
     TECHNICAL
  ===================================================== */

  const technical =
    findNumericScore(
      scoreSource,
      [
        'technical_score',
        'technicalScore',
        'technical',
        'technical_skills',
        'technicalSkills',
      ]
    );


  /* =====================================================
     COMMUNICATION
  ===================================================== */

  const communication =
    findNumericScore(
      scoreSource,
      [
        'communication_score',
        'communicationScore',
        'communication',
        'communication_skills',
        'communicationSkills',
      ]
    );


  /* =====================================================
     PROBLEM SOLVING
  ===================================================== */

  const problemSolving =
    findNumericScore(
      scoreSource,
      [
        'problem_solving_score',
        'problemSolvingScore',
        'problem_solving',
        'problemSolving',
        'problem_solving_skills',
        'problemSolvingSkills',
      ]
    );


  /* =====================================================
     BEHAVIORAL
  ===================================================== */

  const behavioral =
    findNumericScore(
      scoreSource,
      [
        'behavioral_score',
        'behavioralScore',
        'behavioral',
        'behavioral_skills',
        'behavioralSkills',
      ]
    );


  /* =====================================================
     INTEGRITY
  ===================================================== */

  const integrity =
    findNumericScore(
      scoreSource,
      [
        'integrity_score',
        'integrityScore',
        'integrity',
      ]
    );


  /* =====================================================
     OVERALL
  ===================================================== */

  const overall =
    findNumericScore(
      scoreSource,
      [
        'overall_score',
        'overallScore',
        'overall',
        'final_score',
        'finalScore',
        'initial_score',
        'initialScore',
      ]
    );


  /* =====================================================
     QUESTIONS
  ===================================================== */

  const questions: QuestionItem[] =
    Array.isArray(result?.questions)
      ? result.questions
      : Array.isArray(result?.result?.questions)
        ? result.result.questions
        : Array.isArray(result?.data?.questions)
          ? result.data.questions
          : Array.isArray(result?.summary?.questions)
            ? result.summary.questions
            : [];


  /* =====================================================
     INTEGRITY DATA
  ===================================================== */

  const integrityData =
    result?.integrity ??
    result?.result?.integrity ??
    result?.data?.integrity ??
    {};


  const warningCount =
    Number(
      integrityData?.warning_count ??
      result?.warning_count ??
      result?.result?.warning_count ??
      0
    );


  const cheatingPenalty =
    Number(
      integrityData?.cheating_penalty ??
      result?.cheating_penalty ??
      result?.result?.cheating_penalty ??
      0
    );


  /* =====================================================
     SUMMARY DATA
  ===================================================== */

  const totalQuestions =
    Number(
      result?.total_questions ??
      result?.result?.total_questions ??
      questions.length
    );


  /* =====================================================
     FORMAT SCORE
  ===================================================== */

  const formatScore = (
    score: number | null,
    decimals = 1
  ) => {

    if (
      score === null ||
      !Number.isFinite(score)
    ) {

      return '--';

    }


    return `${score.toFixed(
      decimals
    )}%`;

  };


  /* =====================================================
     FORMAT TEXT
  ===================================================== */

  const formatValue = (
    value: any
  ): string => {

    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }


    if (
      typeof value === 'string'
    ) {
      return value;
    }


    if (
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return String(value);
    }


    if (
      Array.isArray(value)
    ) {

      return value
        .map(item =>
          formatValue(item)
        )
        .filter(Boolean)
        .join('\n');

    }


    if (
      typeof value === 'object'
    ) {

      /*
       * Common AI evaluation objects.
       */

      const preferredKeys = [
        'feedback',
        'evaluation',
        'explanation',
        'summary',
        'comment',
        'message',
        'text',
      ];


      for (
        const key of preferredKeys
      ) {

        if (
          value?.[key] !==
            undefined &&
          value?.[key] !== null
        ) {

          const formatted =
            formatValue(
              value[key]
            );

          if (formatted) {
            return formatted;
          }

        }

      }


      try {

        return JSON.stringify(
          value,
          null,
          2
        );

      } catch {

        return String(value);

      }

    }


    return String(value);

  };


  /* =====================================================
     NORMALIZE LIST
  ===================================================== */

  const normalizeList = (
    value: any
  ): string[] => {

    if (
      value === null ||
      value === undefined
    ) {

      return [];

    }


    if (
      Array.isArray(value)
    ) {

      return value
        .map(item =>
          formatValue(item)
        )
        .filter(Boolean);

    }


    const text =
      formatValue(value);


    if (!text) {
      return [];
    }


    return [text];

  };


  /* =====================================================
     TOGGLE QUESTION
  ===================================================== */

  const toggleQuestion = (
    questionNumber: number
  ) => {

    setExpandedQuestion(
      current =>
        current === questionNumber
          ? null
          : questionNumber
    );

  };


  /* =====================================================
     CONTINUE
  ===================================================== */

  const handleContinue = () => {

    navigation.replace(
      'WelcomeFinal'
    );

  };


  /* =====================================================
     LOADING SCREEN
  ===================================================== */

  if (loading) {

    return (

      <View
        style={[
          styles.loadingContainer,
          {
            paddingTop:
              insets.top,
          },
        ]}
      >

        <ActivityIndicator
          size="large"
          color="#FF6B00"
        />

        <Text
          style={styles.loadingText}
        >
          AI is analyzing your responses...
        </Text>

        <Text
          style={styles.loadingSubText}
        >
          Generating your final evaluation
        </Text>

      </View>

    );

  }


  /* =====================================================
     MAIN UI
  ===================================================== */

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

      <Animated.View
        style={[
          styles.contentWrapper,
          {
            opacity: fadeAnim,

            transform: [
              {
                translateY:
                  slideUpAnim,
              },
            ],
          },
        ]}
      >

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                insets.bottom + 110,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >

          <View
            style={styles.centerContent}
          >

            {/* =================================================
                HEADER
            ================================================= */}

            <View
              style={styles.header}
            >

              <Text
                style={styles.mainTitle}
              >
                Interview Completed!
              </Text>

              <Text
                style={styles.subtitle}
              >
                AI has analyzed your responses
              </Text>

            </View>


            {/* =================================================
                TICK
            ================================================= */}

            <View
              style={styles.tickContainer}
            >

              <Animated.View
                style={[
                  styles.tickCircle,
                  {
                    transform: [
                      {
                        scale:
                          tickScaleAnim,
                      },
                    ],
                  },
                ]}
              >

                <Ionicons
                  name="checkmark"
                  size={60}
                  color="#FFFFFF"
                />

              </Animated.View>


              <Animated.View
                style={[
                  styles.sparkle,
                  styles.sparkle1,
                  {
                    opacity: fadeAnim,
                  },
                ]}
              >

                <FontAwesome5
                  name="star"
                  size={14}
                  color="#F59E0B"
                  solid
                />

              </Animated.View>


              <Animated.View
                style={[
                  styles.sparkle,
                  styles.sparkle2,
                  {
                    opacity: fadeAnim,
                  },
                ]}
              >

                <FontAwesome5
                  name="star"
                  size={10}
                  color="#8B5CF6"
                  solid
                />

              </Animated.View>


              <Animated.View
                style={[
                  styles.sparkle,
                  styles.sparkle3,
                  {
                    opacity: fadeAnim,
                  },
                ]}
              >

                <FontAwesome5
                  name="star"
                  size={12}
                  color="#10B981"
                  solid
                />

              </Animated.View>

            </View>


            {/* =================================================
                EVALUATION
            ================================================= */}

            <View
              style={styles.evalCard}
            >

              <Text
                style={styles.evalHeader}
              >
                Interview Evaluation
              </Text>


              {error ? (

                <View
                  style={
                    styles.errorResultContainer
                  }
                >

                  <Text
                    style={
                      styles.errorResultText
                    }
                  >
                    {error}
                  </Text>

                  <Text
                    style={
                      styles.debugSessionText
                    }
                  >
                    Session ID:{' '}
                    {sessionId || 'missing'}
                  </Text>

                </View>

              ) : (

                <>

                  <ScoreRow
                    label="Technical Skills"
                    value={technical}
                  />

                  <ScoreRow
                    label="Communication"
                    value={communication}
                  />

                  <ScoreRow
                    label="Problem Solving"
                    value={problemSolving}
                  />

                  <ScoreRow
                    label="Behavioral"
                    value={behavioral}
                  />

                  <ScoreRow
                    label="Integrity"
                    value={integrity}
                  />

                </>

              )}

            </View>


            {/* =================================================
                OVERALL SCORE
            ================================================= */}

            <View
              style={
                styles.overallScoreCard
              }
            >

              <Text
                style={styles.overallText}
              >
                Overall Score
              </Text>

              <Text
                style={styles.overallValue}
              >
                {formatScore(
                  overall,
                  2
                )}
              </Text>

            </View>


            {/* =================================================
                INTERVIEW SUMMARY
            ================================================= */}

            {!error && (

              <View
                style={
                  styles.reportSummaryCard
                }
              >

                <Text
                  style={styles.reportTitle}
                >
                  Interview Summary
                </Text>


                <View
                  style={styles.summaryRow}
                >

                  <Text
                    style={styles.summaryLabel}
                  >
                    Questions
                  </Text>

                  <Text
                    style={styles.summaryValue}
                  >
                    {totalQuestions}
                  </Text>

                </View>


                <View
                  style={styles.summaryRow}
                >

                  <Text
                    style={styles.summaryLabel}
                  >
                    Questions Answered
                  </Text>

                  <Text
                    style={styles.summaryValue}
                  >
                    {questions.filter(
                      question =>
                        !!question.answer
                    ).length}
                  </Text>

                </View>


                <View
                  style={styles.summaryRow}
                >

                  <Text
                    style={styles.summaryLabel}
                  >
                    Warnings
                  </Text>

                  <Text
                    style={[
                      styles.summaryValue,
                      warningCount > 0
                        ? styles.warningValue
                        : styles.successValue,
                    ]}
                  >
                    {warningCount}
                  </Text>

                </View>


                <View
                  style={styles.summaryRow}
                >

                  <Text
                    style={styles.summaryLabel}
                  >
                    Integrity Penalty
                  </Text>

                  <Text
                    style={[
                      styles.summaryValue,
                      cheatingPenalty > 0
                        ? styles.warningValue
                        : styles.successValue,
                    ]}
                  >
                    {cheatingPenalty.toFixed(
                      1
                    )}
                  </Text>

                </View>

              </View>

            )}


            {/* =================================================
                QUESTION-WISE ANALYSIS
            ================================================= */}

            {!error &&
              questions.length > 0 && (

                <View
                  style={
                    styles.questionsSection
                  }
                >

                  <Text
                    style={
                      styles.sectionTitle
                    }
                  >
                    Question-wise Analysis
                  </Text>


                  {questions.map(
                    (
                      question,
                      index
                    ) => {

                      const questionNumber =
                        Number(
                          question.question_number ??
                          index + 1
                        );


                      const isExpanded =
                        expandedQuestion ===
                        questionNumber;


                      const questionScore =
                        question.score !==
                          null &&
                        question.score !==
                          undefined
                          ? Number(
                              question.score
                            )
                          : null;


                      const category =
                        String(
                          question.category ??
                          'General'
                        )
                          .replace(
                            /_/g,
                            ' '
                          )
                          .toUpperCase();


                      const strengths =
                        normalizeList(
                          question.strengths
                        );


                      const weaknesses =
                        normalizeList(
                          question.weaknesses
                        );


                      const missingConcepts =
                        normalizeList(
                          question.missing_concepts
                        );


                      const expectedConcepts =
                        normalizeList(
                          question.expected_concepts
                        );


                      const evaluation =
                        formatValue(
                          question.evaluation
                        );


                      return (

                        <View
                          key={
                            question.question_id ??
                            `question-${questionNumber}`
                          }
                          style={
                            styles.questionCard
                          }
                        >

                          {/* QUESTION HEADER */}

                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() =>
                              toggleQuestion(
                                questionNumber
                              )
                            }
                            style={
                              styles.questionHeader
                            }
                          >

                            <View
                              style={
                                styles.questionHeaderLeft
                              }
                            >

                              <View
                                style={
                                  styles.questionNumberContainer
                                }
                              >

                                <Text
                                  style={
                                    styles.questionNumber
                                  }
                                >
                                  Q{questionNumber}
                                </Text>

                              </View>


                              <View
                                style={
                                  styles.questionHeaderContent
                                }
                              >

                                <Text
                                  style={
                                    styles.questionCategory
                                  }
                                >
                                  {category}
                                </Text>


                                {question.difficulty && (

                                  <Text
                                    style={
                                      styles.difficultyText
                                    }
                                  >
                                    {String(
                                      question.difficulty
                                    ).toUpperCase()}
                                  </Text>

                                )}


                                <Text
                                  style={
                                    styles.questionPreview
                                  }
                                  numberOfLines={2}
                                >
                                  {question.question_text ||
                                    'Question text unavailable.'}
                                </Text>

                              </View>

                            </View>


                            <View
                              style={
                                styles.questionHeaderRight
                              }
                            >

                              <Text
                                style={
                                  styles.questionScore
                                }
                              >
                                {questionScore !==
                                  null &&
                                Number.isFinite(
                                  questionScore
                                )
                                  ? `${questionScore.toFixed(
                                      1
                                    )}%`
                                  : '--'}
                              </Text>


                              <Text
                                style={
                                  styles.expandIcon
                                }
                              >
                                {isExpanded
                                  ? '−'
                                  : '+'}
                              </Text>

                            </View>

                          </TouchableOpacity>


                          {/* =================================================
                              EXPANDED QUESTION
                          ================================================= */}

                          {isExpanded && (

                            <View
                              style={
                                styles.questionDetails
                              }
                            >

                              {/* QUESTION */}

                              <Text
                                style={
                                  styles.detailLabel
                                }
                              >
                                Question
                              </Text>

                              <Text
                                style={
                                  styles.questionFullText
                                }
                              >
                                {question.question_text ||
                                  'Question unavailable.'}
                              </Text>


                              {/* CATEGORY / DIFFICULTY */}

                              <View
                                style={
                                  styles.metadataRow
                                }
                              >

                                <View
                                  style={
                                    styles.metadataItem
                                  }
                                >

                                  <Text
                                    style={
                                      styles.metadataLabel
                                    }
                                  >
                                    Category
                                  </Text>

                                  <Text
                                    style={
                                      styles.metadataValue
                                    }
                                  >
                                    {category}
                                  </Text>

                                </View>


                                {question.difficulty && (

                                  <View
                                    style={
                                      styles.metadataItem
                                    }
                                  >

                                    <Text
                                      style={
                                        styles.metadataLabel
                                      }
                                    >
                                      Difficulty
                                    </Text>

                                    <Text
                                      style={
                                        styles.metadataValue
                                      }
                                    >
                                      {String(
                                        question.difficulty
                                      ).toUpperCase()}
                                    </Text>

                                  </View>

                                )}

                              </View>


                              {/* SKILL */}

                              {question.skill && (

                                <>

                                  <Text
                                    style={
                                      styles.detailLabel
                                    }
                                  >
                                    Skill
                                  </Text>

                                  <Text
                                    style={
                                      styles.detailText
                                    }
                                  >
                                    {question.skill}
                                  </Text>

                                </>

                              )}


                              {/* PROJECT */}

                              {question.project && (

                                <>

                                  <Text
                                    style={
                                      styles.detailLabel
                                    }
                                  >
                                    Project
                                  </Text>

                                  <Text
                                    style={
                                      styles.detailText
                                    }
                                  >
                                    {question.project}
                                  </Text>

                                </>

                              )}


                              {/* EXPECTED CONCEPTS */}

                              {expectedConcepts.length >
                                0 && (

                                <>

                                  <Text
                                    style={
                                      styles.detailLabel
                                    }
                                  >
                                    Expected Concepts
                                  </Text>

                                  <View
                                    style={
                                      styles.conceptsContainer
                                    }
                                  >

                                    {expectedConcepts.map(
                                      (
                                        concept,
                                        conceptIndex
                                      ) => (

                                        <View
                                          key={
                                            `concept-${conceptIndex}`
                                          }
                                          style={
                                            styles.conceptChip
                                          }
                                        >

                                          <Text
                                            style={
                                              styles.conceptChipText
                                            }
                                          >
                                            {concept}
                                          </Text>

                                        </View>

                                      )
                                    )}

                                  </View>

                                </>

                              )}


                              {/* ANSWER */}

                              <Text
                                style={
                                  styles.detailLabel
                                }
                              >
                                Your Answer
                              </Text>

                              <View
                                style={
                                  styles.answerBox
                                }
                              >

                                <Text
                                  style={
                                    styles.answerText
                                  }
                                >
                                  {question.answer ||
                                    'No answer recorded.'}
                                </Text>

                              </View>


                              {/* RESULT */}

                              {question.is_correct !==
                                null &&
                                question.is_correct !==
                                  undefined && (

                                <View
                                  style={
                                    styles.correctnessRow
                                  }
                                >

                                  <Text
                                    style={
                                      styles.detailLabel
                                    }
                                  >
                                    Result
                                  </Text>

                                  <View
                                    style={[
                                      styles.resultBadge,
                                      {
                                        backgroundColor:
                                          question.is_correct
                                            ? 'rgba(16,185,129,0.12)'
                                            : 'rgba(239,68,68,0.12)',
                                      },
                                    ]}
                                  >

                                    <Text
                                      style={[
                                        styles.correctnessValue,
                                        {
                                          color:
                                            question.is_correct
                                              ? '#10B981'
                                              : '#EF4444',
                                        },
                                      ]}
                                    >
                                      {question.is_correct
                                        ? 'Correct'
                                        : 'Needs Improvement'}
                                    </Text>

                                  </View>

                                </View>

                              )}


                              {/* AI EVALUATION */}

                              {evaluation && (

                                <>

                                  <Text
                                    style={
                                      styles.detailLabel
                                    }
                                  >
                                    AI Evaluation
                                  </Text>

                                  <View
                                    style={
                                      styles.evaluationBox
                                    }
                                  >

                                    <Text
                                      style={
                                        styles.detailText
                                      }
                                    >
                                      {evaluation}
                                    </Text>

                                  </View>

                                </>

                              )}


                              {/* SCORE BREAKDOWN */}

                              <Text
                                style={
                                  styles.detailLabel
                                }
                              >
                                Score Breakdown
                              </Text>

                              <View
                                style={
                                  styles.breakdownCard
                                }
                              >

                                <MiniScore
                                  label="Correctness"
                                  value={
                                    question.correctness_score
                                  }
                                />

                                <MiniScore
                                  label="Conceptual Clarity"
                                  value={
                                    question.conceptual_clarity_score
                                  }
                                />

                                <MiniScore
                                  label="Depth"
                                  value={
                                    question.depth_score
                                  }
                                />

                                <MiniScore
                                  label="Relevance"
                                  value={
                                    question.relevance_score
                                  }
                                />

                                <MiniScore
                                  label="Communication"
                                  value={
                                    question.communication_score
                                  }
                                />

                              </View>


                              {/* STRENGTHS */}

                              <FeedbackList
                                title="Strengths"
                                items={
                                  strengths
                                }
                                type="strength"
                              />


                              {/* WEAKNESSES */}

                              <FeedbackList
                                title="Weaknesses"
                                items={
                                  weaknesses
                                }
                                type="weakness"
                              />


                              {/* MISSING CONCEPTS */}

                              <FeedbackList
                                title="Missing Concepts"
                                items={
                                  missingConcepts
                                }
                                type="missing"
                              />


                              {/* INTEGRITY PENALTY */}

                              {question.integrity_penalty !==
                                null &&
                                question.integrity_penalty !==
                                  undefined &&
                                Number(
                                  question.integrity_penalty
                                ) !== 0 && (

                                <View
                                  style={
                                    styles.integrityWarning
                                  }
                                >

                                  <Ionicons
                                    name="warning-outline"
                                    size={18}
                                    color="#F59E0B"
                                  />

                                  <Text
                                    style={
                                      styles.integrityWarningText
                                    }
                                  >
                                    Integrity penalty:{' '}
                                    {Number(
                                      question.integrity_penalty
                                    ).toFixed(1)}
                                  </Text>

                                </View>

                              )}


                              {/* RESPONSE TIME */}

                              {question.response_duration_seconds !==
                                null &&
                                question.response_duration_seconds !==
                                  undefined && (

                                <View
                                  style={
                                    styles.responseTimeContainer
                                  }
                                >

                                  <Ionicons
                                    name="time-outline"
                                    size={15}
                                    color="#64748B"
                                  />

                                  <Text
                                    style={
                                      styles.responseTime
                                    }
                                  >
                                    Response time:{' '}
                                    {Number(
                                      question.response_duration_seconds
                                    ).toFixed(
                                      1
                                    )}
                                    s
                                  </Text>

                                </View>

                              )}

                            </View>

                          )}

                        </View>

                      );

                    }
                  )}

                </View>

              )}


            {/* =================================================
                NO QUESTION DATA
            ================================================= */}

            {!error &&
              questions.length === 0 && (

                <View
                  style={
                    styles.noQuestionsCard
                  }
                >

                  <Ionicons
                    name="document-text-outline"
                    size={34}
                    color="#64748B"
                  />

                  <Text
                    style={
                      styles.noQuestionsTitle
                    }
                  >
                    Detailed analysis unavailable
                  </Text>

                  <Text
                    style={
                      styles.noQuestionsText
                    }
                  >
                    The overall interview score is
                    available, but question-wise
                    analysis was not returned by
                    the server.
                  </Text>

                </View>

              )}

          </View>

        </ScrollView>


        {/* =================================================
            CONTINUE BUTTON
        ================================================= */}

        <View
          style={[
            styles.bottomButtonContainer,
            {
              paddingBottom:
                insets.bottom > 0
                  ? insets.bottom + 10
                  : 20,
            },
          ]}
        >

          <TouchableOpacity
            style={styles.continueBtn}
            activeOpacity={0.8}
            onPress={
              handleContinue
            }
          >

            <Text
              style={
                styles.continueBtnText
              }
            >
              Continue
            </Text>

            <Ionicons
              name="arrow-forward"
              size={19}
              color="#FFFFFF"
              style={
                styles.continueIcon
              }
            />

          </TouchableOpacity>

        </View>

      </Animated.View>

    </View>

  );

};


/* =========================================================
   SCORE ROW
========================================================= */

const ScoreRow = ({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) => {

  return (

    <View
      style={styles.evalRow}
    >

      <Text
        style={styles.evalLabel}
      >
        {label}
      </Text>

      <Text
        style={styles.evalValue}
      >

        {value !== null &&
        Number.isFinite(value)
          ? `${value.toFixed(1)}%`
          : '--'}

      </Text>

    </View>

  );

};


/* =========================================================
   MINI SCORE
========================================================= */

const MiniScore = ({
  label,
  value,
}: {
  label: string;
  value:
    | number
    | null
    | undefined;
}) => {

  const numeric =
    value === null ||
    value === undefined
      ? null
      : Number(value);


  return (

    <View
      style={styles.miniScoreRow}
    >

      <Text
        style={styles.miniScoreLabel}
      >
        {label}
      </Text>

      <Text
        style={styles.miniScoreValue}
      >

        {numeric !== null &&
        Number.isFinite(numeric)
          ? `${numeric.toFixed(1)}%`
          : '--'}

      </Text>

    </View>

  );

};


/* =========================================================
   FEEDBACK LIST
========================================================= */

const FeedbackList = ({
  title,
  items,
  type,
}: {
  title: string;
  items: string[];
  type:
    | 'strength'
    | 'weakness'
    | 'missing';
}) => {

  if (
    !Array.isArray(items) ||
    items.length === 0
  ) {

    return null;

  }


  const bullet =
    type === 'strength'
      ? '✓'
      : type === 'weakness'
        ? '•'
        : '○';


  const bulletColor =
    type === 'strength'
      ? '#10B981'
      : type === 'weakness'
        ? '#F59E0B'
        : '#8B5CF6';


  return (

    <View
      style={styles.feedbackSection}
    >

      <Text
        style={styles.detailLabel}
      >
        {title}
      </Text>


      {items.map(
        (
          item,
          index
        ) => (

          <View
            key={`${title}-${index}`}
            style={
              styles.feedbackRow
            }
          >

            <Text
              style={[
                styles.feedbackBullet,
                {
                  color:
                    bulletColor,
                },
              ]}
            >
              {bullet}
            </Text>

            <Text
              style={styles.feedbackText}
            >
              {item}
            </Text>

          </View>

        )
      )}

    </View>

  );

};


/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({

  /* =====================================================
     MAIN
  ===================================================== */

  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },


  scrollView: {
    flex: 1,
  },


  scrollContent: {
    paddingBottom: 30,
  },


  contentWrapper: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 10,
  },


  centerContent: {
    paddingVertical: 10,
  },


  /* =====================================================
     LOADING
  ===================================================== */

  loadingContainer: {
    flex: 1,
    backgroundColor: '#050B14',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },


  loadingText: {
    color: '#94A3B8',
    fontSize: 15,
    marginTop: 15,
    textAlign: 'center',
    fontWeight: '600',
  },


  loadingSubText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },


  /* =====================================================
     HEADER
  ===================================================== */

  header: {
    alignItems: 'center',
    marginBottom: 4,
  },


  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },


  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    fontWeight: '500',
    textAlign: 'center',
  },


  /* =====================================================
     TICK
  ===================================================== */

  tickContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 140,
    position: 'relative',
    marginVertical: 4,
  },


  tickCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',

    shadowColor: '#10B981',

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.4,
    shadowRadius: 15,

    elevation: 10,

    zIndex: 2,
  },


  sparkle: {
    position: 'absolute',
    zIndex: 1,
  },


  sparkle1: {
    top: 20,
    right: '30%',
  },


  sparkle2: {
    top: 40,
    left: '28%',
  },


  sparkle3: {
    bottom: 20,
    right: '25%',
  },


  /* =====================================================
     EVALUATION
  ===================================================== */

  evalCard: {
    backgroundColor: '#0E1629',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  evalHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
  },


  evalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },


  evalLabel: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },


  evalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },


  /* =====================================================
     ERROR
  ===================================================== */

  errorResultContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },


  errorResultText: {
    color: '#EF4444',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 20,
  },


  debugSessionText: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 8,
    textAlign: 'center',
  },


  /* =====================================================
     OVERALL
  ===================================================== */

  overallScoreCard: {
    backgroundColor:
      'rgba(255, 107, 0, 0.08)',

    borderRadius: 16,

    padding: 20,

    flexDirection: 'row',

    justifyContent:
      'space-between',

    alignItems: 'center',

    borderWidth: 1,

    borderColor:
      'rgba(255, 107, 0, 0.2)',

    marginTop: 16,
  },


  overallText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },


  overallValue: {
    fontSize: 26,
    fontWeight: '800',
    color: '#10B981',
  },


  /* =====================================================
     SUMMARY
  ===================================================== */

  reportSummaryCard: {
    backgroundColor: '#0E1629',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: 16,
  },


  reportTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 18,
  },


  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },


  summaryLabel: {
    color: '#94A3B8',
    fontSize: 14,
  },


  summaryValue: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },


  successValue: {
    color: '#10B981',
  },


  warningValue: {
    color: '#F59E0B',
  },


  /* =====================================================
     QUESTIONS
  ===================================================== */

  questionsSection: {
    marginTop: 24,
  },


  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 14,
  },


  questionCard: {
    backgroundColor: '#0E1629',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
    overflow: 'hidden',
  },


  questionHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },


  questionHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingRight: 8,
  },


  questionNumberContainer: {
    width: 38,
    alignItems: 'flex-start',
    paddingTop: 2,
  },


  questionNumber: {
    color: '#FF6B00',
    fontSize: 15,
    fontWeight: '800',
  },


  questionHeaderContent: {
    flex: 1,
    paddingRight: 5,
  },


  questionCategory: {
    color: '#FF6B00',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },


  difficultyText: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 5,
  },


  questionPreview: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 19,
  },


  questionHeaderRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 50,
  },


  questionScore: {
    color: '#10B981',
    fontSize: 15,
    fontWeight: '800',
  },


  expandIcon: {
    color: '#94A3B8',
    fontSize: 22,
    marginTop: 3,
  },


  /* =====================================================
     QUESTION DETAILS
  ===================================================== */

  questionDetails: {
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    padding: 18,
  },


  detailLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 14,
    marginBottom: 7,
  },


  questionFullText: {
    color: '#F8FAFC',
    fontSize: 14,
    lineHeight: 21,
  },


  detailText: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 21,
  },


  /* =====================================================
     METADATA
  ===================================================== */

  metadataRow: {
    flexDirection: 'row',
    marginTop: 5,
    gap: 10,
  },


  metadataItem: {
    flex: 1,
    backgroundColor: '#080F1D',
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  metadataLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 5,
  },


  metadataValue: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },


  /* =====================================================
     CONCEPTS
  ===================================================== */

  conceptsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },


  conceptChip: {
    backgroundColor:
      'rgba(139, 92, 246, 0.10)',
    borderWidth: 1,
    borderColor:
      'rgba(139, 92, 246, 0.25)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },


  conceptChipText: {
    color: '#C4B5FD',
    fontSize: 11,
    fontWeight: '600',
  },


  /* =====================================================
     ANSWER
  ===================================================== */

  answerBox: {
    backgroundColor: '#080F1D',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  answerText: {
    color: '#E2E8F0',
    fontSize: 14,
    lineHeight: 21,
  },


  /* =====================================================
     CORRECTNESS
  ===================================================== */

  correctnessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },


  resultBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },


  correctnessValue: {
    fontSize: 12,
    fontWeight: '800',
  },


  /* =====================================================
     EVALUATION
  ===================================================== */

  evaluationBox: {
    backgroundColor: '#080F1D',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  /* =====================================================
     SCORE BREAKDOWN
  ===================================================== */

  breakdownCard: {
    backgroundColor: '#080F1D',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },


  miniScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },


  miniScoreLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },


  miniScoreValue: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },


  /* =====================================================
     FEEDBACK
  ===================================================== */

  feedbackSection: {
    marginTop: 3,
  },


  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },


  feedbackBullet: {
    width: 22,
    fontSize: 14,
    fontWeight: '800',
  },


  feedbackText: {
    flex: 1,
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },


  /* =====================================================
     INTEGRITY WARNING
  ===================================================== */

  integrityWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor:
      'rgba(245,158,11,0.08)',
    borderWidth: 1,
    borderColor:
      'rgba(245,158,11,0.20)',
    borderRadius: 10,
    padding: 11,
    marginTop: 15,
    gap: 8,
  },


  integrityWarningText: {
    flex: 1,
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '700',
  },


  /* =====================================================
     RESPONSE TIME
  ===================================================== */

  responseTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 14,
    gap: 5,
  },


  responseTime: {
    color: '#64748B',
    fontSize: 12,
  },


  /* =====================================================
     NO QUESTIONS
  ===================================================== */

  noQuestionsCard: {
    backgroundColor: '#0E1629',
    borderRadius: 18,
    padding: 25,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    marginTop: 20,
  },


  noQuestionsTitle: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },


  noQuestionsText: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    textAlign: 'center',
  },


  /* =====================================================
     BOTTOM BUTTON
  ===================================================== */

  bottomButtonContainer: {
    backgroundColor: '#050B14',
    paddingTop: 10,
  },


  continueBtn: {
    backgroundColor: '#FF6B00',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',

    shadowColor: '#FF6B00',

    shadowOffset: {
      width: 0,
      height: 4,
    },

    shadowOpacity: 0.3,
    shadowRadius: 8,

    elevation: 8,
  },


  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },


  continueIcon: {
    marginLeft: 8,
  },

});


export default InterviewCompletedScreen;