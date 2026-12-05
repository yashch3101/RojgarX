import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Animated,
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getFreelanceProjects,
  createFreelanceProject,
  applyToFreelanceProject,
  toggleBookmarkFreelanceProject,
  getFreelanceMyWork,
  FreelanceMyWorkResponse,
  FreelanceSortOption,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
} from '../services/api';
import { useFocusEffect } from '@react-navigation/native';

type SortOption = 'newest' | 'budget_high' | 'budget_low' | 'featured';

interface FreelanceProject {
  id: string;
  logo?: string | null;
  title: string;
  description?: string;
  client_name?: string;
  skills: string[] | string;
  isFeatured: boolean;
  timeAgo?: string;
  createdAt?: string | null;
  type: 'Hourly' | 'Fixed Price' | string;
  rate: string;
  workMode: 'Remote' | 'Part Time' | 'On-site' | string;
  totalPrice: string;
  budgetMin?: number;
  budgetMax?: number;
  estTime: string;
  isBookmarked?: boolean;
}

interface ProposalItem {
  id: string;
  projectId: string;
  projectTitle: string;
  bidAmount: string;
  deliveryDays?: number | null;
  proposalNote?: string;
  status: string;
  createdAt?: string | null;
}

interface MyWorkResponse {
  proposals: ProposalItem[];
  activeWork: ProposalItem[];
  payouts: {
    currency: string;
    totalEarned: number;
    pendingEscrow: number;
  };
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  budget_high: 'High Budget',
  budget_low: 'Low Budget',
  featured: 'Featured',
};

const formatTimeAgo = (iso?: string | null) => {
  if (!iso) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Posted just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Posted ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Posted ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Posted ${days}d ago`;
};

const formatSkills = (skills: string[] | string) => {
  if (Array.isArray(skills)) return skills.join(' • ');
  return skills || '';
};

const FreelanceScreen = () => {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const searchInputRef = useRef<TextInput>(null);

  const [projects, setProjects] = useState<FreelanceProject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [sortModalVisible, setSortModalVisible] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Bid Modal state
  const [selectedProject, setSelectedProject] = useState<FreelanceProject | null>(null);
  const [bidAmount, setBidAmount] = useState<string>('');
  const [deliveryDays, setDeliveryDays] = useState<string>('7');
  const [bidNote, setBidNote] = useState<string>('');
  const [submittingBid, setSubmittingBid] = useState<boolean>(false);

  // Post Project Modal state
  const [postModalVisible, setPostModalVisible] = useState<boolean>(false);
  const [postTitle, setPostTitle] = useState<string>('');
  const [postSkills, setPostSkills] = useState<string>('');
  const [postPricingType, setPostPricingType] = useState<'Fixed Price' | 'Hourly'>('Fixed Price');
  const [postWorkMode, setPostWorkMode] = useState<'Remote' | 'Part Time' | 'On-site'>('Remote');
  const [postRateLabel, setPostRateLabel] = useState<string>('');
  const [postBudgetLabel, setPostBudgetLabel] = useState<string>('');
  const [postBudgetMax, setPostBudgetMax] = useState<string>('25000');
  const [postEstTime, setPostEstTime] = useState<string>('Est. 7 - 14 days');
  const [creatingProject, setCreatingProject] = useState<boolean>(false);

  // Work & Deliver / Get Paid modal state
  const [workflowModal, setWorkflowModal] = useState<'work' | 'paid' | null>(null);
  const [myWork, setMyWork] = useState<MyWorkResponse>({
    proposals: [],
    activeWork: [],
    payouts: { currency: 'INR', totalEarned: 0, pendingEscrow: 0 },
  });
  const [loadingWork, setLoadingWork] = useState<boolean>(false);


  const [popup, setPopup] = useState<{
    visible: boolean;
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  }>({ visible: false, type: 'info', title: '', message: '' });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = (
    type: 'success' | 'error' | 'info',
    title: string,
    message: string
  ) => {
    popupOpacity.setValue(0);
    popupScale.setValue(0.85);
    setPopup({ visible: true, type, title, message });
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

  // Freelance Screen Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifModalVisible, setNotifModalVisible] = useState<boolean>(false);
  const [loadingNotifs, setLoadingNotifs] = useState<boolean>(false);
  const [onlyFreelanceNotifs, setOnlyFreelanceNotifs] = useState<boolean>(true);
  const isFirstFocusNotif = useRef<boolean>(true);

  const isFreelanceRelated = (item: NotificationItem): boolean => {
    const hay = `${item.title || ''} ${item.message || ''} ${item.notif_type || ''}`.toLowerCase();
    return (
      hay.includes('freelance') ||
      hay.includes('bid') ||
      hay.includes('proposal') ||
      hay.includes('project') ||
      hay.includes('milestone') ||
      hay.includes('payout') ||
      hay.includes('escrow') ||
      hay.includes('client')
    );
  };

  const loadNotifications = useCallback(async () => {
    try {
      setLoadingNotifs(true);
      const res: any = await getNotifications(25);
      const items: NotificationItem[] = Array.isArray(res)
        ? res
        : Array.isArray(res?.items)
          ? res.items
          : [];
      setNotifications(items);
      setUnreadCount(
        typeof res?.unread_count === 'number'
          ? res.unread_count
          : items.filter((n) => !n.is_read).length
      );
    } catch (err) {
      console.error('Failed to load freelance notifications:', err);
    } finally {
      setLoadingNotifs(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusNotif.current) {
        isFirstFocusNotif.current = false;
        return;
      }
      loadNotifications();
    }, [loadNotifications])
  );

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
      } catch (err) {
        console.error('Failed to mark notification read:', err);
      }
    }

    const text = `${item.title || ''} ${item.message || ''} ${item.notif_type || ''}`.toLowerCase();
    setNotifModalVisible(false);

    if (text.includes('payout') || text.includes('escrow') || text.includes('paid')) {
      await fetchMyWork();
      setWorkflowModal('paid');
    } else if (text.includes('bid') || text.includes('proposal') || text.includes('milestone') || text.includes('deliver')) {
      await fetchMyWork();
      setWorkflowModal('work');
    } else if (text.includes('project') || text.includes('freelance')) {
      await fetchProjects();
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const displayedNotifications = useMemo(() => {
    if (!onlyFreelanceNotifs) return notifications;
    const matched = notifications.filter(isFreelanceRelated);
    return matched.length > 0 ? matched : notifications;
  }, [notifications, onlyFreelanceNotifs]);

  const filters = [
    { name: 'All', icon: null },
    { name: 'Hourly', icon: 'time-outline' },
    { name: 'Fixed Price', icon: 'pricetag-outline' },
    { name: 'Part Time', icon: 'briefcase-outline' },
    { name: 'Remote', icon: 'wifi-outline' },
    { name: 'On-site', icon: 'business-outline' },
  ];

  const fetchProjects = useCallback(async () => {
    try {
      const data = await getFreelanceProjects({
        filter: activeFilter,
        sort: sortBy as FreelanceSortOption,
        limit: 50,
        offset: 0,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      });
      setProjects(Array.isArray(data?.items) ? (data.items as FreelanceProject[]) : []);
    } catch (err) {
      console.error('Failed to fetch freelance projects:', err);
    } finally {
      setLoading(false);
    }
  }, [activeFilter, sortBy, searchQuery]);

  const fetchMyWork = useCallback(async () => {
    try {
      setLoadingWork(true);
      const data: FreelanceMyWorkResponse = await getFreelanceMyWork();
      setMyWork({
        proposals: Array.isArray(data?.proposals) ? data.proposals : [],
        activeWork: Array.isArray(data?.activeWork) ? data.activeWork : [],
        payouts: data?.payouts || { currency: 'INR', totalEarned: 0, pendingEscrow: 0 },
      });
    } catch (err) {
      console.error('Failed to load my work:', err);
    } finally {
      setLoadingWork(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const onRefresh = async () => {
    await loadNotifications();
    setRefreshing(true);
    await fetchProjects();
    setRefreshing(false);
  };

  const toggleBookmark = async (projectId: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, isBookmarked: !p.isBookmarked } : p))
    );
    try {
      const data = await toggleBookmarkFreelanceProject(projectId);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, isBookmarked: Boolean(data?.bookmarked) } : p
        )
      );
    } catch (err) {
      console.error('Bookmark toggle failed:', err);
    }
  };

  const visibleProjects = useMemo(
    () => (isExpanded ? projects : projects.slice(0, 2)),
    [projects, isExpanded]
  );

  const openBidForProject = (project: FreelanceProject) => {
    setSelectedProject(project);
    setBidAmount('');
    setDeliveryDays('7');
    setBidNote('');
  };

  const handleSubmitBid = async () => {
    if (!selectedProject) return;
    if (!bidAmount.trim()) {
      showPopup('error', 'Enter Bid Amount', 'Please enter your proposed budget or rate.');
      return;
    }

    try {
      setSubmittingBid(true);
      const parsedDays = parseInt(deliveryDays, 10);
      await applyToFreelanceProject(selectedProject.id, {
        bid_amount: bidAmount.trim(),
        delivery_days: Number.isNaN(parsedDays) ? null : parsedDays,
        proposal_note: bidNote.trim(),
      });

      setSelectedProject(null);
      await fetchMyWork();
      showPopup(
        'success',
        'Proposal Submitted',
        `Your bid for "${selectedProject.title}" has been saved.`
      );
    } catch (err) {
      console.error('Submit bid error:', err);
      showPopup('error', 'Submission Failed', 'Could not submit your proposal. Please try again.');
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleCreateProject = async () => {
    if (!postTitle.trim() || !postRateLabel.trim() || !postBudgetLabel.trim()) {
      showPopup(
        'error',
        'Missing Fields',
        'Please enter project title, rate label, and budget label.'
      );
      return;
    }

    try {
      setCreatingProject(true);
      const maxNum = parseInt(postBudgetMax, 10) || 0;
      const skillsArr = postSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await createFreelanceProject({
        title: postTitle.trim(),
        skills: skillsArr,
        pricing_type: postPricingType,
        work_mode: postWorkMode,
        rate_label: postRateLabel.trim(),
        budget_label: postBudgetLabel.trim(),
        budget_min: maxNum,
        budget_max: maxNum,
        est_time_label: postEstTime.trim() || 'Est. 7 - 14 days',
        is_featured: false,
      });

      setPostModalVisible(false);
      setPostTitle('');
      setPostSkills('');
      setPostRateLabel('');
      setPostBudgetLabel('');
      await fetchProjects();
      showPopup('success', 'Project Posted', 'Your freelance project is now live.');
    } catch (err) {
      console.error('Create project error:', err);
      showPopup('error', 'Error', 'Could not post project. Please try again.');
    } finally {
      setCreatingProject(false);
    }
  };

  const handleHowItWorksStep = async (step: 1 | 2 | 3 | 4) => {
    if (step === 1) {
      setActiveFilter('All');
      setIsExpanded(true);
      scrollRef.current?.scrollTo({ y: 140, animated: true });
      setTimeout(() => searchInputRef.current?.focus(), 250);
      return;
    }
    if (step === 2) {
      const target = projects[0];
      if (!target) {
        showPopup('info', 'No Projects', 'No freelance project available to bid on right now.');
        return;
      }
      openBidForProject(target);
      return;
    }
    if (step === 3) {
      await fetchMyWork();
      setWorkflowModal('work');
      return;
    }
    await fetchMyWork();
    setWorkflowModal('paid');
  };

  const getTypeStyle = (type: string) => {
    if (type === 'Hourly') {
      return {
        icon: 'time-outline',
        color: '#3B82F6',
        bg: 'rgba(59, 130, 246, 0.15)',
      };
    }
    return {
      icon: 'pricetag-outline',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.15)',
    };
  };

  const getModeStyle = (mode: string) => {
    if (mode === 'Part Time') {
      return {
        icon: 'briefcase-outline',
        color: '#F59E0B',
        bg: 'rgba(245, 158, 11, 0.15)',
      };
    }
    return {
      icon: 'wifi-outline',
      color: '#8B5CF6',
      bg: 'rgba(139, 92, 246, 0.15)',
    };
  };

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.screen}
        contentContainerStyle={{ paddingTop: 15 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />
        }
      >
        {/* 1. Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>
              Rojgar<Text style={styles.logoHighlight}>X</Text>
            </Text>
            <Text style={styles.tagline} numberOfLines={1}>
              Your Skills. Your Freedom.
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
              style={styles.postBtn}
              activeOpacity={0.8}
              onPress={() => setPostModalVisible(true)}
            >
              <Feather
                name="plus-circle"
                size={14}
                color="#FF6B00"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.postBtnText}>Post a Project</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Page Title */}
        <View style={styles.pageTitleSection}>
          <View style={styles.titleTextWrapper}>
            <Text style={styles.pageTitle}>Freelance</Text>
            <Text style={styles.pageSubtitle}>
              Find freelance projects and work on your terms
            </Text>
          </View>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={20}
            color="#94A3B8"
            style={styles.searchIcon}
          />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search freelance projects by title..."
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={(txt) => {
              setSearchQuery(txt);
              setIsExpanded(false);
            }}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.filterIconBtn}
              onPress={() => setSortModalVisible(true)}
            >
              <Ionicons name="options-outline" size={20} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Filters */}
        <View style={{ marginBottom: 20 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filters.map((filter, index) => (
              <TouchableOpacity
                key={filter.name}
                style={[
                  styles.filterChip,
                  activeFilter === filter.name && styles.activeFilterChip,
                  { marginRight: index === filters.length - 1 ? 0 : 10 },
                ]}
                onPress={() => {
                  setActiveFilter(filter.name);
                  setIsExpanded(false);
                }}
              >
                {filter.icon && (
                  <Ionicons
                    name={filter.icon as any}
                    size={14}
                    color={activeFilter === filter.name ? '#FFFFFF' : '#94A3B8'}
                    style={{ marginRight: 6 }}
                  />
                )}
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === filter.name && styles.activeFilterText,
                  ]}
                >
                  {filter.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 5. Promo Banner */}
        <LinearGradient
          colors={['#0E1629', '#050B14']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.promoBanner}
        >
          <View style={styles.promoTextContainer}>
            <Text style={styles.promoTitle}>
              Work on exciting projects{'\n'}and grow your career
            </Text>
            <Text style={styles.promoSubtitle}>Top clients are hiring now!</Text>
          </View>
          <View style={styles.promoImageContainer}>
            <Image
              source={{
                uri: 'https://cdn3d.iconscout.com/3d/premium/thumb/web-developer-4506461-3738664.png',
              }}
              style={styles.promoImage}
              resizeMode="contain"
            />
          </View>
        </LinearGradient>

        {/* 6. Recommended Header + Sort by */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeading}>Recommended for You</Text>
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center' }}
            activeOpacity={0.8}
            onPress={() => setSortModalVisible(true)}
          >
            <Text style={styles.sortText}>Sort by: {SORT_LABELS[sortBy]}</Text>
            <Feather
              name="chevron-down"
              size={14}
              color="#FF6B00"
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>
        </View>

        {/* 7. Freelance Project Cards */}
        {loading && projects.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="small" color="#FF6B00" />
          </View>
        ) : visibleProjects.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No matching freelance projects found.</Text>
          </View>
        ) : (
          visibleProjects.map((project) => {
            const typeMeta = getTypeStyle(project.type);
            const modeMeta = getModeStyle(project.workMode);

            return (
              <TouchableOpacity
                key={project.id}
                style={styles.card}
                activeOpacity={0.9}
                onPress={() => openBidForProject(project)}
              >
                <View style={styles.cardTop}>
                  <View style={styles.logoWrapper}>
                    <Image
                      source={{
                        uri:
                          project.logo ||
                          'https://cdn.iconscout.com/icon/free/png-256/free-figma-3521404-2944870.png',
                      }}
                      style={styles.companyLogo}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={styles.cardMiddle}>
                    {project.isFeatured && (
                      <View style={styles.featuredBadge}>
                        <Feather
                          name="star"
                          size={10}
                          color="#10B981"
                          style={{ marginRight: 4 }}
                        />
                        <Text style={styles.featuredText}>Featured</Text>
                      </View>
                    )}
                    <Text style={styles.projectTitle}>{project.title}</Text>
                    <Text style={styles.projectSkills}>{formatSkills(project.skills)}</Text>
                  </View>

                  <View style={styles.cardRight}>
                    <TouchableOpacity
                      onPress={() => toggleBookmark(project.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons
                        name={project.isBookmarked ? 'bookmark' : 'bookmark-outline'}
                        size={20}
                        color={project.isBookmarked ? '#FF6B00' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                    <Text style={styles.timeAgo}>
                      {project.timeAgo || formatTimeAgo(project.createdAt)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBottom}>
                  <View style={styles.tagsContainer}>
                    <View style={[styles.tag, { backgroundColor: typeMeta.bg }]}>
                      <Ionicons
                        name={typeMeta.icon as any}
                        size={10}
                        color={typeMeta.color}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.tagText, { color: typeMeta.color }]}>
                        {project.type}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.tag,
                        { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
                      ]}
                    >
                      <Ionicons
                        name="cash-outline"
                        size={10}
                        color="#10B981"
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.tagText, { color: '#10B981' }]}>
                        {project.rate}
                      </Text>
                    </View>

                    <View style={[styles.tag, { backgroundColor: modeMeta.bg }]}>
                      <Ionicons
                        name={modeMeta.icon as any}
                        size={10}
                        color={modeMeta.color}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.tagText, { color: modeMeta.color }]}>
                        {project.workMode}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.priceContainer}>
                    <Text style={styles.totalPrice}>{project.totalPrice}</Text>
                    <Text style={styles.estTime}>{project.estTime}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* VIEW ALL PROJECTS -> EXPAND / COLLAPSE IN SAME SCREEN */}
        {projects.length > 2 && (
          <TouchableOpacity
            style={styles.viewAllBtn}
            activeOpacity={0.8}
            onPress={() => setIsExpanded((prev) => !prev)}
          >
            <Text style={styles.viewAllText}>
              {isExpanded ? 'Show less projects' : `View all projects (${projects.length})`}
            </Text>
            <Feather
              name={isExpanded ? 'arrow-up' : 'arrow-right'}
              size={16}
              color="#FF6B00"
              style={{ marginLeft: 6 }}
            />
          </TouchableOpacity>
        )}

        {/* 8. How It Works Section */}
        <Text style={styles.sectionHeading}>How it Works</Text>
        <View style={styles.howItWorksContainer}>
          <View style={styles.dashedLine} />

          <TouchableOpacity
            style={styles.stepItem}
            activeOpacity={0.75}
            onPress={() => handleHowItWorksStep(1)}
          >
            <View
              style={[styles.stepIconBg, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}
            >
              <Feather name="search" size={20} color="#10B981" />
            </View>
            <Text style={styles.stepTitle}>1. Find Projects</Text>
            <Text style={styles.stepSubtitle}>Browse and choose{'\n'}the best projects</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.stepItem}
            activeOpacity={0.75}
            onPress={() => handleHowItWorksStep(2)}
          >
            <View
              style={[styles.stepIconBg, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}
            >
              <Feather name="send" size={20} color="#8B5CF6" />
            </View>
            <Text style={styles.stepTitle}>2. Apply & Bid</Text>
            <Text style={styles.stepSubtitle}>Send proposals and{'\n'}get noticed</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.stepItem}
            activeOpacity={0.75}
            onPress={() => handleHowItWorksStep(3)}
          >
            <View
              style={[styles.stepIconBg, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}
            >
              <Feather name="briefcase" size={20} color="#F59E0B" />
            </View>
            <Text style={styles.stepTitle}>3. Work & Deliver</Text>
            <Text style={styles.stepSubtitle}>Collaborate and{'\n'}deliver quality work</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.stepItem}
            activeOpacity={0.75}
            onPress={() => handleHowItWorksStep(4)}
          >
            <View
              style={[styles.stepIconBg, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}
            >
              <Feather name="credit-card" size={20} color="#3B82F6" />
            </View>
            <Text style={styles.stepTitle}>4. Get Paid</Text>
            <Text style={styles.stepSubtitle}>Receive payments{'\n'}securely</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* SORT BY MODAL */}
      <Modal
        visible={sortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort Projects By</Text>
              <TouchableOpacity onPress={() => setSortModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => {
              const active = sortBy === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.sortOptionRow, active && styles.sortOptionActive]}
                  onPress={() => {
                    setSortBy(key);
                    setSortModalVisible(false);
                  }}
                >
                  <Text
                    style={[styles.sortOptionText, active && styles.sortOptionTextActive]}
                  >
                    {SORT_LABELS[key]}
                  </Text>
                  {active && <Ionicons name="checkmark" size={18} color="#FF6B00" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* POST PROJECT MODAL */}
      <Modal
        visible={postModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPostModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Post a Freelance Project</Text>
              <TouchableOpacity onPress={() => setPostModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
            >
              <TextInput
                style={styles.modalInput}
                placeholder="Project title (e.g. React Native Developer)"
                placeholderTextColor="#64748B"
                value={postTitle}
                onChangeText={setPostTitle}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Skills comma separated (e.g. React Native, TypeScript)"
                placeholderTextColor="#64748B"
                value={postSkills}
                onChangeText={setPostSkills}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(['Fixed Price', 'Hourly'] as const).map((pt) => (
                  <TouchableOpacity
                    key={pt}
                    style={[
                      styles.miniChoiceChip,
                      postPricingType === pt && styles.miniChoiceActive,
                    ]}
                    onPress={() => setPostPricingType(pt)}
                  >
                    <Text style={styles.miniChoiceText}>{pt}</Text>
                  </TouchableOpacity>
                ))}
                {(['Remote', 'Part Time', 'On-site'] as const).map((wm) => (
                  <TouchableOpacity
                    key={wm}
                    style={[
                      styles.miniChoiceChip,
                      postWorkMode === wm && styles.miniChoiceActive,
                    ]}
                    onPress={() => setPostWorkMode(wm)}
                  >
                    <Text style={styles.miniChoiceText}>{wm}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.modalInput}
                placeholder="Rate label (e.g. ₹20,000 - ₹35,000 or ₹800 /hr)"
                placeholderTextColor="#64748B"
                value={postRateLabel}
                onChangeText={setPostRateLabel}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Total budget label (e.g. ₹20,000 - ₹35,000)"
                placeholderTextColor="#64748B"
                value={postBudgetLabel}
                onChangeText={setPostBudgetLabel}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Max budget in INR for sorting (e.g. 35000)"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                value={postBudgetMax}
                onChangeText={setPostBudgetMax}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Estimated time (e.g. Est. 7 - 14 days)"
                placeholderTextColor="#64748B"
                value={postEstTime}
                onChangeText={setPostEstTime}
              />

              <TouchableOpacity
                style={styles.primaryModalBtn}
                onPress={handleCreateProject}
                disabled={creatingProject}
              >
                <Text style={styles.primaryModalBtnText}>
                  {creatingProject ? 'Posting...' : 'Publish Project'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* STEP 2: APPLY & BID MODAL */}
      <Modal
        visible={Boolean(selectedProject)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedProject(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedProject?.title || 'Apply & Bid'}
              </Text>
              <TouchableOpacity onPress={() => setSelectedProject(null)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {selectedProject && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
              >
                <Text style={styles.modalSubText}>
                  Budget: {selectedProject.totalPrice} • {selectedProject.estTime}
                </Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Your bid / rate (e.g. ₹28,000 or ₹900/hr)"
                  placeholderTextColor="#64748B"
                  value={bidAmount}
                  onChangeText={setBidAmount}
                />
                <TextInput
                  style={styles.modalInput}
                  placeholder="Delivery days (e.g. 7)"
                  placeholderTextColor="#64748B"
                  keyboardType="numeric"
                  value={deliveryDays}
                  onChangeText={setDeliveryDays}
                />
                <TextInput
                  style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
                  placeholder="Short proposal / approach..."
                  placeholderTextColor="#64748B"
                  multiline
                  value={bidNote}
                  onChangeText={setBidNote}
                />
                <TouchableOpacity
                  style={styles.primaryModalBtn}
                  onPress={handleSubmitBid}
                  disabled={submittingBid}
                >
                  <Text style={styles.primaryModalBtnText}>
                    {submittingBid ? 'Submitting...' : 'Submit Bid'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* STEP 3 & 4 WORKFLOW MODAL */}
      <Modal
        visible={Boolean(workflowModal)}
        transparent
        animationType="slide"
        onRequestClose={() => setWorkflowModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {workflowModal === 'work' ? '3. Work & Deliver' : '4. Get Paid'}
              </Text>
              <TouchableOpacity onPress={() => setWorkflowModal(null)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {loadingWork ? (
              <ActivityIndicator size="small" color="#FF6B00" />
            ) : workflowModal === 'work' ? (
              <View style={{ gap: 10, maxHeight: 320 }}>
                <Text style={styles.modalSubText}>
                  Your Proposals ({myWork.proposals.length}) • Active ({myWork.activeWork.length})
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {myWork.proposals.length === 0 ? (
                    <Text style={styles.modalBodyText}>
                      No proposals submitted yet. Tap any project or "2. Apply & Bid" to send a proposal.
                    </Text>
                  ) : (
                    myWork.proposals.map((b) => (
                      <View key={b.id} style={styles.bidSummaryCard}>
                        <Text style={styles.bidTitle}>{b.projectTitle}</Text>
                        <Text style={styles.bidAmount}>
                          Bid: {b.bidAmount} • Status: {b.status}
                        </Text>
                        {b.proposalNote ? (
                          <Text style={styles.modalBodyText}>{b.proposalNote}</Text>
                        ) : null}
                      </View>
                    ))
                  )}
                </ScrollView>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <Text style={styles.modalSubText}>
                  Total Earned: ₹{myWork.payouts.totalEarned} • Pending Escrow: ₹
                  {myWork.payouts.pendingEscrow}
                </Text>
                <Text style={styles.modalBodyText}>
                  Accepted milestones and client payouts will automatically reflect here once contracts are completed.
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* FREELANCE NOTIFICATION MODAL */}
      <Modal
        visible={notifModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.notifModalHeader}>
              <View style={styles.notifHeaderTextWrap}>
                <Text style={styles.notifHeaderTitle} numberOfLines={1}>
                  Freelance Notifications
                </Text>
                <Text style={styles.notifSubHint} numberOfLines={1}>
                  Bids, proposals, milestones & payouts
                </Text>
              </View>

              <View style={styles.notifHeaderActions}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={handleMarkAllRead}>
                    <Text style={styles.markAllText}>Mark read</Text>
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
                  onlyFreelanceNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyFreelanceNotifs(true)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    onlyFreelanceNotifs && styles.notifFilterTextActive,
                  ]}
                >
                  Freelance
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.notifFilterChip,
                  !onlyFreelanceNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyFreelanceNotifs(false)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    !onlyFreelanceNotifs && styles.notifFilterTextActive,
                  ]}
                >
                  All ({notifications.length})
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
              {loadingNotifs && notifications.length === 0 ? (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#FF6B00" />
                </View>
              ) : displayedNotifications.length === 0 ? (
                <Text style={styles.modalBodyText}>No notifications right now.</Text>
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
                    <Text style={styles.modalBodyText}>{item.message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ANIMATED ALERT POPUP */}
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
              {
                borderColor:
                  popup.type === 'success'
                    ? 'rgba(16, 185, 129, 0.35)'
                    : popup.type === 'error'
                      ? 'rgba(239, 68, 68, 0.35)'
                      : 'rgba(255, 107, 0, 0.35)',
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <View
              style={[
                styles.alertIconBadge,
                {
                  backgroundColor:
                    popup.type === 'success'
                      ? 'rgba(16, 185, 129, 0.14)'
                      : popup.type === 'error'
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(255, 107, 0, 0.14)',
                },
              ]}
            >
              <Ionicons
                name={
                  popup.type === 'success'
                    ? 'checkmark-circle'
                    : popup.type === 'error'
                      ? 'alert-circle'
                      : 'information-circle'
                }
                size={36}
                color={
                  popup.type === 'success'
                    ? '#10B981'
                    : popup.type === 'error'
                      ? '#EF4444'
                      : '#FF6B00'
                }
              />
            </View>
            <Text style={styles.alertTitle}>{popup.title}</Text>
            <Text style={styles.alertMessage}>{popup.message}</Text>
            <TouchableOpacity
              style={[
                styles.alertButton,
                { backgroundColor: popup.type === 'success' ? '#10B981' : '#FF6B00' },
              ]}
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
  titleTextWrapper: { flex: 1, flexShrink: 1, paddingRight: 10 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  pageSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  postBtnText: { color: '#FF6B00', fontSize: 12, fontWeight: '600' },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    paddingHorizontal: 15,
    height: 50,
    marginBottom: 15,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#F8FAFC' },
  filterIconBtn: { padding: 5 },

  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  filterText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },

  promoBanner: {
    borderRadius: 16,
    padding: 20,
    paddingRight: 10,
    flexDirection: 'row',
    marginBottom: 25,
    minHeight: 110,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  promoTextContainer: { flex: 1.5, justifyContent: 'center' },
  promoTitle: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', lineHeight: 22, marginBottom: 4 },
  promoSubtitle: { fontSize: 11, color: '#FF6B00', fontWeight: '600' },
  promoImageContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  promoImage: { width: 100, height: 90 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 10 },
  sortText: { fontSize: 12, color: '#FF6B00', fontWeight: '600' },

  emptyBox: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: { color: '#94A3B8', fontSize: 13 },

  card: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 16,
    marginBottom: 15,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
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
  cardMiddle: { flex: 1, paddingRight: 10 },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 6,
  },
  featuredText: { color: '#10B981', fontSize: 9, fontWeight: '600' },
  projectTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  projectSkills: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  cardRight: { alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 2 },
  timeAgo: { fontSize: 10, color: '#64748B', marginTop: 15 },

  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 15 },
  tagsContainer: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingRight: 10 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 6,
  },
  tagText: { fontSize: 10, fontWeight: '600' },
  priceContainer: { alignItems: 'flex-end', paddingBottom: 6 },
  totalPrice: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  estTime: { fontSize: 10, color: '#94A3B8', fontWeight: '500' },

  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 25,
  },
  viewAllText: { color: '#FF6B00', fontSize: 14, fontWeight: '600' },

  howItWorksContainer: { flexDirection: 'row', justifyContent: 'space-between', position: 'relative', marginTop: 10 },
  dashedLine: {
    position: 'absolute',
    top: 24,
    left: '10%',
    right: '10%',
    height: 1,
    borderWidth: 1,
    borderColor: '#1E293B',
    borderStyle: 'dashed',
    zIndex: -1,
  },
  stepItem: { alignItems: 'center', width: '24%' },
  stepIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 4,
    borderColor: '#050B14',
  },
  stepTitle: { fontSize: 10, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 2 },
  stepSubtitle: { fontSize: 9, color: '#94A3B8', textAlign: 'center', lineHeight: 12 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#0E1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', flex: 1, paddingRight: 10 },
  modalSubText: { color: '#FF6B00', fontSize: 12, fontWeight: '600' },
  modalBodyText: { color: '#94A3B8', fontSize: 13, lineHeight: 19 },
  modalInput: {
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 13,
  },
  primaryModalBtn: {
    backgroundColor: '#FF6B00',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryModalBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  sortOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#050B14',
  },
  sortOptionActive: { borderWidth: 1, borderColor: '#FF6B00' },
  sortOptionText: { color: '#CBD5E1', fontSize: 14, fontWeight: '500' },
  sortOptionTextActive: { color: '#FF6B00', fontWeight: '700' },
  miniChoiceChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  miniChoiceActive: { borderColor: '#FF6B00', backgroundColor: 'rgba(255,107,0,0.15)' },
  miniChoiceText: { color: '#E2E8F0', fontSize: 11, fontWeight: '600' },
  bidSummaryCard: {
    backgroundColor: '#050B14',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 4,
    marginBottom: 8,
  },
  bidTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  bidAmount: { color: '#10B981', fontSize: 12, fontWeight: '700' },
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
  notifItemCard: { borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1 },
  notifItemRead: { backgroundColor: '#050B14', borderColor: '#1E293B' },
  notifItemUnread: { backgroundColor: '#162038', borderColor: '#FF6B00' },
  notifItemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 },
  notifItemTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF6B00' },
  notifModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  notifHeaderTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  notifHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  notifHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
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
  alertButton: {
    width: '100%',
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

export default FreelanceScreen;