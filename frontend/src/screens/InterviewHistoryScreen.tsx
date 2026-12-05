import React, {
  useCallback,
  useEffect,
  useState,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Modal,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { getInterviewHistory } from '../services/api';


/* =========================================================
   TYPES
========================================================= */

interface InterviewHistoryItem {
  session_id: string;

  status?: string;

  total_questions?: number;

  overall_score?: number | null;

  technical_score?: number | null;

  communication_score?: number | null;

  behavioral_score?: number | null;

  problem_solving_score?: number | null;

  integrity_score?: number | null;

  warning_count?: number;

  cheating_penalty?: number;

  started_at?: string | null;

  completed_at?: string | null;

  created_at?: string | null;
}


/* =========================================================
   HELPERS
========================================================= */

const formatScore = (
  score?: number | null
): string => {
  if (
    score === null ||
    score === undefined ||
    Number.isNaN(Number(score))
  ) {
    return '--';
  }

  return `${Number(score).toFixed(1)}%`;
};


const getScoreNumber = (
  score?: number | null
): number => {
  if (
    score === null ||
    score === undefined ||
    Number.isNaN(Number(score))
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Number(score))
  );
};


const formatDateTime = (
  value?: string | null
): string => {
  if (!value) {
    return 'Date unavailable';
  }

  try {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleString([], {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Date unavailable';
  }
};


const getStatusLabel = (
  status?: string
): string => {
  const normalized =
    String(status || '').toLowerCase();

  if (
    normalized === 'completed' ||
    normalized === 'complete' ||
    normalized === 'finished'
  ) {
    return 'COMPLETED';
  }

  if (
    normalized === 'failed' ||
    normalized === 'cancelled' ||
    normalized === 'canceled'
  ) {
    return 'FAILED';
  }

  if (
    normalized === 'in_progress' ||
    normalized === 'active' ||
    normalized === 'started'
  ) {
    return 'IN PROGRESS';
  }

  return String(
    status || 'UNKNOWN'
  ).toUpperCase();
};


const getStatusColor = (
  status?: string
): string => {
  const normalized =
    String(status || '').toLowerCase();

  if (
    normalized === 'completed' ||
    normalized === 'complete' ||
    normalized === 'finished'
  ) {
    return '#22C55E';
  }

  if (
    normalized === 'failed' ||
    normalized === 'cancelled' ||
    normalized === 'canceled'
  ) {
    return '#EF4444';
  }

  return '#F59E0B';
};


/* =========================================================
   SCREEN
========================================================= */

const InterviewHistoryScreen = ({
  navigation,
}: any) => {

  const [
    history,
    setHistory,
  ] = useState<InterviewHistoryItem[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(null);

  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = (title: string, message: string) => {
    popupOpacity.setValue(0);
    popupScale.setValue(0.85);
    setPopup({ visible: true, title, message });
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(popupScale, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  const closePopup = () => {
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(popupScale, { toValue: 0.9, duration: 150, useNativeDriver: true }),
    ]).start(() => setPopup((prev) => ({ ...prev, visible: false })));
  };


  /* =====================================================
     LOAD HISTORY
  ===================================================== */

  const loadHistory = useCallback(
    async (
      showLoader = true
    ) => {

      try {

        if (showLoader) {
          setLoading(true);
        }

        setError(null);

        console.log(
          '================================'
        );

        console.log(
          'LOADING INTERVIEW HISTORY'
        );

        console.log(
          '================================'
        );


        const response =
          await getInterviewHistory();


        console.log(
          'INTERVIEW HISTORY RESPONSE:',
          JSON.stringify(
            response,
            null,
            2
          )
        );


        /*
         * Backend currently returns:
         *
         * {
         *   count: number,
         *   history: [...]
         * }
         *
         * Keep this defensive because API
         * wrappers can sometimes return
         * the array directly.
         */

        let historyData: any[] = [];


        if (
          Array.isArray(response)
        ) {
          historyData = response;
        }

        else if (
          Array.isArray(
            response?.history
          )
        ) {
          historyData =
            response.history;
        }

        else if (
          Array.isArray(
            response?.data
          )
        ) {
          historyData =
            response.data;
        }

        else if (
          Array.isArray(
            response?.data?.history
          )
        ) {
          historyData =
            response.data.history;
        }


        /*
         * Newest interview first.
         */

        historyData =
          [...historyData].sort(
            (a, b) => {

              const dateA =
                new Date(
                  a?.completed_at ||
                  a?.created_at ||
                  a?.started_at ||
                  0
                ).getTime();

              const dateB =
                new Date(
                  b?.completed_at ||
                  b?.created_at ||
                  b?.started_at ||
                  0
                ).getTime();

              return dateB - dateA;
            }
          );


        setHistory(
          historyData
        );

      } catch (err: any) {

        console.error(
          'INTERVIEW HISTORY ERROR:',
          err
        );

        console.error(
          'HISTORY ERROR RESPONSE:',
          err?.response?.data
        );


        setError(
          err?.response?.data?.detail ||
          err?.message ||
          'Unable to load interview history.'
        );

      } finally {

        setLoading(false);
        setRefreshing(false);

      }

    },
    []
  );


  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  useEffect(() => {

    loadHistory(true);

  }, [loadHistory]);


  /* =====================================================
     PULL TO REFRESH
  ===================================================== */

  const handleRefresh = async () => {

    setRefreshing(true);

    await loadHistory(false);

  };


  /* =====================================================
     OPEN DETAILS
  ===================================================== */

  const handleOpenDetails = (
    item: InterviewHistoryItem
  ) => {

    if (!item?.session_id) {
      showPopup('Unable to open', 'Interview session ID is missing.');
      return;
    }


    navigation.navigate(
      'InterviewCompleted',
      {
        sessionId:
          item.session_id,
      }
    );

  };


  /* =====================================================
     HEADER
  ===================================================== */

  const renderHeader = () => (
    <View style={styles.header}>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() =>
          navigation.goBack()
        }
        activeOpacity={0.8}
      >

        <Ionicons
          name="arrow-back"
          size={24}
          color="#FFFFFF"
        />

      </TouchableOpacity>


      <View style={styles.headerTextContainer}>

        <Text style={styles.headerTitle}>
          Interview History
        </Text>

        <Text style={styles.headerSubtitle}>
          Review your previous interviews
        </Text>

      </View>

    </View>
  );


  /* =====================================================
     EMPTY STATE
  ===================================================== */

  const renderEmptyState = () => {

    if (loading) {
      return null;
    }


    if (error) {

      return (
        <View style={styles.emptyContainer}>

          <View style={styles.emptyIconCircle}>

            <Ionicons
              name="cloud-offline-outline"
              size={42}
              color="#FF6B00"
            />

          </View>


          <Text style={styles.emptyTitle}>
            Couldn't load history
          </Text>


          <Text style={styles.emptySubtitle}>
            {error}
          </Text>


          <TouchableOpacity
            style={styles.retryButton}
            onPress={() =>
              loadHistory(true)
            }
            activeOpacity={0.85}
          >

            <Ionicons
              name="refresh"
              size={20}
              color="#FFFFFF"
            />

            <Text style={styles.retryText}>
              Try Again
            </Text>

          </TouchableOpacity>

        </View>
      );
    }


    return (
      <View style={styles.emptyContainer}>

        <View style={styles.emptyIconCircle}>

          <Ionicons
            name="time-outline"
            size={44}
            color="#FF6B00"
          />

        </View>


        <Text style={styles.emptyTitle}>
          No Interviews Yet
        </Text>


        <Text style={styles.emptySubtitle}>
          Your completed interviews will
          appear here once you finish one.
        </Text>


        <TouchableOpacity
          style={styles.retryButton}
          onPress={() =>
            navigation.navigate(
              'AIInterview'
            )
          }
          activeOpacity={0.85}
        >

          <Text style={styles.retryText}>
            Start Interview
          </Text>

          <Ionicons
            name="arrow-forward"
            size={20}
            color="#FFFFFF"
          />

        </TouchableOpacity>

      </View>
    );
  };


  /* =====================================================
     SCORE BAR
  ===================================================== */

  const ScoreBar = ({
    label,
    score,
  }: {
    label: string;
    score?: number | null;
  }) => {

    const numericScore =
      getScoreNumber(score);


    return (
      <View style={styles.scoreRow}>

        <View style={styles.scoreLabelContainer}>

          <Text style={styles.scoreLabel}>
            {label}
          </Text>

          <Text style={styles.scoreValue}>
            {formatScore(score)}
          </Text>

        </View>


        <View style={styles.progressBackground}>

          <View
            style={[
              styles.progressFill,
              {
                width:
                  `${numericScore}%`,
              },
            ]}
          />

        </View>

      </View>
    );
  };


  /* =====================================================
     INTERVIEW CARD
  ===================================================== */

  const renderInterviewCard = ({
    item,
    index,
  }: {
    item: InterviewHistoryItem;
    index: number;
  }) => {

    const statusColor =
      getStatusColor(
        item.status
      );


    const statusLabel =
      getStatusLabel(
        item.status
      );


    const overallScore =
      item.overall_score;


    return (
      <View style={styles.card}>

        {/* CARD TOP */}

        <View style={styles.cardTop}>

          <View>

            <Text style={styles.interviewNumber}>
              Interview #{history.length - index}
            </Text>

            <Text style={styles.dateText}>
              {formatDateTime(
                item.completed_at ||
                item.created_at ||
                item.started_at
              )}
            </Text>

          </View>


          <View
            style={[
              styles.statusBadge,
              {
                borderColor:
                  statusColor,
              },
            ]}
          >

            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    statusColor,
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color:
                    statusColor,
                },
              ]}
            >
              {statusLabel}
            </Text>

          </View>

        </View>


        {/* OVERALL SCORE */}

        <View style={styles.overallSection}>

          <View>

            <Text style={styles.overallLabel}>
              Overall Score
            </Text>

            <Text style={styles.questionCount}>
              {item.total_questions || 0}{' '}
              Questions
            </Text>

          </View>


          <Text style={styles.overallScore}>
            {formatScore(
              overallScore
            )}
          </Text>

        </View>


        {/* CATEGORY SCORES */}

        <View style={styles.categorySection}>

          <ScoreBar
            label="Technical"
            score={
              item.technical_score
            }
          />

          <ScoreBar
            label="Communication"
            score={
              item.communication_score
            }
          />

          <ScoreBar
            label="Behavioral"
            score={
              item.behavioral_score
            }
          />

          <ScoreBar
            label="Problem Solving"
            score={
              item.problem_solving_score
            }
          />

        </View>


        {/* INTEGRITY */}

        <View style={styles.integrityRow}>

          <View style={styles.integrityLeft}>

            <Ionicons
              name="shield-checkmark-outline"
              size={19}
              color="#22C55E"
            />

            <Text style={styles.integrityText}>
              Integrity
            </Text>

          </View>


          <Text style={styles.integrityScore}>
            {formatScore(
              item.integrity_score
            )}
          </Text>

        </View>


        {/* FOOTER */}

        <TouchableOpacity
          style={styles.detailsButton}
          onPress={() =>
            handleOpenDetails(item)
          }
          activeOpacity={0.85}
        >

          <Text style={styles.detailsButtonText}>
            View Full Result
          </Text>

          <Ionicons
            name="arrow-forward"
            size={20}
            color="#FFFFFF"
          />

        </TouchableOpacity>

      </View>
    );
  };


  /* =====================================================
     LOADING
  ===================================================== */

  if (loading) {

    return (
      <View style={styles.container}>

        {renderHeader()}

        <View style={styles.loadingContainer}>

          <ActivityIndicator
            size="large"
            color="#FF6B00"
          />

          <Text style={styles.loadingText}>
            Loading interview history...
          </Text>

        </View>

      </View>
    );
  }


  /* =====================================================
     MAIN UI
  ===================================================== */

  return (
    <View style={styles.container}>

      <FlatList
        data={history}
        keyExtractor={(
          item,
          index
        ) =>
          item?.session_id ||
          `interview-${index}`
        }

        renderItem={
          renderInterviewCard
        }

        ListHeaderComponent={
          renderHeader
        }

        ListEmptyComponent={
          renderEmptyState
        }

        contentContainerStyle={
          history.length === 0
            ? styles.emptyListContent
            : styles.listContent
        }

        showsVerticalScrollIndicator={
          false
        }

        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={
              handleRefresh
            }
            tintColor="#FF6B00"
            colors={[
              '#FF6B00',
            ]}
          />
        }
      />

      <Modal
        transparent
        visible={popup.visible}
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <Animated.View style={[styles.alertBackdrop, { opacity: popupOpacity }]}>
          <Animated.View
            style={[
              styles.alertCard,
              { transform: [{ scale: popupScale }] },
            ]}
          >
            <View style={styles.alertIconBadge}>
              <Ionicons name="alert-circle" size={34} color="#EF4444" />
            </View>
            <Text style={styles.alertTitle}>{popup.title}</Text>
            <Text style={styles.alertMessage}>{popup.message}</Text>
            <TouchableOpacity
              style={styles.alertButton}
              activeOpacity={0.85}
              onPress={closePopup}
            >
              <Text style={styles.alertButtonText}>Got It</Text>
            </TouchableOpacity>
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

  container: {
    flex: 1,
    backgroundColor: '#020914',
  },


  /* ================= HEADER ================= */

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 22,
  },

  backButton: {
    width: 46,
    height: 46,
    borderRadius: 23,

    backgroundColor: '#101A2E',

    borderWidth: 1,
    borderColor: '#26334D',

    alignItems: 'center',
    justifyContent: 'center',

    marginRight: 14,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '800',
  },

  headerSubtitle: {
    color: '#8B95A7',
    fontSize: 14,
    marginTop: 5,
  },


  /* ================= LIST ================= */

  listContent: {
    paddingBottom: 35,
  },


  emptyListContent: {
    flexGrow: 1,
  },


  /* ================= LOADING ================= */

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: '#9CA3AF',
    fontSize: 15,
    marginTop: 14,
  },


  /* ================= EMPTY ================= */

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
    paddingBottom: 80,
  },

  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,

    backgroundColor: '#111827',

    borderWidth: 1,
    borderColor: '#26334D',

    alignItems: 'center',
    justifyContent: 'center',

    marginBottom: 22,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 10,
  },

  emptySubtitle: {
    color: '#8B95A7',
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },

  retryButton: {
    marginTop: 25,

    minWidth: 160,
    height: 50,

    paddingHorizontal: 20,

    borderRadius: 14,

    backgroundColor: '#FF6B00',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    gap: 9,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },


  /* ================= CARD ================= */

  card: {
    marginHorizontal: 18,
    marginBottom: 18,

    padding: 18,

    backgroundColor: '#0D1729',

    borderRadius: 22,

    borderWidth: 1,
    borderColor: '#202D44',
  },


  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },

  interviewNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },

  dateText: {
    color: '#7F8A9D',
    fontSize: 12,
    marginTop: 5,
  },


  /* ================= STATUS ================= */

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',

    paddingHorizontal: 9,
    paddingVertical: 6,

    borderRadius: 20,

    backgroundColor: '#08111F',

    borderWidth: 1,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,

    marginRight: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },


  /* ================= OVERALL ================= */

  overallSection: {
    marginTop: 22,

    padding: 16,

    borderRadius: 16,

    backgroundColor: '#111A2D',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  overallLabel: {
    color: '#9CA3AF',
    fontSize: 13,
  },

  questionCount: {
    color: '#667085',
    fontSize: 12,
    marginTop: 5,
  },

  overallScore: {
    color: '#19D391',
    fontSize: 27,
    fontWeight: '900',
  },


  /* ================= CATEGORY ================= */

  categorySection: {
    marginTop: 18,
  },

  scoreRow: {
    marginBottom: 12,
  },

  scoreLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    marginBottom: 6,
  },

  scoreLabel: {
    color: '#A8B0BF',
    fontSize: 12,
  },

  scoreValue: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  progressBackground: {
    height: 5,

    width: '100%',

    borderRadius: 5,

    backgroundColor: '#202B40',

    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',

    borderRadius: 5,

    backgroundColor: '#FF6B00',
  },


  /* ================= INTEGRITY ================= */

  integrityRow: {
    marginTop: 5,

    paddingTop: 15,

    borderTopWidth: 1,
    borderTopColor: '#202B40',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  integrityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  integrityText: {
    color: '#A8B0BF',
    fontSize: 13,
    marginLeft: 8,
  },

  integrityScore: {
    color: '#22C55E',
    fontSize: 13,
    fontWeight: '800',
  },


  /* ================= DETAILS BUTTON ================= */

  detailsButton: {
    height: 48,

    marginTop: 17,

    borderRadius: 14,

    backgroundColor: '#FF6B00',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    gap: 8,
  },

  detailsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  alertBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  alertCard: {
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    elevation: 18,
  },
  alertIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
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
  alertButton: {
    width: '100%',
    backgroundColor: '#FF6B00',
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


export default InterviewHistoryScreen;