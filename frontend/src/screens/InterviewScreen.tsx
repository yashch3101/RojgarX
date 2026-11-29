import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
} from '@expo/vector-icons';

const InterviewScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('Upcoming');

  const tabs = ['Upcoming', 'Completed', 'Invites', 'Cancelled'];

  const interviewData = [
    {
      id: '1',
      company: 'Google',
      role: 'Backend Developer',
      location: 'Bengaluru, India',
      logo: 'https://logo.clearbit.com/google.com',
      status: 'Confirmed',
      statusColor: '#10B981',
      statusBg: 'rgba(16, 185, 129, 0.15)',
      date: '20 May 2026',
      time: '10:00 AM',
      round: 'Technical',
      duration: '45 mins',
      interviewer: 'Rohit Sharma',
      interviewerPic:
        'https://randomuser.me/api/portraits/men/45.jpg',
      btnText: 'Join',
      btnType: 'primary',
      btnIcon: 'videocam',
    },
    {
      id: '2',
      company: 'Microsoft',
      role: 'Software Engineer',
      location: 'Hyderabad, India',
      logo: 'https://logo.clearbit.com/microsoft.com',
      status: 'Scheduled',
      statusColor: '#F59E0B',
      statusBg: 'rgba(245, 158, 11, 0.15)',
      date: '22 May 2026',
      time: '02:30 PM',
      round: 'HR',
      duration: '30 mins',
      interviewer: 'Neha Verma',
      interviewerPic:
        'https://randomuser.me/api/portraits/women/44.jpg',
      btnText: 'Join',
      btnType: 'secondary',
      btnIcon: 'videocam-outline',
    },
    {
      id: '3',
      company: 'TCS',
      role: 'Data Analyst',
      location: 'Pune, India',
      logo: 'https://logo.clearbit.com/tcs.com',
      status: 'Pending',
      statusColor: '#3B82F6',
      statusBg: 'rgba(59, 130, 246, 0.15)',
      date: '24 May 2026',
      time: '11:00 AM',
      round: 'Managerial',
      duration: '40 mins',
      interviewer: 'Amit Singh',
      interviewerPic:
        'https://randomuser.me/api/portraits/men/32.jpg',
      btnText: 'Details',
      btnType: 'secondary',
      btnIcon: null,
    },
  ];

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

            <Text
              style={styles.tagline}
              numberOfLines={1}
            >
              AI POWERED CAREER INTELLIGENCE
            </Text>
          </View>

          <View style={styles.headerRight}>
            {/* AI COACH */}
            <TouchableOpacity
              style={styles.aiCoachButton}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="robot-outline"
                size={16}
                color="#FF6B00"
              />

              <Text style={styles.aiCoachText}>
                AI Coach
              </Text>
            </TouchableOpacity>

            {/* NOTIFICATION */}
            <TouchableOpacity
              style={styles.bellContainer}
              activeOpacity={0.7}
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color="#94A3B8"
              />

              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>
                  3
                </Text>
              </View>
            </TouchableOpacity>

            {/* PROFILE */}
            <TouchableOpacity activeOpacity={0.7}>
              <View>
                <Image
                  source={{
                    uri: 'https://randomuser.me/api/portraits/men/32.jpg',
                  }}
                  style={styles.profilePic}
                />

                <View
                  style={styles.onlineIndicator}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* =====================================================
            2. PAGE TITLE + INTERVIEW HISTORY
        ===================================================== */}

        <View style={styles.pageTitleSection}>
          <View style={styles.pageTitleLeft}>
            <Text style={styles.pageTitle}>
              Interviews
            </Text>

            <Text style={styles.pageSubtitle}>
              Your scheduled and past interviews
            </Text>
          </View>

          {/* INTERVIEW HISTORY */}
          <TouchableOpacity
            style={styles.calendarBtn}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('InterviewHistory')
            }
          >
            <Feather
              name="clock"
              size={14}
              color="#FF6B00"
            />

            <Text style={styles.calendarBtnText}>
              History
            </Text>

            <Feather
              name="arrow-right"
              size={13}
              color="#FF6B00"
            />
          </TouchableOpacity>
        </View>

        {/* =====================================================
            3. HORIZONTAL SCROLLABLE TABS
        ===================================================== */}

        <View
          style={{
            marginBottom: 25,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: 10,
            }}
          >
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  activeTab === tab &&
                    styles.activeTabBtn,
                ]}
                onPress={() =>
                  setActiveTab(tab)
                }
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab &&
                      styles.activeTabText,
                  ]}
                >
                  {tab}
                </Text>

                {tab === 'Invites' && (
                  <View
                    style={styles.inviteBadge}
                  >
                    <Text
                      style={styles.inviteBadgeText}
                    >
                      2
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* =====================================================
            4. UPCOMING INTERVIEWS
        ===================================================== */}

        <Text style={styles.sectionHeading}>
          Upcoming Interviews
        </Text>

        {/* INTERVIEW CARDS */}
        {interviewData.map((item) => (
          <View
            key={item.id}
            style={styles.card}
          >
            {/* CARD TOP */}
            <View style={styles.cardTop}>
              <View style={styles.cardTopLeft}>
                {/* COMPANY LOGO */}
                <View
                  style={styles.logoWrapper}
                >
                  <Image
                    source={{
                      uri: item.logo,
                    }}
                    style={styles.companyLogo}
                    resizeMode="contain"
                  />
                </View>

                <View
                  style={{
                    flex: 1,
                  }}
                >
                  {/* VIDEO BADGE */}
                  {item.btnIcon && (
                    <View
                      style={styles.videoBadge}
                    >
                      <Ionicons
                        name="videocam"
                        size={10}
                        color="#FF6B00"
                      />

                      <Text
                        style={
                          styles.videoBadgeText
                        }
                      >
                        Video Interview
                      </Text>
                    </View>
                  )}

                  <Text
                    style={styles.jobTitle}
                    numberOfLines={1}
                  >
                    {item.role}
                  </Text>

                  <Text
                    style={styles.companyInfo}
                    numberOfLines={1}
                  >
                    {item.company} •{' '}
                    {item.location}
                  </Text>
                </View>
              </View>

              {/* CARD RIGHT */}
              <View
                style={styles.cardTopRight}
              >
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        item.statusBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          item.statusColor,
                      },
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>

                <View
                  style={
                    styles.dateTimeContainer
                  }
                >
                  <View
                    style={styles.dateTimeRow}
                  >
                    <Feather
                      name="calendar"
                      size={12}
                      color="#94A3B8"
                    />

                    <Text
                      style={
                        styles.dateTimeText
                      }
                    >
                      {item.date}
                    </Text>
                  </View>

                  <View
                    style={styles.dateTimeRow}
                  >
                    <Feather
                      name="clock"
                      size={12}
                      color="#94A3B8"
                    />

                    <Text
                      style={
                        styles.dateTimeText
                      }
                    >
                      {item.time}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* =================================================
                CARD BOTTOM
            ================================================= */}

            <View style={styles.cardBottom}>
              <View
                style={styles.leftInfoGroup}
              >
                {/* ROUND */}
                <View
                  style={styles.infoBlock}
                >
                  <Feather
                    name="calendar"
                    size={12}
                    color="#64748B"
                  />

                  <View>
                    <Text
                      style={
                        styles.infoLabel
                      }
                    >
                      Round
                    </Text>

                    <Text
                      style={
                        styles.infoValue
                      }
                      numberOfLines={1}
                    >
                      {item.round}
                    </Text>
                  </View>
                </View>

                {/* DURATION */}
                <View
                  style={styles.infoBlock}
                >
                  <Feather
                    name="clock"
                    size={12}
                    color="#64748B"
                  />

                  <View>
                    <Text
                      style={
                        styles.infoLabel
                      }
                    >
                      Duration
                    </Text>

                    <Text
                      style={
                        styles.infoValue
                      }
                    >
                      {item.duration}
                    </Text>
                  </View>
                </View>

                {/* INTERVIEWER */}
                <View
                  style={styles.infoBlock}
                >
                  <Image
                    source={{
                      uri: item.interviewerPic,
                    }}
                    style={
                      styles.interviewerPic
                    }
                  />

                  <View>
                    <Text
                      style={
                        styles.infoLabel
                      }
                    >
                      Interviewer
                    </Text>

                    <Text
                      style={
                        styles.infoValue
                      }
                      numberOfLines={1}
                    >
                      {
                        item.interviewer.split(
                          ' '
                        )[0]
                      }
                    </Text>
                  </View>
                </View>
              </View>

              {/* ACTION BUTTON */}
              <View
                style={styles.buttonWrapper}
              >
                <TouchableOpacity
                  style={[
                    styles.joinBtn,
                    item.btnType ===
                      'secondary' &&
                      styles.secondaryJoinBtn,
                  ]}
                  activeOpacity={0.8}
                >
                  {item.btnIcon && (
                    <Ionicons
                      name={
                        item.btnIcon as any
                      }
                      size={14}
                      color={
                        item.btnType ===
                        'primary'
                          ? '#FFF'
                          : '#FF6B00'
                      }
                    />
                  )}

                  <Text
                    style={[
                      styles.joinBtnText,
                      item.btnType ===
                        'secondary' &&
                        styles.secondaryJoinBtnText,
                    ]}
                  >
                    {item.btnText}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* =====================================================
            VIEW ALL
        ===================================================== */}

        <TouchableOpacity
          style={styles.viewAllBtn}
          activeOpacity={0.8}
        >
          <Text style={styles.viewAllText}>
            View all upcoming
          </Text>

          <Feather
            name="arrow-right"
            size={16}
            color="#FF6B00"
          />
        </TouchableOpacity>

        {/* =====================================================
            5. INTERVIEW INSIGHTS
        ===================================================== */}

        <View style={styles.insightsHeader}>
          <Text style={styles.sectionHeading}>
            Interview Insights
          </Text>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
            activeOpacity={0.8}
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

            <Feather
              name="arrow-right"
              size={14}
              color="#FF6B00"
            />
          </TouchableOpacity>
        </View>

        {/* INSIGHTS GRID */}
        <View style={styles.insightsGrid}>
          {/* THIS MONTH */}
          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                {
                  backgroundColor:
                    'rgba(16, 185, 129, 0.15)',
                },
              ]}
            >
              <Feather
                name="trending-up"
                size={16}
                color="#10B981"
              />
            </View>

            <View>
              <Text
                style={styles.insightNumber}
              >
                12
              </Text>

              <Text
                style={styles.insightLabel}
              >
                Interviews{'\n'}This Month
              </Text>
            </View>
          </View>

          {/* COMPLETED */}
          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                {
                  backgroundColor:
                    'rgba(255, 107, 0, 0.15)',
                },
              ]}
            >
              <Feather
                name="check-circle"
                size={16}
                color="#FF6B00"
              />
            </View>

            <View>
              <Text
                style={styles.insightNumber}
              >
                5
              </Text>

              <Text
                style={styles.insightLabel}
              >
                Completed
              </Text>
            </View>
          </View>

          {/* UPCOMING */}
          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                {
                  backgroundColor:
                    'rgba(245, 158, 11, 0.15)',
                },
              ]}
            >
              <Ionicons
                name="hourglass-outline"
                size={16}
                color="#F59E0B"
              />
            </View>

            <View>
              <Text
                style={styles.insightNumber}
              >
                3
              </Text>

              <Text
                style={styles.insightLabel}
              >
                Upcoming
              </Text>
            </View>
          </View>

          {/* PERFORMANCE */}
          <View style={styles.insightItem}>
            <View
              style={[
                styles.insightIconBg,
                {
                  backgroundColor:
                    'rgba(59, 130, 246, 0.15)',
                },
              ]}
            >
              <Feather
                name="star"
                size={16}
                color="#3B82F6"
              />
            </View>

            <View>
              <Text
                style={styles.insightNumber}
              >
                4.2
              </Text>

              <Text
                style={styles.insightLabel}
              >
                Average{'\n'}Performance
              </Text>
            </View>
          </View>
        </View>

        {/* BOTTOM SPACING */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

export default InterviewScreen;

/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: '#050B14',
  },

  screen: {
    flex: 1,
    paddingHorizontal: 20,
  },

  /* =======================================================
     HEADER
  ======================================================= */

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  headerLeft: {
    flex: 1,
    paddingRight: 10,
  },

  logoText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },

  logoHighlight: {
    color: '#FF6B00',
  },

  tagline: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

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

  aiCoachText: {
    color: '#FF6B00',
    fontWeight: '600',
    fontSize: 12,
  },

  bellContainer: {
    position: 'relative',
    padding: 2,
  },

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

  badgeText: {
    color: '#FFF',
    fontSize: 8,
    fontWeight: 'bold',
  },

  profilePic: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },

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

  /* =======================================================
     PAGE TITLE
  ======================================================= */

  pageTitleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  pageTitleLeft: {
    flex: 1,
    paddingRight: 10,
  },

  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  pageSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },

  /* =======================================================
     HISTORY BUTTON
  ======================================================= */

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

  calendarBtnText: {
    color: '#FF6B00',
    fontSize: 12,
    fontWeight: '600',
  },

  /* =======================================================
     TABS
  ======================================================= */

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

  activeTabBtn: {
    backgroundColor: '#FF6B00',
    borderColor: '#FF6B00',
  },

  tabText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },

  activeTabText: {
    color: '#FFFFFF',
  },

  inviteBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },

  inviteBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  /* =======================================================
     SECTION
  ======================================================= */

  sectionHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 15,
  },

  /* =======================================================
     INTERVIEW CARD
  ======================================================= */

  card: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    overflow: 'hidden',
    marginBottom: 15,
  },

  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
  },

  cardTopLeft: {
    flexDirection: 'row',
    flex: 1,
    paddingRight: 10,
  },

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

  companyLogo: {
    width: 28,
    height: 28,
  },

  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor:
      'rgba(255, 107, 0, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 6,
    gap: 4,
  },

  videoBadgeText: {
    color: '#FF6B00',
    fontSize: 9,
    fontWeight: '600',
  },

  jobTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },

  companyInfo: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },

  cardTopRight: {
    alignItems: 'flex-end',
    width: 90,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 10,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },

  dateTimeContainer: {
    gap: 6,
  },

  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  dateTimeText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },

  /* =======================================================
     CARD BOTTOM
  ======================================================= */

  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#050B14',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },

  leftInfoGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 10,
  },

  infoBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  infoLabel: {
    fontSize: 9,
    color: '#64748B',
    marginBottom: 2,
  },

  infoValue: {
    fontSize: 10,
    color: '#E2E8F0',
    fontWeight: '600',
  },

  interviewerPic: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },

  buttonWrapper: {
    justifyContent: 'center',
  },

  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B00',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },

  secondaryJoinBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#1E293B',
  },

  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },

  secondaryJoinBtnText: {
    color: '#FF6B00',
  },

  /* =======================================================
     VIEW ALL
  ======================================================= */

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

  viewAllText: {
    color: '#FF6B00',
    fontSize: 14,
    fontWeight: '600',
  },

  /* =======================================================
     INSIGHTS
  ======================================================= */

  insightsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 15,
  },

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

  insightIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  insightNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },

  insightLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },
});