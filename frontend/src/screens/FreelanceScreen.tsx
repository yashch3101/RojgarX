import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const FreelanceScreen = () => {
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState('All');

  const filters = [
    { name: 'All', icon: null },
    { name: 'Hourly', icon: 'time-outline' },
    { name: 'Fixed Price', icon: 'pricetag-outline' },
    { name: 'Part Time', icon: 'briefcase-outline' },
    { name: 'Remote', icon: 'wifi-outline' },
    { name: 'On-site', icon: 'business-outline' },
  ];

  const freelanceProjects = [
    {
      id: '1',
      logo: 'https://cdn.iconscout.com/icon/free/png-256/free-figma-3521404-2944870.png',
      title: 'UI/UX Designer for SaaS Dashboard',
      skills: 'Figma • Design System • Dashboard',
      isFeatured: true,
      timeAgo: 'Posted 1h ago',
      type: 'Hourly',
      typeIcon: 'time-outline',
      typeColor: '#3B82F6',
      typeBg: 'rgba(59, 130, 246, 0.15)',
      rate: '₹800 - ₹1,200 /hr',
      rateIcon: 'cash-outline',
      rateColor: '#10B981',
      rateBg: 'rgba(16, 185, 129, 0.15)',
      workMode: 'Remote',
      workModeIcon: 'wifi-outline',
      workModeColor: '#8B5CF6',
      workModeBg: 'rgba(139, 92, 246, 0.15)',
      totalPrice: '₹25,000 - ₹40,000',
      estTime: 'Est. 20 - 30 hrs / week'
    },
    {
      id: '2',
      logo: 'https://cdn.iconscout.com/icon/free/png-256/free-wordpress-201-1175052.png',
      title: 'WordPress Website Development',
      skills: 'WordPress • Elementor • SEO',
      isFeatured: false,
      timeAgo: 'Posted 3h ago',
      type: 'Fixed Price',
      typeIcon: 'pricetag-outline',
      typeColor: '#10B981',
      typeBg: 'rgba(16, 185, 129, 0.15)',
      rate: '₹15,000 - ₹30,000',
      rateIcon: 'cash-outline',
      rateColor: '#10B981',
      rateBg: 'rgba(16, 185, 129, 0.15)',
      workMode: 'Remote',
      workModeIcon: 'wifi-outline',
      workModeColor: '#8B5CF6',
      workModeBg: 'rgba(139, 92, 246, 0.15)',
      totalPrice: '₹15,000 - ₹30,000',
      estTime: 'Est. 7 - 10 days'
    },
    {
      id: '3',
      logo: 'https://cdn.iconscout.com/icon/free/png-256/free-google-1772223-1507807.png',
      title: 'Mobile App Developer (Flutter)',
      skills: 'Flutter • Firebase • API Integration',
      isFeatured: false,
      timeAgo: 'Posted 5h ago',
      type: 'Fixed Price',
      typeIcon: 'pricetag-outline',
      typeColor: '#10B981',
      typeBg: 'rgba(16, 185, 129, 0.15)',
      rate: '₹40,000 - ₹70,000',
      rateIcon: 'cash-outline',
      rateColor: '#10B981',
      rateBg: 'rgba(16, 185, 129, 0.15)',
      workMode: 'Remote',
      workModeIcon: 'wifi-outline',
      workModeColor: '#8B5CF6',
      workModeBg: 'rgba(139, 92, 246, 0.15)',
      totalPrice: '₹40,000 - ₹70,000',
      estTime: 'Est. 15 - 20 days'
    },
    {
      id: '4',
      logo: 'https://cdn.iconscout.com/icon/free/png-256/free-shopify-226579.png',
      title: 'Shopify Store Customization',
      skills: 'Shopify • Liquid • E-commerce',
      isFeatured: false,
      timeAgo: 'Posted 8h ago',
      type: 'Hourly',
      typeIcon: 'time-outline',
      typeColor: '#3B82F6',
      typeBg: 'rgba(59, 130, 246, 0.15)',
      rate: '₹600 - ₹900 /hr',
      rateIcon: 'cash-outline',
      rateColor: '#3B82F6',
      rateBg: 'rgba(59, 130, 246, 0.15)',
      workMode: 'Part Time',
      workModeIcon: 'briefcase-outline',
      workModeColor: '#F59E0B',
      workModeBg: 'rgba(245, 158, 11, 0.15)',
      totalPrice: '₹10,000 - ₹15,000',
      estTime: 'Est. 10 - 15 hrs / week'
    }
  ];

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}> 
      <ScrollView 
        style={styles.screen} 
        contentContainerStyle={{ paddingTop: 15 }}
        showsVerticalScrollIndicator={false}
      >
        
        {/* 1. Header (Dark Theme) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>Rojgar<Text style={styles.logoHighlight}>X</Text></Text>
            <Text style={styles.tagline} numberOfLines={1}>Your Skills. Your Freedom.</Text> 
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.aiCoachButton} activeOpacity={0.7}>
              <MaterialCommunityIcons name="robot-outline" size={16} color="#FF6B00" style={{ marginRight: 4 }} />
              <Text style={styles.aiCoachText}>AI Coach</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
              <Ionicons name="notifications-outline" size={22} color="#94A3B8" />
              <View style={styles.notificationBadge}><Text style={styles.badgeText}>3</Text></View>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7}>
              <View>
                <Image source={{ uri: 'https://randomuser.me/api/portraits/men/32.jpg' }} style={styles.profilePic} />
                <View style={styles.onlineIndicator} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Page Title & Post Button */}
        <View style={styles.pageTitleSection}>
          <View style={styles.titleTextWrapper}>
            <Text style={styles.pageTitle}>Freelance</Text>
            <Text style={styles.pageSubtitle}>Find freelance projects and work on your terms</Text>
          </View>
          <TouchableOpacity style={styles.postBtn}>
            <Feather name="plus-circle" size={14} color="#FF6B00" style={{ marginRight: 6 }} />
            <Text style={styles.postBtnText}>Post a Project</Text>
          </TouchableOpacity>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search freelance projects by title..."
            placeholderTextColor="#64748B"
          />
          <TouchableOpacity style={styles.filterIconBtn}>
            <Ionicons name="options-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>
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
                  { marginRight: index === filters.length - 1 ? 0 : 10 }
                ]}
                onPress={() => setActiveFilter(filter.name)}
              >
                {filter.icon && (
                  <Ionicons 
                    name={filter.icon as any} 
                    size={14} 
                    color={activeFilter === filter.name ? '#FFFFFF' : '#94A3B8'} 
                    style={{ marginRight: 6 }}
                  />
                )}
                <Text style={[styles.filterText, activeFilter === filter.name && styles.activeFilterText]}>
                  {filter.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 5. Promo Banner (Dark Theme) */}
        <LinearGradient 
          colors={['#0E1629', '#050B14']} 
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.promoBanner}
        >
          <View style={styles.promoTextContainer}>
            <Text style={styles.promoTitle}>Work on exciting projects{'\n'}and grow your career</Text>
            <Text style={styles.promoSubtitle}>Top clients are hiring now!</Text>
          </View>
          <View style={styles.promoImageContainer}>
            <Image 
              source={{ uri: 'https://cdn3d.iconscout.com/3d/premium/thumb/web-developer-4506461-3738664.png' }} 
              style={styles.promoImage} 
              resizeMode="contain" 
            />
          </View>
        </LinearGradient>

        {/* 6. Recommended Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeading}>Recommended for You</Text>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.sortText}>Sort by: Newest</Text>
            <Feather name="chevron-down" size={14} color="#FF6B00" style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        </View>

        {/* 7. Freelance Project Cards (Dark Theme) */}
        {freelanceProjects.map((project) => (
          <View key={project.id} style={styles.card}>
            
            <View style={styles.cardTop}>
              <View style={styles.logoWrapper}>
                <Image source={{ uri: project.logo }} style={styles.companyLogo} resizeMode="contain" />
              </View>
              
              <View style={styles.cardMiddle}>
                {project.isFeatured && (
                  <View style={styles.featuredBadge}>
                    <Feather name="star" size={10} color="#10B981" style={{ marginRight: 4 }} />
                    <Text style={styles.featuredText}>Featured</Text>
                  </View>
                )}
                <Text style={styles.projectTitle}>{project.title}</Text>
                <Text style={styles.projectSkills}>{project.skills}</Text>
              </View>

              <View style={styles.cardRight}>
                <TouchableOpacity>
                  <Ionicons name="bookmark-outline" size={20} color="#94A3B8" />
                </TouchableOpacity>
                <Text style={styles.timeAgo}>{project.timeAgo}</Text>
              </View>
            </View>

            {/* Bottom Row */}
            <View style={styles.cardBottom}>
              <View style={styles.tagsContainer}>
                <View style={[styles.tag, { backgroundColor: project.typeBg }]}>
                  <Ionicons name={project.typeIcon as any} size={10} color={project.typeColor} style={{ marginRight: 4 }} />
                  <Text style={[styles.tagText, { color: project.typeColor }]}>{project.type}</Text>
                </View>
                <View style={[styles.tag, { backgroundColor: project.rateBg }]}>
                  <Ionicons name={project.rateIcon as any} size={10} color={project.rateColor} style={{ marginRight: 4 }} />
                  <Text style={[styles.tagText, { color: project.rateColor }]}>{project.rate}</Text>
                </View>
                <View style={[styles.tag, { backgroundColor: project.workModeBg }]}>
                  <Ionicons name={project.workModeIcon as any} size={10} color={project.workModeColor} style={{ marginRight: 4 }} />
                  <Text style={[styles.tagText, { color: project.workModeColor }]}>{project.workMode}</Text>
                </View>
              </View>

              <View style={styles.priceContainer}>
                <Text style={styles.totalPrice}>{project.totalPrice}</Text>
                <Text style={styles.estTime}>{project.estTime}</Text>
              </View>
            </View>
            
          </View>
        ))}

        <TouchableOpacity style={styles.viewAllBtn}>
          <Text style={styles.viewAllText}>View all projects</Text>
          <Feather name="arrow-right" size={16} color="#FF6B00" style={{ marginLeft: 6 }} />
        </TouchableOpacity>

        {/* 8. How It Works Section */}
        <Text style={styles.sectionHeading}>How it Works</Text>
        <View style={styles.howItWorksContainer}>
          <View style={styles.dashedLine} />

          <View style={styles.stepItem}>
            <View style={[styles.stepIconBg, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Feather name="search" size={20} color="#10B981" />
            </View>
            <Text style={styles.stepTitle}>1. Find Projects</Text>
            <Text style={styles.stepSubtitle}>Browse and choose{'\n'}the best projects</Text>
          </View>

          <View style={styles.stepItem}>
            <View style={[styles.stepIconBg, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
              <Feather name="send" size={20} color="#8B5CF6" />
            </View>
            <Text style={styles.stepTitle}>2. Apply & Bid</Text>
            <Text style={styles.stepSubtitle}>Send proposals and{'\n'}get noticed</Text>
          </View>

          <View style={styles.stepItem}>
            <View style={[styles.stepIconBg, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Feather name="briefcase" size={20} color="#F59E0B" />
            </View>
            <Text style={styles.stepTitle}>3. Work & Deliver</Text>
            <Text style={styles.stepSubtitle}>Collaborate and{'\n'}deliver quality work</Text>
          </View>

          <View style={styles.stepItem}>
            <View style={[styles.stepIconBg, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
              <Feather name="credit-card" size={20} color="#3B82F6" />
            </View>
            <Text style={styles.stepTitle}>4. Get Paid</Text>
            <Text style={styles.stepSubtitle}>Receive payments{'\n'}securely</Text>
          </View>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  screen: { flex: 1, paddingHorizontal: 20 },
  
  // Headers
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  headerLeft: { flex: 1, paddingRight: 10 },
  logoText: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  logoHighlight: { color: '#FF6B00' },
  tagline: { fontSize: 9, color: '#94A3B8', marginTop: 2, fontWeight: '700', letterSpacing: 0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiCoachButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20 },
  aiCoachText: { color: '#FF6B00', fontWeight: '600', fontSize: 12 },
  bellContainer: { position: 'relative', padding: 2 },
  notificationBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#EF4444', width: 14, height: 14, borderRadius: 7, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#050B14' },
  badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },
  profilePic: { width: 36, height: 36, borderRadius: 18 },
  onlineIndicator: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, backgroundColor: '#10B981', borderRadius: 6, borderWidth: 2, borderColor: '#050B14' },
  
  // Title & Button
  pageTitleSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  titleTextWrapper: { flex: 1, flexShrink: 1, paddingRight: 10 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  pageSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  postBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1E293B' },
  postBtnText: { color: '#FF6B00', fontSize: 12, fontWeight: '600' },
  
  // Search
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, paddingHorizontal: 15, height: 50, marginBottom: 15 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#F8FAFC' },
  filterIconBtn: { padding: 5 },

  // Filters
  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  filterText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },

  // Banner
  promoBanner: { borderRadius: 16, padding: 20, paddingRight: 10, flexDirection: 'row', marginBottom: 25, minHeight: 110, alignItems: 'center', borderWidth: 1, borderColor: '#1E293B' },
  promoTextContainer: { flex: 1.5, justifyContent: 'center' },
  promoTitle: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', lineHeight: 22, marginBottom: 4 },
  promoSubtitle: { fontSize: 11, color: '#FF6B00', fontWeight: '600' },
  promoImageContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  promoImage: { width: 100, height: 90 },

  // Section Header
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 10 },
  sortText: { fontSize: 12, color: '#FF6B00', fontWeight: '600' },

  // Project Cards
  card: { backgroundColor: '#0E1629', borderRadius: 16, borderWidth: 1, borderColor: '#1E293B', padding: 16, marginBottom: 15 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logoWrapper: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#050B14', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1E293B', marginRight: 12 },
  companyLogo: { width: 28, height: 28 },
  cardMiddle: { flex: 1, paddingRight: 10 },
  featuredBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.15)', alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8, marginBottom: 6 },
  featuredText: { color: '#10B981', fontSize: 9, fontWeight: '600' },
  projectTitle: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  projectSkills: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  cardRight: { alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 2 },
  timeAgo: { fontSize: 10, color: '#64748B', marginTop: 15 },

  // Fixed Bottom Layout
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 15 },
  tagsContainer: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingRight: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginRight: 6, marginBottom: 6 }, 
  tagText: { fontSize: 10, fontWeight: '600' },
  priceContainer: { alignItems: 'flex-end', paddingBottom: 6 },
  totalPrice: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  estTime: { fontSize: 10, color: '#94A3B8', fontWeight: '500' },

  // View All
  viewAllBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, backgroundColor: 'transparent', borderRadius: 12, borderWidth: 1, borderColor: '#1E293B', marginBottom: 25 },
  viewAllText: { color: '#FF6B00', fontSize: 14, fontWeight: '600' },

  // How it works
  howItWorksContainer: { flexDirection: 'row', justifyContent: 'space-between', position: 'relative', marginTop: 10 },
  dashedLine: { position: 'absolute', top: 24, left: '10%', right: '10%', height: 1, borderWidth: 1, borderColor: '#1E293B', borderStyle: 'dashed', zIndex: -1 },
  stepItem: { alignItems: 'center', width: '24%' },
  stepIconBg: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 10, borderWidth: 4, borderColor: '#050B14' },
  stepTitle: { fontSize: 10, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 2 },
  stepSubtitle: { fontSize: 9, color: '#94A3B8', textAlign: 'center', lineHeight: 12 }
});

export default FreelanceScreen;