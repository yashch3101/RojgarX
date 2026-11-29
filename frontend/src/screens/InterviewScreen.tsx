import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Linking,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
} from '@expo/vector-icons';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
} from '../services/api';

type TabKey = 'Upcoming' | 'Completed' | 'Invites' | 'Cancelled';

interface ScheduledInterview {
  id: string;
  tab: TabKey;
  company: string;
  role: string;
  location: string;
  logo: string;
  status: string;
  statusColor: string;
  statusBg: string;
  date: string;
  time: string;
  isCurrentMonth: boolean;
  round: string;
  duration: string;
  interviewer: string;
  interviewerRole: string;
  interviewerPic: string;
  meetingUrl?: string;
  scoreOutOfFive?: number;
  notes?: string;
}

const INITIAL_INTERVIEWS: ScheduledInterview[] = [
  {
    id: '1',
    tab: 'Upcoming',
    company: 'Google',
    role: 'Backend Developer',
    location: 'Bengaluru, India',
    logo: 'https://logo.clearbit.com/google.com',
    status: 'Confirmed',
    statusColor: '#10B981',
    statusBg: 'rgba(16, 185, 129, 0.15)',
    date: '20 May 2026',
    time: '10:00 AM',
    isCurrentMonth: true,
    round: 'Technical',
    duration: '45 mins',
    interviewer: 'Rohit Sharma',
    interviewerRole: 'Senior Staff Engineer',
    interviewerPic: 'https://randomuser.me/api/portraits/men/45.jpg',
    meetingUrl: 'https://meet.google.com/new',
    notes: 'System design, APIs, databases, and backend architecture discussion with HR & tech panel.',
  },
  {
    id: '2',
    tab: 'Upcoming',
    company: 'Microsoft',
    role: 'Software Engineer',
    location: 'Hyderabad, India',
    logo: 'https://logo.clearbit.com/microsoft.com',
    status: 'Scheduled',
    statusColor: '#F59E0B',
    statusBg: 'rgba(245, 158, 11, 0.15)',
    date: '22 May 2026',
    time: '02:30 PM',
    isCurrentMonth: true,
    round: 'HR',
    duration: '30 mins',
    interviewer: 'Neha Verma',
    interviewerRole: 'Talent Acquisition Lead',
    interviewerPic: 'https://randomuser.me/api/portraits/women/44.jpg',
    meetingUrl: 'https://meet.google.com/new',
    notes: 'Role alignment, compensation expectations, and team culture round.',
  },
  {
    id: '3',
    tab: 'Upcoming',
    company: 'TCS',
    role: 'Data Analyst',
    location: 'Pune, India',
    logo: 'https://logo.clearbit.com/tcs.com',
    status: 'Pending',
    statusColor: '#3B82F6',
    statusBg: 'rgba(59, 130, 246, 0.15)',
    date: '24 May 2026',
    time: '11:00 AM',
    isCurrentMonth: true,
    round: 'Managerial',
    duration: '40 mins',
    interviewer: 'Amit Singh',
    interviewerRole: 'Analytics Delivery Manager',
    interviewerPic: 'https://randomuser.me/api/portraits/men/32.jpg',
    notes: 'SQL case study, reporting workflows, and stakeholder communication.',
  },
  {
    id: '4',
    tab: 'Invites',
    company: 'Razorpay',
    role: 'Full Stack Engineer',
    location: 'Bengaluru, India',
    logo: 'https://logo.clearbit.com/razorpay.com',
    status: 'Invite',
    statusColor: '#A855F7',
    statusBg: 'rgba(168, 85, 247, 0.15)',
    date: '28 May 2026',
    time: '04:00 PM',
    isCurrentMonth: true,
    round: 'Screening',
    duration: '35 mins',
    interviewer: 'Ananya Rao',
    interviewerRole: 'Engineering Recruiter',
    interviewerPic: 'https://randomuser.me/api/portraits/women/68.jpg',
    meetingUrl: 'https://meet.google.com/new',
    notes: 'HR sent a direct interview invite. Accept or join when ready.',
  },
  {
    id: '5',
    tab: 'Completed',
    company: 'Flipkart',
    role: 'SDE-1',
    location: 'Bengaluru, India',
    logo: 'https://logo.clearbit.com/flipkart.com',
    status: 'Completed',
    statusColor: '#10B981',
    statusBg: 'rgba(16, 185, 129, 0.15)',
    date: '10 May 2026',
    time: '03:00 PM',
    isCurrentMonth: true,
    round: 'Technical',
    duration: '45 mins',
    interviewer: 'Vikram Nair',
    interviewerRole: 'Principal Engineer',
    interviewerPic: 'https://randomuser.me/api/portraits/men/52.jpg',
    scoreOutOfFive: 4.2,
    notes: 'Strong problem-solving and clean API design feedback from panel.',
  },
  {
    id: '6',
    tab: 'Cancelled',
    company: 'Zomato',
    role: 'Backend Engineer',
    location: 'Gurugram, India',
    logo: 'https://logo.clearbit.com/zomato.com',
    status: 'Cancelled',
    statusColor: '#EF4444',
    statusBg: 'rgba(239, 68, 68, 0.15)',
    date: '14 May 2026',
    time: '01:00 PM',
    isCurrentMonth: true,
    round: 'HR',
    duration: '30 mins',
    interviewer: 'Pooja Mehta',
    interviewerRole: 'HR Partner',
    interviewerPic: 'https://randomuser.me/api/portraits/women/29.jpg',
    notes: 'Rescheduled by hiring team.',
  },
];

const InterviewScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabKey>('Upcoming');
  const [interviews, setInterviews] = useState<ScheduledInterview[]>(INITIAL_INTERVIEWS);
  const [showAllInTab, setShowAllInTab] = useState<boolean>(false);
  const [selectedInterview, setSelectedInterview] = useState<ScheduledInterview | null>(null);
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
  }, [loadNotifications])
);

const handleRefresh = async () => {
  setRefreshing(true);
  await loadNotifications();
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
      setInterviews((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                tab: 'Upcoming',
                status: 'Confirmed',
                statusColor: '#10B981',
                statusBg: 'rgba(16, 185, 129, 0.15)',
              }
            : row
        )
      );
      setActiveTab('Upcoming');
      Alert.alert(
        'Invite Accepted',
        `${item.company} (${item.role}) interview has been moved to Upcoming.`
      );
      return;
    }

    if (item.meetingUrl) {
      try {
        const supported = await Linking.canOpenURL(item.meetingUrl);
        if (supported) {
          await Linking.openURL(item.meetingUrl);
          return;
        }
      } catch (err) {
        console.warn('Meeting link open failed:', err);
      }
    }

    Alert.alert(
      'HR Video Call',
      `Joining ${item.company} (${item.round} round) with ${item.interviewer}.`
    );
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
              style={styles.aiCoachButton}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="robot-outline"
                size={16}
                color="#FF6B00"
              />
              <Text style={styles.aiCoachText}>AI Coach</Text>
            </TouchableOpacity>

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

            <TouchableOpacity activeOpacity={0.7}>
              <View>
                <Image
                  source={{
                    uri: 'https://randomuser.me/api/portraits/men/32.jpg',
                  }}
                  style={styles.profilePic}
                />
                <View style={styles.onlineIndicator} />
              </View>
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

        {visibleInterviews.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              No {activeTab.toLowerCase()} interviews right now.
            </Text>
          </View>
        ) : (
          visibleInterviews.map((item) => {
            const canJoin = item.tab === 'Upcoming' || item.tab === 'Invites';
            const btnText =
              item.tab === 'Invites'
                ? 'Accept'
                : item.tab === 'Upcoming'
                ? 'Join'
                : 'Details';
            const btnType = item.id === '1' || item.tab === 'Invites' ? 'primary' : 'secondary';
            const btnIcon =
              item.tab === 'Upcoming'
                ? item.id === '1'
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
});