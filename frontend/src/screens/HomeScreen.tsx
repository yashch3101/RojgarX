import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Modal, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import SearchAndFilter from '../components/SearchAndFilter';
import RecommendedJobs from '../components/RecommendedJobs';
import ProfileDrawer from '../components/ProfileDrawer';
import {
  AdvancedJobFilters,
  getAllJobs,
  getRecommendedJobs,
  getSavedJobs,
  JobFilterChip,
  JobItem,
  saveJob,
  unsaveJob,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
  getMyProfile,
  UserProfile,
} from '../services/api';
import { registerForPushNotificationsAsync } from '../services/pushNotifications';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

type FeedViewMode = 'recommended_preview' | 'recommended_all' | 'all_jobs' | 'saved_jobs';

const HomeScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const handlePressJob = (job: JobItem) => {
    const params = { job, jobId: job.id };
    const parentNav = navigation.getParent();

    if (parentNav) {
      parentNav.navigate('JobDetail', params);
    } else {
      navigation.navigate('JobDetail', params);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<JobFilterChip>('All');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifModalVisible, setNotifModalVisible] = useState<boolean>(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedJobFilters>({});
  const [viewMode, setViewMode] = useState<FeedViewMode>('recommended_preview');
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const loadUserProfile = useCallback(async () => {
    try {
      const profileData = await getMyProfile();
      setUserProfile(profileData);
    } catch (error: any) {
      if (error?.response?.status !== 401) {
        console.error('Failed to load user profile:', error);
      }
    }
  }, []);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await getNotifications(20);
      setNotifications(res.items || []);
      setUnreadCount(res.unread_count ?? 0);
    } catch (error: any) {
      if (error?.response?.status === 401) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }
      console.error('Failed to load notifications:', error);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    registerForPushNotificationsAsync().catch(console.error);
  }, []);

  const handleOpenNotifications = async () => {
    setNotifModalVisible(true);
    await loadNotifications();
  };

  const handleMarkOneRead = async (item: NotificationItem) => {
    if (item.is_read) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markNotificationRead(item.id);
    } catch (error) {
      console.error('Mark read failed:', error);
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch (error) {
      console.error('Mark all read failed:', error);
    }
  };

  const fetchJobsFeed = useCallback(
    async (
      queryText: string,
      chip: JobFilterChip,
      mode: FeedViewMode,
      filters: AdvancedJobFilters,
      targetPage = 1,
      append = false
    ) => {
      setLoading(true);
      try {
        if (mode === 'saved_jobs') {
          const res = await getSavedJobs({
            page: targetPage,
            limit: 20,
          });
          const savedItems = (res.items || []).map((item) => ({
            ...item,
            is_saved: true,
          }));
          setJobs((prev) => (append ? [...prev, ...savedItems] : savedItems));
          setPage(targetPage);
          setHasMore(Boolean(res.has_next));
          return;
        }

        const effectiveLimit = mode === 'recommended_preview' ? 5 : 15;
        const categoryMap: Record<JobFilterChip, 'all' | 'remote' | 'onsite'> = {
          All: 'all',
          'For You': 'all',
          Remote: 'remote',
          'On-site': 'onsite',
        };

        const useRecommendedEndpoint =
          mode === 'recommended_preview' ||
          mode === 'recommended_all' ||
          chip === 'For You';

        const res = useRecommendedEndpoint
          ? await getRecommendedJobs({
              search: queryText,
              category: categoryMap[chip],
              ...filters,
              page: targetPage,
              limit: effectiveLimit,
            })
          : await getAllJobs({
              search: queryText,
              category: categoryMap[chip],
              ...filters,
              page: targetPage,
              limit: effectiveLimit,
            });

        setJobs((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
        setPage(targetPage);
        setHasMore(Boolean(res.has_next));
      } catch (error: any) {
        if (error?.response?.status === 401) {
          if (!append) setJobs([]);
          setHasMore(false);
          setLoading(false);
          return;
        }
        console.error('Failed to load jobs:', error);
        if (!append) setJobs([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobsFeed(searchQuery, activeFilter, viewMode, advancedFilters, 1, false);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, activeFilter, viewMode, advancedFilters, fetchJobsFeed]);

  const handleToggleSave = async (job: JobItem) => {
    const nextSaved = !job.is_saved;

    setJobs((prev) => {
      if (viewMode === 'saved_jobs' && !nextSaved) {
        return prev.filter((item) => item.id !== job.id);
      }
      return prev.map((item) => (item.id === job.id ? { ...item, is_saved: nextSaved } : item));
    });

    try {
      if (nextSaved) {
        await saveJob(job.id);
      } else {
        await unsaveJob(job.id);
      }
    } catch (error) {
      console.error('Save job toggle failed:', error);
      fetchJobsFeed(searchQuery, activeFilter, viewMode, advancedFilters, 1, false);
    }
  };

  const handleViewAllRecommended = () => {
    const nextMode =
      viewMode === 'recommended_all' ? 'recommended_preview' : 'recommended_all';
    setViewMode(nextMode);
  };

  const handleViewAllJobs = () => {
    if (viewMode === 'all_jobs') {
      setViewMode('recommended_preview');
      return;
    }
    if (activeFilter === 'For You') {
      setActiveFilter('All');
    }
    setViewMode('all_jobs');
  };

  const handleToggleSavedView = () => {
    setViewMode((prev) => (prev === 'saved_jobs' ? 'recommended_preview' : 'saved_jobs'));
  };

  const handleLoadMore = () => {
    if (!hasMore || loading) return;
    fetchJobsFeed(searchQuery, activeFilter, viewMode, advancedFilters, page + 1, true);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchJobsFeed(searchQuery, activeFilter, viewMode, advancedFilters, 1, false),
        loadNotifications(),
        loadUserProfile(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchJobsFeed, searchQuery, activeFilter, viewMode, advancedFilters, loadNotifications, loadUserProfile]);

  const isFirstFocus = React.useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      fetchJobsFeed(searchQuery, activeFilter, viewMode, advancedFilters, 1, false);
      loadNotifications();
      loadUserProfile();
    }, [fetchJobsFeed, searchQuery, activeFilter, viewMode, advancedFilters, loadNotifications])
  );

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FF6B00"
            colors={['#FF6B00']}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>
              Rojgar<Text style={styles.logoHighlight}>X</Text>
            </Text>
            <Text style={styles.tagline} numberOfLines={1}>
              AI POWERED CAREER INTELLIGENCE
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.aiCoachButton}
              activeOpacity={0.7}
              onPress={() => (navigation.getParent() || navigation).navigate('AICoach')}
            >
              <MaterialCommunityIcons name="robot-outline" size={16} color="#FF6B00" />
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

            <TouchableOpacity activeOpacity={0.7} onPress={() => setDrawerVisible(true)}>
              <View>
                <Image
                  source={{
                    uri:
                      userProfile?.avatar_url ||
                      'https://ui-avatars.com/api/?name=RX&background=FF6B00&color=fff&rounded=true&bold=true',
                  }}
                  style={styles.profilePic}
                />
                <View style={styles.onlineIndicator} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <SearchAndFilter
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          advancedFilters={advancedFilters}
          onApplyAdvancedFilters={setAdvancedFilters}
        />

        <RecommendedJobs
          jobs={jobs}
          loading={loading}
          onToggleSave={handleToggleSave}
          onPressJob={handlePressJob}
          onViewAllRecommended={handleViewAllRecommended}
          onViewAllJobs={handleViewAllJobs}
          onToggleSavedView={handleToggleSavedView}
          isShowingAllRecommended={viewMode === 'recommended_all'}
          isShowingAllJobs={viewMode === 'all_jobs'}
          isShowingSavedJobs={viewMode === 'saved_jobs'}
          hasMore={viewMode !== 'recommended_preview' && hasMore}
          onLoadMore={handleLoadMore}
        />
      </ScrollView>

      <Modal
        visible={notifModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#0E1629', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '75%', borderWidth: 1, borderColor: '#1E293B' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>Notifications</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={handleMarkAllRead}>
                    <Text style={{ color: '#FF6B00', fontSize: 13, fontWeight: '600' }}>Mark all read</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                  <Ionicons name="close" size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <Text style={{ color: '#94A3B8', textAlign: 'center', paddingVertical: 28 }}>
                  No notifications yet.
                </Text>
              ) : (
                notifications.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => handleMarkOneRead(item)}
                    style={{
                      backgroundColor: item.is_read ? '#050B14' : '#162038',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 10,
                      borderWidth: 1,
                      borderColor: item.is_read ? '#1E293B' : '#FF6B00',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                      {item.title}
                    </Text>
                    <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 4 }}>
                      {item.message}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ProfileDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        profile={userProfile}
        onProfileUpdated={(updated) => setUserProfile(updated)}
        navigation={navigation.getParent() || navigation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerLeft: { flex: 1, paddingRight: 10 },
  logoText: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  logoHighlight: { color: '#FF6B00' },
  tagline: { fontSize: 9, color: '#94A3B8', marginTop: 2, fontWeight: '700', letterSpacing: 0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiCoachButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, gap: 4 },
  aiCoachText: { color: '#FF6B00', fontWeight: '600', fontSize: 12 },
  bellContainer: { position: 'relative', padding: 2 },
  notificationBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#EF4444', width: 14, height: 14, borderRadius: 7, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#050B14' },
  badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },
  profilePic: { width: 36, height: 36, borderRadius: 18 },
  onlineIndicator: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, backgroundColor: '#10B981', borderRadius: 6, borderWidth: 2, borderColor: '#050B14' },
});

export default HomeScreen;