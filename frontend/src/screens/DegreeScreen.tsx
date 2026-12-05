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
  RefreshControl
} from 'react-native';
import {
  getDegrees,
  getMyDegreeEnrollments,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationItem,
} from '../services/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { DegreeProgram } from './DegreeDetailScreen';

const INITIAL_DEGREES: DegreeProgram[] = [
  {
    id: '1',
    logo: 'https://ui-avatars.com/api/?name=SU&background=0D3B66&color=fff&rounded=true&bold=true',
    title: 'Online B.Tech',
    category: 'B.Tech',
    university: 'Sharda University',
    duration: '4 Years',
    type: 'UG Degree',
    eligibility: '10+2 with PCM (minimum 50% marks) or equivalent.',
    desc: 'Specializations in CSE, ECE, ME, Civil, AI & DS and more.',
    overview: 'Designed for aspiring engineers seeking flexible online learning with live weekend/evening sessions and hands-on lab projects.',
    specializations: ['Computer Science (CSE)', 'AI & Data Science', 'Electronics & Comm.', 'Mechanical'],
    highlights: ['Live interactive faculty sessions', 'Capstone & industry projects', 'Resume & placement cell support'],
    tags: ['Live Classes', 'Industry Projects', 'Placement Support'],
    price: '₹25,000',
    pricePer: '/ Sem',
    totalFees: 'Total Fees: ₹2,00,000',
    emiOption: 'No-cost EMI options available from ₹4,200/month',
  },
  {
    id: '2',
    logo: 'https://ui-avatars.com/api/?name=AM&background=F4A261&color=fff&rounded=true&bold=true',
    title: 'Online BBA',
    category: 'BBA',
    university: 'Amity University Online',
    duration: '3 Years',
    type: 'UG Degree',
    eligibility: '10+2 pass from a recognized board.',
    desc: 'Build strong business fundamentals and leadership skills.',
    overview: 'Covers management, marketing, finance, and analytics through real-world business case studies and virtual mentoring.',
    specializations: ['Marketing & Sales', 'Finance & Accounting', 'Digital Business', 'HR Management'],
    highlights: ['Case-based learning modules', 'Virtual business simulations', 'Career guidance & mock interviews'],
    tags: ['Live Classes', 'Case Studies', 'Career Support'],
    price: '₹18,000',
    pricePer: '/ Sem',
    totalFees: 'Total Fees: ₹1,08,000',
    emiOption: 'Flexible semester & monthly EMI plans available',
  },
  {
    id: '3',
    logo: 'https://ui-avatars.com/api/?name=MU&background=E76F51&color=fff&rounded=true&bold=true',
    title: 'Online MBA',
    category: 'MBA',
    university: 'Manipal University Jaipur',
    duration: '2 Years',
    type: 'PG Degree',
    eligibility: "Bachelor's degree (minimum 50% aggregate) from a recognized university.",
    desc: 'Dual specialization with industry-oriented curriculum.',
    overview: 'Built for working professionals and graduates aiming for leadership roles with dual electives and mentorship.',
    specializations: ['Analytics & Data Science', 'Finance', 'Product & Operations', 'HR'],
    highlights: ['1-on-1 industry mentor sessions', 'Live workshops & peer networking', 'Placement assistance portal'],
    tags: ['Live Classes', 'Industry Mentorship', 'Placement Support'],
    price: '₹30,000',
    pricePer: '/ Sem',
    totalFees: 'Total Fees: ₹1,20,000',
    emiOption: 'Zero-interest EMI options available across 4 semesters',
  },
  {
    id: '4',
    logo: 'https://ui-avatars.com/api/?name=IG&background=2A9D8F&color=fff&rounded=true&bold=true',
    title: 'Online BCA',
    category: 'BCA',
    university: 'IGNOU',
    duration: '3 Years',
    type: 'UG Degree',
    eligibility: '10+2 or equivalent from a recognized board.',
    desc: 'Affordable and flexible learning for a successful IT career.',
    overview: 'Strong foundation in programming, databases, web development, and software engineering at a budget-friendly fee.',
    specializations: ['Software Development', 'Database Systems', 'Web Technologies', 'Cloud Basics'],
    highlights: ['Most affordable UGC online BCA', 'Structured printed & digital study material', 'Pan-India exam centers'],
    tags: ['Self Paced', 'Study Material', 'Exam Support'],
    price: '₹7,200',
    pricePer: '/ Year',
    totalFees: 'Total Fees: ₹21,600',
    emiOption: 'Annual & installment fee payment support',
  },
  {
    id: '5',
    logo: 'https://ui-avatars.com/api/?name=LU&background=6366F1&color=fff&rounded=true&bold=true',
    title: 'Online MCA',
    category: 'MCA',
    university: 'Lovely Professional University (LPU)',
    duration: '2 Years',
    type: 'PG Degree',
    eligibility: 'BCA / B.Sc (CS/IT) or Bachelor’s degree with Mathematics.',
    desc: 'Full-stack engineering, cloud computing & AI applications.',
    overview: 'Advanced computer applications program focused on modern software architecture, cloud deployment, and practical coding.',
    specializations: ['Full Stack Web & Mobile', 'Cloud & DevOps', 'AI & Machine Learning', 'Cyber Security'],
    highlights: ['Coding labs & real-world capstones', 'Tech career coaching', 'Flexible online exams'],
    tags: ['Live Classes', 'Coding Labs', 'Placement Support'],
    price: '₹22,500',
    pricePer: '/ Sem',
    totalFees: 'Total Fees: ₹90,000',
    emiOption: 'Monthly EMI options available',
  },
  {
    id: '6',
    logo: 'https://ui-avatars.com/api/?name=CU&background=0EA5E9&color=fff&rounded=true&bold=true',
    title: 'Online M.Tech',
    category: 'M.Tech',
    university: 'Chandigarh University Online',
    duration: '2 Years',
    type: 'PG Degree',
    eligibility: 'B.E. / B.Tech or equivalent degree in relevant discipline.',
    desc: 'Advanced engineering research, system design & specialization.',
    overview: 'Tailored for engineers looking to deepen technical expertise in specialized domains without leaving their current job.',
    specializations: ['Computer Science & Engg.', 'Data Analytics', 'Embedded Systems'],
    highlights: ['Research & technical dissertation', 'Experienced engineering faculty', 'Flexible working-professional schedule'],
    tags: ['Live Classes', 'Research Projects', 'Career Support'],
    price: '₹28,000',
    pricePer: '/ Sem',
    totalFees: 'Total Fees: ₹1,12,000',
    emiOption: 'Easy EMI plans available',
  },
];

const PRIMARY_FILTERS = ['All', 'B.Tech', 'MBA', 'BCA', 'BBA', 'MCA', 'M.Tech', 'Diploma', 'More'];
const EXTRA_CATEGORIES = ['MCA', 'M.Tech', 'Diploma'];

const DegreeScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const [degrees, setDegrees] = useState<DegreeProgram[]>(INITIAL_DEGREES);
  const [loadingDegrees, setLoadingDegrees] = useState<boolean>(false);
  const [myEnrollments, setMyEnrollments] = useState<any[]>([]);

  const loadDegreesAndEnrollments = useCallback(async () => {
    try {
      setLoadingDegrees(true);
      const [degRes, enrRes] = await Promise.allSettled([
        getDegrees(),
        getMyDegreeEnrollments(),
      ]);
      if (degRes.status === 'fulfilled' && Array.isArray(degRes.value?.items)) {
        setDegrees(degRes.value.items);
        if (degRes.value.items.length >= 2) {
          setCompareIds((prev) =>
            prev.length >= 2 && degRes.value.items.some((d: any) => d.id === prev[0])
              ? prev
              : [degRes.value.items[0].id, degRes.value.items[1].id]
          );
        }
      }
      if (enrRes.status === 'fulfilled' && Array.isArray(enrRes.value?.items)) {
        setMyEnrollments(enrRes.value.items);
      }
    } catch (err) {
      console.error('Failed to load degrees:', err);
    } finally {
      setLoadingDegrees(false);
    }
  }, []);

  useEffect(() => {
    loadDegreesAndEnrollments();
  }, [loadDegreesAndEnrollments]);
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllDegrees, setShowAllDegrees] = useState<boolean>(false);

  // Compare & Filter & Enrollments states
  const [compareIds, setCompareIds] = useState<string[]>(['1', '3']);
  const [compareModalVisible, setCompareModalVisible] = useState<boolean>(false);
  const [filterModalVisible, setFilterModalVisible] = useState<boolean>(false);
  const [enrollmentsModalVisible, setEnrollmentsModalVisible] = useState<boolean>(false);
  const [selectedLevel, setSelectedLevel] = useState<'All' | 'UG Degree' | 'PG Degree'>('All');
  const [maxBudgetPerSem, setMaxBudgetPerSem] = useState<number>(200000);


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

  // Degree Screen Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifModalVisible, setNotifModalVisible] = useState<boolean>(false);
  const [loadingNotifs, setLoadingNotifs] = useState<boolean>(false);
  const [onlyDegreeNotifs, setOnlyDegreeNotifs] = useState<boolean>(true);
  const isFirstFocusNotif = useRef<boolean>(true);

  const isDegreeRelated = (item: NotificationItem): boolean => {
    const hay = `${item.title || ''} ${item.message || ''} ${item.notif_type || ''}`.toLowerCase();
    return (
      hay.includes('degree') ||
      hay.includes('university') ||
      hay.includes('course') ||
      hay.includes('admission') ||
      hay.includes('enroll') ||
      hay.includes('scholarship') ||
      hay.includes('fee') ||
      hay.includes('ugc')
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
      console.error('Failed to load degree notifications:', err);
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
      loadDegreesAndEnrollments();
    }, [loadNotifications])
  );

  const [refreshing, setRefreshing] = useState<boolean>(false);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await Promise.all([
        loadDegreesAndEnrollments(),
        loadNotifications(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [loadDegreesAndEnrollments, loadNotifications]);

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

    if (text.includes('enroll') || text.includes('admission')) {
      setEnrollmentsModalVisible(true);
    } else {
      const matchedDegree = degrees.find(
        (d) =>
          text.includes(d.category.toLowerCase()) ||
          text.includes(d.university.toLowerCase())
      );
      if (matchedDegree) {
        handleOpenDetails(matchedDegree);
      }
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
    if (!onlyDegreeNotifs) return notifications;
    const matched = notifications.filter(isDegreeRelated);
    return matched.length > 0 ? matched : notifications;
  }, [notifications, onlyDegreeNotifs]);

  const filteredDegrees = useMemo(() => {
    return degrees.filter((item) => {
      const matchesChip =
        activeFilter === 'All' ||
        activeFilter === 'More' ||
        item.category.toLowerCase() === activeFilter.toLowerCase();

      const matchesLevel =
        selectedLevel === 'All' || item.type === selectedLevel;

      const numericPrice = parseInt(item.price.replace(/[^\d]/g, ''), 10) || 0;
      const matchesBudget = numericPrice <= maxBudgetPerSem;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.university.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      return matchesChip && matchesLevel && matchesBudget && matchesSearch;
    });
  }, [degrees, activeFilter, selectedLevel, maxBudgetPerSem, searchQuery]);

  const visibleDegrees = useMemo(() => {
    if (showAllDegrees || searchQuery.trim().length > 0 || activeFilter !== 'All' || selectedLevel !== 'All') {
      return filteredDegrees;
    }
    return filteredDegrees.slice(0, 4);
  }, [filteredDegrees, showAllDegrees, searchQuery, activeFilter, selectedLevel]);

  const comparedDegrees = useMemo(
    () => degrees.filter((d) => compareIds.includes(d.id)),
    [degrees, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        showPopup('Limit Reached', 'You can compare up to 3 universities/degrees at a time.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleOpenCompare = () => {
    if (comparedDegrees.length < 2) {
      showPopup(
        'Select at least 2 degrees',
        'Check the "Compare" box on at least 2 degree cards to compare universities side by side.'
      );
      return;
    }
    setCompareModalVisible(true);
  };

  const handleOpenDetails = (degree: DegreeProgram) => {
    navigation.navigate('DegreeDetail', { degree });
  };

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingTop: 15 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF6B00"
            colors={['#FF6B00']}
            progressBackgroundColor="#0E1629"
          />
        }
      >
        {/* 1. Global Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>
              Rojgar<Text style={styles.logoHighlight}>X</Text>
            </Text>
            <Text style={styles.tagline} numberOfLines={1}>
              Learn Today, Lead Tomorrow.
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.bellContainer}
              activeOpacity={0.7}
              onPress={handleOpenNotifications}
            >
              <Ionicons name="notifications-outline" size={24} color="#94A3B8" />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Page Title & Action Buttons */}
        <View style={styles.titleAndActionsRow}>
          <View style={styles.titleTextWrapper}>
            <Text style={styles.pageTitle}>Degree & Education</Text>
            <Text style={styles.pageSubtitle} numberOfLines={1}>
              Explore online degrees from top universities
            </Text>
          </View>

          <View style={styles.topActionsContainer}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => setEnrollmentsModalVisible(true)}
            >
              <Ionicons name="school-outline" size={14} color="#94A3B8" style={{ marginRight: 4 }} />
              <Text style={styles.actionBtnText}>My Enrollments</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                compareIds.length >= 2 && styles.activeActionBtn,
              ]}
              onPress={handleOpenCompare}
            >
              <Ionicons
                name="scale-outline"
                size={14}
                color={compareIds.length >= 2 ? '#FF6B00' : '#94A3B8'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  compareIds.length >= 2 && { color: '#FF6B00' },
                ]}
              >
                Compare ({compareIds.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. Search Bar & Filters */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search courses, universities..."
              placeholderTextColor="#64748B"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.filterBtn}
            onPress={() => setFilterModalVisible(true)}
          >
            <Ionicons name="funnel-outline" size={18} color="#94A3B8" style={{ marginRight: 4 }} />
            <Text style={styles.filterBtnText}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Scrollable Filter Chips */}
        <View style={{ marginBottom: 25 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {PRIMARY_FILTERS.map((filter, index) => {
              const isSelected = activeFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterChip,
                    isSelected && styles.activeFilterChip,
                    { marginRight: index === PRIMARY_FILTERS.length - 1 ? 0 : 8 },
                  ]}
                  onPress={() => {
                    if (filter === 'More') {
                      setFilterModalVisible(true);
                    } else {
                      setActiveFilter(filter);
                    }
                  }}
                >
                  <Text style={[styles.filterText, isSelected && styles.activeFilterText]}>
                    {filter}
                  </Text>
                  {filter === 'More' && (
                    <Feather
                      name="chevron-down"
                      size={14}
                      color={isSelected ? '#FFFFFF' : '#94A3B8'}
                      style={{ marginLeft: 4 }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 5. Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeading}>
            {activeFilter === 'All' ? 'Popular Degrees' : `${activeFilter} Degrees`}
          </Text>
          {filteredDegrees.length > 4 && (
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => setShowAllDegrees((prev) => !prev)}
            >
              <Text style={styles.viewAllText}>
                {showAllDegrees ? 'Show less' : `View all (${filteredDegrees.length})`}
              </Text>
              <Feather
                name={showAllDegrees ? 'arrow-up' : 'arrow-right'}
                size={14}
                color="#FF6B00"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* 6. Degree Cards */}
        {visibleDegrees.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No degrees match your current filter.</Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setActiveFilter('All');
                setSelectedLevel('All');
                setMaxBudgetPerSem(200000);
                setSearchQuery('');
              }}
            >
              <Text style={styles.resetBtnText}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          visibleDegrees.map((item) => {
            const isChecked = compareIds.includes(item.id);
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardLayout}>
                  <View style={styles.leftCol}>
                    <Image source={{ uri: item.logo }} style={styles.uniLogo} resizeMode="contain" />
                    <View style={styles.ugcBadge}>
                      <Text style={styles.ugcText}>UGC Entitled</Text>
                    </View>
                  </View>

                  <View style={styles.rightCol}>
                    <View style={styles.cardHeaderRow}>
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={styles.degreeTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.uniName} numberOfLines={1}>
                          {item.university}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.priceText}>
                          {item.price} <Text style={styles.priceSubText}>{item.pricePer}</Text>
                        </Text>
                        <Text style={styles.totalFeesText}>{item.totalFees}</Text>
                      </View>
                    </View>

                    <View style={styles.metaRow}>
                      <View style={styles.metaItem}>
                        <Ionicons
                          name="calendar-outline"
                          size={12}
                          color="#94A3B8"
                          style={{ marginRight: 4 }}
                        />
                        <Text style={styles.metaText}>{item.duration}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Ionicons
                          name="school-outline"
                          size={12}
                          color="#94A3B8"
                          style={{ marginRight: 4 }}
                        />
                        <Text style={styles.metaText}>{item.type}</Text>
                      </View>
                    </View>

                    <Text style={styles.descText} numberOfLines={2}>
                      {item.desc}
                    </Text>

                    <View style={styles.bottomRow}>
                      <View style={styles.tagsContainer}>
                        {item.tags.map((tag, idx) => (
                          <View key={idx} style={styles.tagBadge}>
                            <Text style={styles.tagBadgeText}>{tag}</Text>
                          </View>
                        ))}
                      </View>

                      <View style={styles.actionContainer}>
                        <TouchableOpacity
                          style={styles.detailsBtn}
                          onPress={() => handleOpenDetails(item)}
                        >
                          <Text style={styles.detailsBtnText}>View Details</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.compareBtn}
                          onPress={() => toggleCompare(item.id)}
                          activeOpacity={0.75}
                        >
                          <View style={[styles.checkbox, isChecked && styles.checkedBox]}>
                            {isChecked && <Ionicons name="checkmark" size={11} color="#FFFFFF" />}
                          </View>
                          <Text style={[styles.compareText, isChecked && { color: '#FF6B00', fontWeight: '700' }]}>
                            Compare
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}

        {/* 7. Bottom Trust Badges */}
        <View style={styles.trustGrid}>
          <View style={styles.trustItem}>
            <View style={[styles.trustIconBg, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>UGC Approved</Text>
              <Text style={styles.trustDesc}>All degrees are UGC entitled & valid</Text>
            </View>
          </View>

          <View style={styles.trustItem}>
            <View style={[styles.trustIconBg, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
              <Ionicons name="wifi-outline" size={20} color="#3B82F6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>100% Online</Text>
              <Text style={styles.trustDesc}>Learn from anywhere at your convenience</Text>
            </View>
          </View>

          <View style={styles.trustItem}>
            <View style={[styles.trustIconBg, { backgroundColor: 'rgba(255, 107, 0, 0.15)' }]}>
              <Ionicons name="card-outline" size={20} color="#FF6B00" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>Easy EMI</Text>
              <Text style={styles.trustDesc}>Flexible payment options available</Text>
            </View>
          </View>

          <View style={styles.trustItem}>
            <View style={[styles.trustIconBg, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
              <Ionicons name="briefcase-outline" size={20} color="#8B5CF6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>Career Support</Text>
              <Text style={styles.trustDesc}>Get placement & career assistance</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* COMPARISON MODAL (OTHER UNIVERSITIES SIDE BY SIDE) */}
      <Modal
        visible={compareModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCompareModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Compare Universities & Degrees</Text>
              <TouchableOpacity onPress={() => setCompareModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {comparedDegrees.map((deg) => (
                <View key={deg.id} style={styles.compareColCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                    <Image source={{ uri: deg.logo }} style={{ width: 38, height: 38, borderRadius: 19, marginRight: 10 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.compareColTitle} numberOfLines={1}>{deg.title}</Text>
                      <Text style={styles.compareColUni} numberOfLines={1}>{deg.university}</Text>
                    </View>
                  </View>

                  <Text style={styles.compareRowLabel}>Fee / Installment</Text>
                  <Text style={styles.compareRowValue}>{deg.price} {deg.pricePer}</Text>

                  <Text style={styles.compareRowLabel}>Total Fees</Text>
                  <Text style={styles.compareRowValue}>{deg.totalFees.replace('Total Fees: ', '')}</Text>

                  <Text style={styles.compareRowLabel}>Duration & Level</Text>
                  <Text style={styles.compareRowValue}>{deg.duration} • {deg.type}</Text>

                  <Text style={styles.compareRowLabel}>Top Highlights</Text>
                  <Text style={styles.compareRowDesc}>{deg.highlights.join(' • ')}</Text>

                  <TouchableOpacity
                    style={styles.compareDetailBtn}
                    onPress={() => {
                      setCompareModalVisible(false);
                      handleOpenDetails(deg);
                    }}
                  >
                    <Text style={styles.compareDetailBtnText}>View Full Details</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* FILTER MODAL */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Degrees</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterGroupTitle}>More Streams</Text>
            <View style={styles.wrapRow}>
              {EXTRA_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.choicePill, activeFilter === cat && styles.choicePillActive]}
                  onPress={() => setActiveFilter(activeFilter === cat ? 'All' : cat)}
                >
                  <Text style={[styles.choicePillText, activeFilter === cat && { color: '#FFF' }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterGroupTitle}>Degree Level</Text>
            <View style={styles.wrapRow}>
              {(['All', 'UG Degree', 'PG Degree'] as const).map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.choicePill, selectedLevel === lvl && styles.choicePillActive]}
                  onPress={() => setSelectedLevel(lvl)}
                >
                  <Text style={[styles.choicePillText, selectedLevel === lvl && { color: '#FFF' }]}>{lvl}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterGroupTitle}>Max Fee per Installment</Text>
            <View style={styles.wrapRow}>
              {[25000, 50000, 75000, 100000, 200000].map((cap) => (
                <TouchableOpacity
                  key={cap}
                  style={[styles.choicePill, maxBudgetPerSem === cap && styles.choicePillActive]}
                  onPress={() => setMaxBudgetPerSem(cap)}
                >
                  <Text style={[styles.choicePillText, maxBudgetPerSem === cap && { color: '#FFF' }]}>
                    {cap === 200000 ? 'Any Budget' : `Up to ₹${cap.toLocaleString('en-IN')}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MY ENROLLMENTS MODAL */}
      <Modal
        visible={enrollmentsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEnrollmentsModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>My Enrollments</Text>
              <TouchableOpacity onPress={() => setEnrollmentsModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            {myEnrollments.length === 0 ? (
              <Text style={styles.emptyText}>
                You haven&apos;t enrolled in any degree program yet. Open any degree &amp; tap &quot;View Details&quot; to explore and apply.
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
                {myEnrollments.map((enr) => (
                  <View
                    key={enr.id}
                    style={{
                      backgroundColor: '#050B14',
                      borderWidth: 1,
                      borderColor: '#1E293B',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 10,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700', flex: 1 }}>
                        {enr.degree?.title}
                      </Text>
                      <Text
                        style={{
                          color: enr.status === 'enrolled' ? '#10B981' : '#FF6B00',
                          fontSize: 11,
                          fontWeight: '700',
                          textTransform: 'uppercase',
                        }}
                      >
                        {enr.status}
                      </Text>
                    </View>
                    <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 2 }}>
                      {enr.degree?.university} • {enr.degree?.duration}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* DEGREE NOTIFICATION MODAL */}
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
                  Degree Notifications
                </Text>
                <Text style={styles.notifSubHint} numberOfLines={1}>
                  Admissions, enrollments, fees & university updates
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
                  onlyDegreeNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyDegreeNotifs(true)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    onlyDegreeNotifs && styles.notifFilterTextActive,
                  ]}
                >
                  Degree
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.notifFilterChip,
                  !onlyDegreeNotifs && styles.notifFilterChipActive,
                ]}
                onPress={() => setOnlyDegreeNotifs(false)}
              >
                <Text
                  style={[
                    styles.notifFilterText,
                    !onlyDegreeNotifs && styles.notifFilterTextActive,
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
                <Text style={styles.emptyText}>No notifications right now.</Text>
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
                    <Text style={styles.notifItemBody}>{item.message}</Text>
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
              { transform: [{ scale: popupScale }] },
            ]}
          >
            <View style={styles.alertIconBadge}>
              <Ionicons name="information-circle" size={34} color="#FF6B00" />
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

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  screen: { flex: 1, paddingHorizontal: 20 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  headerLeft: { flex: 1, paddingRight: 10 },
  logoText: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  logoHighlight: { color: '#FF6B00' },
  tagline: { fontSize: 9, color: '#94A3B8', marginTop: 2, fontWeight: '700', letterSpacing: 0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  aiCoachButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, marginRight: 12, borderWidth: 1, borderColor: '#1E293B' },
  aiCoachText: { color: '#FF6B00', fontWeight: '600', fontSize: 12 },
  bellContainer: { position: 'relative', padding: 2, marginRight: 12 },
  notificationBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#EF4444', width: 14, height: 14, borderRadius: 7, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#050B14' },
  badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },
  profilePic: { width: 36, height: 36, borderRadius: 18 },
  onlineIndicator: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, backgroundColor: '#10B981', borderRadius: 6, borderWidth: 2, borderColor: '#050B14' },

  titleAndActionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  titleTextWrapper: { flexShrink: 1, minWidth: '50%', marginBottom: 10 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  pageSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  topActionsContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1E293B', marginRight: 8 },
  activeActionBtn: { borderColor: '#FF6B00', backgroundColor: 'rgba(255,107,0,0.1)' },
  actionBtnText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },

  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 12, paddingHorizontal: 12, height: 46, marginRight: 10 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 13, color: '#F8FAFC' },
  filterBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 12, paddingHorizontal: 12, height: 46, justifyContent: 'center' },
  filterBtnText: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },

  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  filterText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  viewAllText: { fontSize: 13, color: '#FF6B00', fontWeight: '600' },

  card: { backgroundColor: '#0E1629', borderRadius: 16, borderWidth: 1, borderColor: '#1E293B', padding: 15, marginBottom: 15 },
  cardLayout: { flexDirection: 'row' },
  leftCol: { width: 70, alignItems: 'center', marginRight: 15 },
  uniLogo: { width: 50, height: 50, borderRadius: 25, marginBottom: 15 },
  ugcBadge: { backgroundColor: 'rgba(16, 185, 129, 0.15)', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.3)' },
  ugcText: { color: '#10B981', fontSize: 9, fontWeight: '700', textAlign: 'center' },

  rightCol: { flex: 1 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  degreeTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  uniName: { fontSize: 13, color: '#94A3B8', fontWeight: '500' },
  priceText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  priceSubText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  totalFeesText: { fontSize: 10, color: '#64748B', marginTop: 2 },

  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', marginRight: 15 },
  metaText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  descText: { fontSize: 11, color: '#94A3B8', lineHeight: 16, marginBottom: 12 },

  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  tagsContainer: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingRight: 10 },
  tagBadge: { backgroundColor: '#1E293B', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginRight: 6, marginBottom: 6 },
  tagBadgeText: { fontSize: 9, color: '#94A3B8', fontWeight: '500' },

  actionContainer: { alignItems: 'flex-end', minWidth: 96 },
  detailsBtn: { backgroundColor: '#FF6B00', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, width: '100%', alignItems: 'center', marginBottom: 8 },
  detailsBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  compareBtn: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 15, height: 15, borderWidth: 1, borderColor: '#64748B', borderRadius: 3, marginRight: 6, alignItems: 'center', justifyContent: 'center' },
  checkedBox: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  compareText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  trustGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  trustItem: { width: '48%', flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', padding: 12, borderRadius: 12, marginBottom: 12 },
  trustIconBg: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  trustTitle: { fontSize: 12, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  trustDesc: { fontSize: 9, color: '#94A3B8', lineHeight: 12 },

  emptyCard: { backgroundColor: '#0E1629', borderRadius: 16, borderWidth: 1, borderColor: '#1E293B', padding: 20, alignItems: 'center', marginBottom: 16 },
  emptyText: { color: '#94A3B8', fontSize: 13, lineHeight: 19, textAlign: 'center' },
  resetBtn: { marginTop: 12, backgroundColor: '#FF6B00', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  resetBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#0E1629', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, borderWidth: 1, borderColor: '#1E293B', maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },

  compareColCard: { width: 250, backgroundColor: '#050B14', borderRadius: 14, borderWidth: 1, borderColor: '#1E293B', padding: 14, marginRight: 12 },
  compareColTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  compareColUni: { color: '#94A3B8', fontSize: 11 },
  compareRowLabel: { color: '#64748B', fontSize: 10, fontWeight: '700', marginTop: 10, textTransform: 'uppercase' },
  compareRowValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 2 },
  compareRowDesc: { color: '#CBD5E1', fontSize: 11, lineHeight: 16, marginTop: 2 },
  compareDetailBtn: { marginTop: 14, backgroundColor: '#FF6B00', paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  compareDetailBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  filterGroupTitle: { color: '#CBD5E1', fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choicePill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#050B14', borderWidth: 1, borderColor: '#1E293B' },
  choicePillActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  choicePillText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  applyBtn: { marginTop: 18, backgroundColor: '#FF6B00', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  applyBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  notifModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  notifHeaderTextWrap: { flex: 1, minWidth: 0 },
  notifHeaderTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  notifSubHint: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  notifHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 0 },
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
  notifItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  notifItemTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', flex: 1 },
  notifItemBody: { color: '#94A3B8', fontSize: 13, lineHeight: 19 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF6B00' },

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
    borderColor: 'rgba(255, 107, 0, 0.35)',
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
    backgroundColor: 'rgba(255, 107, 0, 0.14)',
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

export default DegreeScreen;