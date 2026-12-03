import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  RefreshControl,
  ActivityIndicator,
  Clipboard,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  Ionicons,
  Feather,
} from '@expo/vector-icons';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
  getMyScheduledInterviews,
  acceptScheduledInterviewInvite,
  LiveScheduledInterview,
} from '../services/api';

type TabKey = 'Upcoming' | 'Completed' | 'Invites' | 'Cancelled';

type ScheduledInterview = LiveScheduledInterview;

const InterviewScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<TabKey>('Upcoming');
  const [interviews, setInterviews] = useState<ScheduledInterview[]>([]);
  const [loadingInterviews, setLoadingInterviews] = useState<boolean>(true);
  const [showAllInTab, setShowAllInTab] = useState<boolean>(false);
  const [selectedInterview, setSelectedInterview] = useState<ScheduledInterview | null>(null);
  const [joinMeetModal, setJoinMeetModal] = useState<ScheduledInterview | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const [statusPopup, setStatusPopup] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
    buttonText?: string;
  }>({
    visible: false,
    type: 'success',
    title: '',
    message: '',
    buttonText: 'Got it',
  });
  const popupScale = useRef(new Animated.Value(0.8)).current;
  const popupOpacity = useRef(new Animated.Value(0)).current;

  const showAnimatedPopup = (
    type: 'success' | 'error',
    title: string,
    message: string,
    buttonText = 'Got it'
  ) => {
    setStatusPopup({ visible: true, type, title, message, buttonText });
    popupScale.setValue(0.8);
    popupOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(popupScale, {
        toValue: 1,
        friction: 6,
        tension: 95,
        useNativeDriver: true,
      }),
      Animated.timing(popupOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeAnimatedPopup = () => {
    Animated.timing(popupOpacity, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      setStatusPopup((prev) => ({ ...prev, visible: false }));
    });
  };

  const loadInterviews = useCallback(async () => {
    try {
      setLoadingInterviews(true);
      const res = await getMyScheduledInterviews();
      setInterviews(Array.isArray(res?.items) ? res.items : []);
    } catch (error) {
      console.error('Failed to load scheduled interviews:', error);
    } finally {
      setLoadingInterviews(false);
    }
  }, []);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifModalVisible, setNotifModalVisible] = useState<boolean>(false);
  const [loadingNotifs, setLoadingNotifs] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [onlyInterviewNotifs, setOnlyInterviewNotifs] = useState<boolean>(true);
  const isFirstFocus = useRef<boolean>(true);

const isInterviewRelated = (item: NotificationItem): boolean => {
  const hay = `${item.title || ''} ${item.message || ''} ${(item as any).type || ''}`.toLowerCase();
  return (
    hay.includes('interview') ||
    hay.includes('invite') ||
    hay.includes('round') ||
    hay.includes('schedule') ||
    hay.includes('hr') ||
    hay.includes('session') ||
    hay.includes('score')
  );
};

const loadNotifications = useCallback(async () => {
  try {
    setLoadingNotifs(true);
    const res = await getNotifications(25);
    const items = Array.isArray(res?.items) ? res.items : [];
    setNotifications(items);
    setUnreadCount(
      typeof res?.unread_count === 'number'
        ? res.unread_count
        : items.filter((n) => !n.is_read).length
    );
  } catch (error) {
    console.error('Failed to load notifications on InterviewScreen:', error);
  } finally {
    setLoadingNotifs(false);
  }
}, []);

useEffect(() => {
  loadNotifications();
}, [loadNotifications]);

useFocusEffect(
  useCallback(() => {
    if (isFirstFocus.current) {
      isFirstFocus.current = false;
      return;
    }
    loadNotifications();
    loadInterviews();
  }, [loadNotifications, loadInterviews])
);

const handleRefresh = async () => {
  setRefreshing(true);
  await Promise.all([loadNotifications(), loadInterviews()]);
  setRefreshing(false);
};

const handleOpenNotifications = async () => {
  setNotifModalVisible(true);
  await loadNotifications();
};

const handleMarkOneRead = async (item: NotificationItem) => {
  if (!item.is_read) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markNotificationRead(item.id);
    } catch (error) {
      console.error('Failed to mark notification read:', error);
    }
  }

  const text = `${item.title || ''} ${item.message || ''}`.toLowerCase();
  setNotifModalVisible(false);
  if (text.includes('invite')) {
    setActiveTab('Invites');
  } else if (text.includes('complet') || text.includes('score') || text.includes('result')) {
    setActiveTab('Completed');
  } else if (text.includes('cancel')) {
    setActiveTab('Cancelled');
  } else if (text.includes('interview') || text.includes('schedule')) {
    setActiveTab('Upcoming');
  }
};

const handleMarkAllRead = async () => {
  setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  setUnreadCount(0);
  try {
    await markAllNotificationsRead();
  } catch (error) {
    console.error('Failed to mark all notifications read:', error);
  }
};

const displayedNotifications = useMemo(() => {
  if (!onlyInterviewNotifs) return notifications;
  const matched = notifications.filter(isInterviewRelated);
  return matched.length > 0 ? matched : notifications;
}, [notifications, onlyInterviewNotifs]);

  const tabs: TabKey[] = ['Upcoming', 'Completed', 'Invites', 'Cancelled'];

  const invitesCount = useMemo(
    () => interviews.filter((item) => item.tab === 'Invites').length,
    [interviews]
  );

  const filteredInterviews = useMemo(
    () => interviews.filter((item) => item.tab === activeTab),
    [interviews, activeTab]
  );

  const visibleInterviews = showAllInTab
    ? filteredInterviews
    : filteredInterviews.slice(0, 3);

  const insights = useMemo(() => {
    const thisMonthCount = interviews.filter((i) => i.isCurrentMonth).length;
    const completedList = interviews.filter((i) => i.tab === 'Completed');
    const upcomingCount = interviews.filter((i) => i.tab === 'Upcoming').length;

    const rated = completedList
      .map((i) => i.scoreOutOfFive)
      .filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));

    const avgPerformance =
      rated.length > 0
        ? (rated.reduce((sum, val) => sum + val, 0) / rated.length).toFixed(1)
        : '0.0';

    return {
      thisMonth: thisMonthCount,
      completed: completedList.length,
      upcoming: upcomingCount,
      avgPerformance,
    };
  }, [interviews]);

  const handleJoinMeeting = async (item: ScheduledInterview) => {
    if (item.tab === 'Invites') {
      try {
        const res = await acceptScheduledInterviewInvite(item.id);
        setInterviews((prev) =>
          prev.map((row) => (row.id === item.id ? res.item : row))
        );
        setActiveTab('Upcoming');
        showAnimatedPopup(
          'success',
          'Invite Accepted!',
          `${item.company} (${item.role}) interview is confirmed and moved to your Upcoming tab.`,
          'Awesome'
        );
      } catch (err) {
        showAnimatedPopup(
          'error',
          'Action Failed',
          'Could not accept this interview invite right now. Please try again.',
          'Close'
        );
      }
      return;
    }

    setCopiedLink(false);
    setJoinMeetModal(item);
  };

  const handleCopyMeetLink = (url?: string) => {
    if (!url) return;
    Clipboard.setString(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <View
      style={[
        styles.mainWrapper,
        {
          paddingTop: insets.top,
        },
      ]}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{
          paddingTop: 15,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FF6B00"
          />
        }
      >
        {/* =====================================================
          1. GLOBAL HEADER
        ===================================================== */}

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>
              Rojgar
              <Text style={styles.logoHighlight}>X</Text>
            </Text>

            <Text style={styles.tagline} numberOfLines={1}>
              AI POWERED CAREER INTELLIGENCE
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.bellContainer}
              activeOpacity={0.7}
              onPress={handleOpenNotifications}
            >
              <Ionicons name="notifications-outline" size={22} color="#94A3B8" />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.calendarBtn}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('InterviewHistory')}
            >
              <Feather name="clock" size={14} color="#FF6B00" />
              <Text style={styles.calendarBtnText}>History</Text>
              <Feather name="arrow-right" size={13} color="#FF6B00" />
            </TouchableOpacity>
          </View>
        </View>

        {/* =====================================================
          2. PAGE TITLE + INTERVIEW HISTORY
        ===================================================== */}

        <View style={styles.pageTitleSection}>
          <View style={styles.pageTitleLeft}>
            <Text style={styles.pageTitle}>Interviews</Text>
            <Text style={styles.pageSubtitle}>
              Your scheduled and past interviews
            </Text>
          </View>
        </View>

        {/* =====================================================
          3. HORIZONTAL SCROLLABLE TABS
        ===================================================== */}

        <View style={{ marginBottom: 25 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  activeTab === tab && styles.activeTabBtn,
                ]}
                onPress={() => {
                  setActiveTab(tab);
                  setShowAllInTab(false);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText,
                  ]}
                >
                  {tab}
                </Text>

                {tab === 'Invites' && invitesCount > 0 && (
                  <View style={styles.inviteBadge}>
                    <Text style={styles.inviteBadgeText}>{invitesCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* =====================================================
          4. INTERVIEWS LIST BY ACTIVE TAB
        ===================================================== */}

        <Text style={styles.sectionHeading}>
          {activeTab === 'Upcoming'
            ? 'Upcoming Interviews'
            : `${activeTab} Interviews`}
        </Text>

        {loadingInterviews && interviews.length === 0 ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="small" color="#FF6B00" />
            <Text style={[styles.emptyCardText, { marginTop: 8 }]}>
              Loading your scheduled interviews...
            </Text>
          </View>
        ) : visibleInterviews.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              No {activeTab.toLowerCase()} interviews right now.
            </Text>
          </View>
        ) : (
          visibleInterviews.map((item, idx) => {
            const canJoin = item.tab === 'Upcoming' || item.tab === 'Invites';
            const btnText =
              item.tab === 'Invites'
                ? 'Accept'
                : item.tab === 'Upcoming'
                ? 'Join'
                : 'Details';
            const btnType = idx === 0 || item.tab === 'Invites' ? 'primary' : 'secondary';
            const btnIcon =
              item.tab === 'Upcoming'
                ? idx === 0
                  ? 'videocam'
                  : 'videocam-outline'
                : null;

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTopLeft}>
                    <View style={styles.logoWrapper}>
                      <Image
                        source={{ uri: item.logo }}
                        style={styles.companyLogo}
                        resizeMode="contain"
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      {btnIcon && (
                        <View style={styles.videoBadge}>
                          <Ionicons name="videocam" size={10} color="#FF6B00" />
                          <Text style={styles.videoBadgeText}>Video Interview</Text>
                        </View>
                      )}

                      <Text style={styles.jobTitle} numberOfLines={1}>
                        {item.role}
                      </Text>

                      <Text style={styles.companyInfo} numberOfLines={1}>
                        {item.company} • {item.location}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardTopRight}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: item.statusBg },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: item.statusColor }]}>
                        {item.status}
                      </Text>
                    </View>

                    <View style={styles.dateTimeContainer}>
                      <View style={styles.dateTimeRow}>
                        <Feather name="calendar" size={12} color="#94A3B8" />
                        <Text style={styles.dateTimeText}>{item.date}</Text>
                      </View>

                      <View style={styles.dateTimeRow}>
                        <Feather name="clock" size={12} color="#94A3B8" />
                        <Text style={styles.dateTimeText}>{item.time}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.cardBottom}>
                  <View style={styles.leftInfoGroup}>
                    <View style={styles.infoBlock}>
                      <Feather name="calendar" size={12} color="#64748B" />
                      <View>
                        <Text style={styles.infoLabel}>Round</Text>
                        <Text style={styles.infoValue} numberOfLines={1}>
                          {item.round}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.infoBlock}>
                      <Feather name="clock" size={12} color="#64748B" />
                      <View>
                        <Text style={styles.infoLabel}>Duration</Text>
                        <Text style={styles.infoValue}>{item.duration}</Text>
                      </View>
                    </View>

                    <View style={styles.infoBlock}>
                      <Image
                        source={{ uri: item.interviewerPic }}
                        style={styles.interviewerPic}
                      />
                      <View>
                        <Text style={styles.infoLabel}>Interviewer</Text>
                        <Text style={styles.infoValue} numberOfLines={1}>
                          {item.interviewer.split(' ')[0]}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.buttonWrapper}>
                    <TouchableOpacity
                      style={[
                        styles.joinBtn,
                        btnType === 'secondary' && styles.secondaryJoinBtn,
                      ]}
                      activeOpacity={0.8}
                      onPress={() =>
                        canJoin ? handleJoinMeeting(item) : setSelectedInterview(item)
                      }
                    >
                      {btnIcon && (
                        <Ionicons
                          name={btnIcon as any}
                          size={14}
                          color={btnType === 'primary' ? '#FFF' : '#FF6B00'}
                        />
                      )}

                      <Text
                        style={[
                          styles.joinBtnText,
                          btnType === 'secondary' && styles.secondaryJoinBtnText,
                        ]}
                      >
                        {btnText}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}

        {/* =====================================================
            VIEW ALL
        ===================================================== */}

        {filteredInterviews.length > 3 && (
          <TouchableOpacity
            style={styles.viewAllBtn}
            activeOpacity={0.8}
            onPress={() => setShowAllInTab((prev) => !prev)}
          >
            <Text style={styles.viewAllText}>
              {showAllInTab ? 'Show less' : `View all ${activeTab.toLowerCase()}`}
            </Text>
            <Feather
              name={showAllInTab ? 'arrow-up' : 'arrow-right'}
              size={16}
              color="#FF6B00"
            />
          </TouchableOpacity>
        )}

        {/* =====================================================
          5. INTERVIEW INSIGHTS
        ===================================================== */}

        <View style={styles.insightsHeader}>
          <Text style={styles.sectionHeading}>Interview Insights</Text>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
            activeOpacity={0.8}
            onPress={() => {
              const latestCompleted = interviews.find((i) => i.tab === 'Completed');
              if (latestCompleted) {
                setSelectedInterview(latestCompleted);
              } else {
                navigation.navigate('InterviewHistory');
              }
            }}
          >
            <Text
              style={{
                color: '#FF6B00',
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              View Report
            </Text>

            <Feather name="arrow-right" size={14} color="#FF6B00" />
          </TouchableOpacity>
        </View>

        <View style={styles.insightsGrid}>
          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
              ]}
            >
              <Feather name="trending-up" size={16} color="#10B981" />
            </View>
            <View>
              <Text style={styles.insightNumber}>{insights.thisMonth}</Text>
              <Text style={styles.insightLabel}>Interviews{'\n'}This Month</Text>
            </View>
          </View>

          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                { backgroundColor: 'rgba(255, 107, 0, 0.15)' },
              ]}
            >
              <Feather name="check-circle" size={16} color="#FF6B00" />
            </View>
            <View>
              <Text style={styles.insightNumber}>{insights.completed}</Text>
              <Text style={styles.insightLabel}>Completed</Text>
            </View>
          </View>

          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                { backgroundColor: 'rgba(245, 158, 11, 0.15)' },
              ]}
            >
              <Ionicons name="hourglass-outline" size={16} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.insightNumber}>{insights.upcoming}</Text>
              <Text style={styles.insightLabel}>Upcoming</Text>
            </View>
          </View>

          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                { backgroundColor: 'rgba(59, 130, 246, 0.15)' },
              ]}
            >
              <Feather name="star" size={16} color="#3B82F6" />
            </View>
            <View>
              <Text style={styles.insightNumber}>{insights.avgPerformance}</Text>
              <Text style={styles.insightLabel}>Average{'\n'}Performance</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* DETAILS MODAL */}
      <Modal
        visible={Boolean(selectedInterview)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedInterview(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedInterview?.role || 'Interview Details'}
              </Text>
              <TouchableOpacity onPress={() => setSelectedInterview(null)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {selectedInterview && (
              <View style={{ gap: 10 }}>
                <Text style={styles.modalSub}>
                  {selectedInterview.company} • {selectedInterview.location}
                </Text>
                <Text style={styles.modalMeta}>
                  Date: {selectedInterview.date} at {selectedInterview.time}
                </Text>
                <Text style={styles.modalMeta}>
                  Round: {selectedInterview.round} ({selectedInterview.duration})
                </Text>
                <Text style={styles.modalMeta}>
                  Interviewer: {selectedInterview.interviewer} ({selectedInterview.interviewerRole})
                </Text>
                {selectedInterview.scoreOutOfFive !== undefined && (
                  <Text style={styles.modalMeta}>
                    Rating: {selectedInterview.scoreOutOfFive} / 5.0
                  </Text>
                )}
                {selectedInterview.notes && (
                  <Text style={styles.modalNotes}>{selectedInterview.notes}</Text>
                )}

                {selectedInterview.tab === 'Upcoming' && (
                  <TouchableOpacity
                    style={styles.modalJoinBtn}
                    onPress={() => {
                      const target = selectedInterview;
                      setSelectedInterview(null);
                      handleJoinMeeting(target);
                    }}
                  >
                    <Ionicons name="videocam" size={16} color="#FFFFFF" />
                    <Text style={styles.modalJoinText}>Join Video Call</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* GOOGLE MEET & LAPTOP JOIN MODAL */}
      <Modal
        visible={Boolean(joinMeetModal)}
        animationType="slide"
        transparent
        onRequestClose={() => setJoinMeetModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.modalTitle}>Google Meet Session</Text>
                <Text style={styles.modalSub}>
                  {joinMeetModal?.company} • {joinMeetModal?.role}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setJoinMeetModal(null)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {joinMeetModal && (
              <View style={{ gap: 12 }}>
                <View style={styles.laptopNoticeBox}>
                  <Ionicons name="laptop-outline" size={22} color="#F59E0B" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.laptopNoticeTitle}>
                      Laptop / Desktop Required to Join
                    </Text>
                    <Text style={styles.laptopNoticeDesc}>
                      Mobile browser joining is restricted for live coding &amp; screen sharing. Copy the Google Meet link below and open it on your laptop.
                    </Text>
                  </View>
                </View>

                <View style={styles.meetScheduleBox}>
                  <Text style={styles.modalMeta}>
                    <Text style={{ color: '#94A3B8' }}>Scheduled Date: </Text>
                    {joinMeetModal.date}
                  </Text>
                  <Text style={styles.modalMeta}>
                    <Text style={{ color: '#94A3B8' }}>Scheduled Time: </Text>
                    {joinMeetModal.time} ({joinMeetModal.duration})
                  </Text>
                  <Text style={styles.modalMeta}>
                    <Text style={{ color: '#94A3B8' }}>Round &amp; Panel: </Text>
                    {joinMeetModal.round} • {joinMeetModal.interviewer}
                  </Text>
                  {joinMeetModal.notes ? (
                    <Text style={styles.modalNotes}>{joinMeetModal.notes}</Text>
                  ) : null}
                </View>

                <View style={styles.meetLinkBox}>
                  <Text style={styles.meetLinkLabel}>HR Google Meet Link</Text>
                  <Text style={styles.meetLinkValue} selectable>
                    {joinMeetModal.meetingUrl || 'Link will be shared shortly'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.modalJoinBtn}
                  onPress={() => handleCopyMeetLink(joinMeetModal.meetingUrl)}
                >
                  <Ionicons
                    name={copiedLink ? 'checkmark-circle' : 'copy-outline'}
                    size={17}
                    color="#FFFFFF"
                  />
                  <Text style={styles.modalJoinText}>
                    {copiedLink ? 'Link Copied! Open on Laptop' : 'Copy Google Meet Link for Laptop'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ANIMATED STATUS POPUP MODAL */}
      <Modal
        visible={statusPopup.visible}
        transparent
        animationType="none"
        onRequestClose={closeAnimatedPopup}
      >
        <View style={styles.centerPopupBackdrop}>
          <Animated.View
            style={[
              styles.centerPopupCard,
              {
                opacity: popupOpacity,
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <View
              style={[
                styles.popupIconRing,
                statusPopup.type === 'error'
                  ? styles.popupIconRingError
                  : styles.popupIconRingSuccess,
              ]}
            >
              <Ionicons
                name={statusPopup.type === 'error' ? 'alert-circle' : 'checkmark-circle'}
                size={40}
                color={statusPopup.type === 'error' ? '#EF4444' : '#10B981'}
              />
            </View>

            <Text style={styles.popupTitle}>{statusPopup.title}</Text>
            <Text style={styles.popupMessage}>{statusPopup.message}</Text>

            <TouchableOpacity
              style={[
                styles.popupPrimaryBtn,
                statusPopup.type === 'error' && { backgroundColor: '#EF4444' },
              ]}
              activeOpacity={0.85}
              onPress={closeAnimatedPopup}
            >
              <Text style={styles.popupPrimaryBtnText}>
                {statusPopup.buttonText || 'Got it'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <Modal
        visible={notifModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.notifModalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Interview Notifications</Text>
                <Text style={styles.notifSubHint}>
                  Updates for your schedules, invites & rounds
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={handleMarkAllRead}>
                    <Text style={styles.markAllText}>Mark all read</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                  <Ionicons name="close" size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.notifFilterRow}>
              <TouchableOpacity
                style={[
                  styles.notifFilterChip,
                  onlyInterviewNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyInterviewNotifs(true)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    onlyInterviewNotifs && styles.notifFilterTextActive,
                  ]}
                >
                  Interview Updates
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.notifFilterChip,
                  !onlyInterviewNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyInterviewNotifs(false)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    !onlyInterviewNotifs && styles.notifFilterTextActive,
                  ]}
                >
                  All ({notifications.length})
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 340 }}>
              {loadingNotifs && notifications.length === 0 ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#FF6B00" />
                </View>
              ) : displayedNotifications.length === 0 ? (
                <Text style={styles.emptyNotifText}>
                  No notifications right now.
                </Text>
              ) : (
                displayedNotifications.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onPress={() => handleMarkOneRead(item)}
                    style={[
                      styles.notifItemCard,
                      item.is_read ? styles.notifItemRead : styles.notifItemUnread,
                    ]}
                  >
                    <View style={styles.notifItemTop}>
                      <Text style={styles.notifItemTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {!item.is_read && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notifItemMsg}>{item.message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default InterviewScreen;

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  screen: { flex: 1, paddingHorizontal: 20 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  headerLeft: { flex: 1, paddingRight: 10 },
  logoText: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  logoHighlight: { color: '#FF6B00' },
  tagline: { fontSize: 9, color: '#94A3B8', marginTop: 2, fontWeight: '700', letterSpacing: 0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiCoachButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    gap: 4,
  },
  aiCoachText: { color: '#FF6B00', fontWeight: '600', fontSize: 12 },
  bellContainer: { position: 'relative', padding: 2 },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    width: 14,
    height: 14,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#050B14',
  },
  badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },
  profilePic: { width: 36, height: 36, borderRadius: 18 },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    backgroundColor: '#10B981',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#050B14',
  },

  pageTitleSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pageTitleLeft: { flex: 1, paddingRight: 10 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  pageSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },

  calendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },
  calendarBtnText: { color: '#FF6B00', fontSize: 12, fontWeight: '600' },

  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeTabBtn: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  tabText: { fontSize: 13, color: '#94A3B8', fontWeight: '600' },
  activeTabText: { color: '#FFFFFF' },
  inviteBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  inviteBadgeText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },

  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 15 },

  emptyCard: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 22,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyCardText: { color: '#94A3B8', fontSize: 13 },

  card: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    overflow: 'hidden',
    marginBottom: 15,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', padding: 14 },
  cardTopLeft: { flexDirection: 'row', flex: 1, paddingRight: 10 },
  logoWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#050B14',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginRight: 12,
  },
  companyLogo: { width: 28, height: 28 },
  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 0, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 6,
    gap: 4,
  },
  videoBadgeText: { color: '#FF6B00', fontSize: 9, fontWeight: '600' },
  jobTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  companyInfo: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },

  cardTopRight: { alignItems: 'flex-end', width: 90 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, marginBottom: 10 },
  statusText: { fontSize: 10, fontWeight: '600' },
  dateTimeContainer: { gap: 6 },
  dateTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateTimeText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#050B14',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  leftInfoGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 },
  infoBlock: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoLabel: { fontSize: 9, color: '#64748B', marginBottom: 2 },
  infoValue: { fontSize: 10, color: '#E2E8F0', fontWeight: '600' },
  interviewerPic: { width: 20, height: 20, borderRadius: 10 },

  buttonWrapper: { justifyContent: 'center' },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B00',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  secondaryJoinBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#1E293B' },
  joinBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  secondaryJoinBtnText: { color: '#FF6B00' },

  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 6,
    marginBottom: 20,
  },
  viewAllText: { color: '#FF6B00', fontSize: 14, fontWeight: '600' },

  insightsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  insightsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 15 },
  insightItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0E1629',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  insightIconBg: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  insightNumber: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  insightLabel: { fontSize: 10, color: '#94A3B8' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#0E1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  modalSub: { color: '#FF6B00', fontSize: 13, fontWeight: '600' },
  modalMeta: { color: '#E2E8F0', fontSize: 13 },
  modalNotes: { color: '#94A3B8', fontSize: 12, lineHeight: 18, marginTop: 4 },
  modalJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B00',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  modalJoinText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  notifModalCard: {
  backgroundColor: '#0E1629',
  borderTopLeftRadius: 24,
  borderTopRightRadius: 24,
  padding: 20,
  maxHeight: '80%',
  borderWidth: 1,
  borderColor: '#1E293B',
},
notifSubHint: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
markAllText: { color: '#FF6B00', fontSize: 12, fontWeight: '700' },
notifFilterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
notifFilterChip: {
  paddingHorizontal: 12,
  paddingVertical: 6,
  borderRadius: 16,
  backgroundColor: '#050B14',
  borderWidth: 1,
  borderColor: '#1E293B',
},
notifFilterChipActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
notifFilterText: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
notifFilterTextActive: { color: '#FFFFFF' },
emptyNotifText: { color: '#94A3B8', textAlign: 'center', paddingVertical: 28, fontSize: 13 },
notifItemCard: { borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1 },
notifItemRead: { backgroundColor: '#050B14', borderColor: '#1E293B' },
notifItemUnread: { backgroundColor: '#162038', borderColor: '#FF6B00' },
notifItemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
notifItemTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', flex: 1 },
unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF6B00' },
notifItemMsg: { color: '#94A3B8', fontSize: 12, marginTop: 4, lineHeight: 17 },
  laptopNoticeBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: 'rgba(245, 158, 11, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(245, 158, 11, 0.35)',
      borderRadius: 12,
      padding: 12,
    },
  laptopNoticeTitle: {
      color: '#FBBF24',
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 2,
  },
  laptopNoticeDesc: {
      color: '#E2E8F0',
      fontSize: 11.5,
      lineHeight: 16,
  },
    meetScheduleBox: {
      backgroundColor: '#050B14',
      borderWidth: 1,
      borderColor: '#1E293B',
      borderRadius: 12,
      padding: 12,
      gap: 6,
  },
    meetLinkBox: {
      backgroundColor: '#050B14',
      borderWidth: 1,
      borderColor: '#334155',
      borderRadius: 12,
      padding: 12,
  },
    meetLinkLabel: {
      color: '#38BDF8',
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      marginBottom: 4,
  },
    meetLinkValue: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '600',
  },
    centerPopupBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(5, 11, 20, 0.78)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 26,
  },
    centerPopupCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: '#0E1629',
      borderRadius: 24,
      paddingVertical: 24,
      paddingHorizontal: 20,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#1E293B',
  },
    popupIconRing: {
      width: 68,
      height: 68,
      borderRadius: 34,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 14,
      borderWidth: 1.5,
  },
    popupIconRingSuccess: {
      backgroundColor: 'rgba(16, 185, 129, 0.14)',
      borderColor: 'rgba(16, 185, 129, 0.4)',
  },
    popupIconRingError: {
      backgroundColor: 'rgba(239, 68, 68, 0.14)',
      borderColor: 'rgba(239, 68, 68, 0.4)',
  },
    popupTitle: {
      color: '#FFFFFF',
      fontSize: 19,
      fontWeight: '800',
      textAlign: 'center',
      marginBottom: 8,
  },
    popupMessage: {
      color: '#94A3B8',
      fontSize: 13,
      lineHeight: 19,
      textAlign: 'center',
      marginBottom: 20,
  },
    popupPrimaryBtn: {
      width: '100%',
      backgroundColor: '#FF6B00',
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: 'center',
  },
    popupPrimaryBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
  },
});