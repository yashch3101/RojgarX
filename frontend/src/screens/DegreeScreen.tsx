import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';

const DegreeScreen = () => {
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState('All');

  const filters = ['All', 'B.Tech', 'MBA', 'BCA', 'BBA', 'MCA', 'M.Tech', 'Diploma', 'More'];

  const degreesData = [
    {
      id: '1',
      logo: 'https://ui-avatars.com/api/?name=SU&background=0D3B66&color=fff&rounded=true&bold=true',
      title: 'Online B.Tech',
      university: 'Sharda University',
      duration: '4 Years',
      type: 'UG Degree',
      desc: 'Specializations in CSE, ECE, ME, Civil, AI & DS and more.',
      tags: ['Live Classes', 'Industry Projects', 'Placement Support'],
      price: '₹25,000',
      pricePer: '/ Sem',
      totalFees: 'Total Fees: ₹2,00,000'
    },
    {
      id: '2',
      logo: 'https://ui-avatars.com/api/?name=AM&background=F4A261&color=fff&rounded=true&bold=true',
      title: 'Online BBA',
      university: 'Amity University Online',
      duration: '3 Years',
      type: 'UG Degree',
      desc: 'Build strong business fundamentals and leadership skills.',
      tags: ['Live Classes', 'Case Studies', 'Career Support'],
      price: '₹18,000',
      pricePer: '/ Sem',
      totalFees: 'Total Fees: ₹1,08,000'
    },
    {
      id: '3',
      logo: 'https://ui-avatars.com/api/?name=MU&background=E76F51&color=fff&rounded=true&bold=true',
      title: 'Online MBA',
      university: 'Manipal University Jaipur',
      duration: '2 Years',
      type: 'PG Degree',
      desc: 'Dual specialization with industry-oriented curriculum.',
      tags: ['Live Classes', 'Industry Mentorship', 'Placement Support'],
      price: '₹30,000',
      pricePer: '/ Sem',
      totalFees: 'Total Fees: ₹1,20,000'
    },
    {
      id: '4',
      logo: 'https://ui-avatars.com/api/?name=IG&background=2A9D8F&color=fff&rounded=true&bold=true',
      title: 'Online BCA',
      university: 'IGNOU',
      duration: '3 Years',
      type: 'UG Degree',
      desc: 'Affordable and flexible learning for a successful IT career.',
      tags: ['Self Paced', 'Study Material', 'Exam Support'],
      price: '₹7,200',
      pricePer: '/ Year',
      totalFees: 'Total Fees: ₹21,600'
    }
  ];

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}> 
      <ScrollView 
        style={styles.screen} 
        contentContainerStyle={{ paddingTop: 15 }}
        showsVerticalScrollIndicator={false}
      >
        
        {/* 1. Global Header (Dark Theme) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logoText}>Rojgar<Text style={styles.logoHighlight}>X</Text></Text>
            <Text style={styles.tagline} numberOfLines={1}>Learn Today, Lead Tomorrow.</Text> 
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.aiCoachButton}>
              <MaterialCommunityIcons name="robot-outline" size={18} color="#FF6B00" style={{ marginRight: 4 }} />
              <Text style={styles.aiCoachText}>AI Coach</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bellContainer}>
              <Ionicons name="notifications-outline" size={24} color="#94A3B8" />
              <View style={styles.notificationBadge}><Text style={styles.badgeText}>3</Text></View>
            </TouchableOpacity>
            <TouchableOpacity>
              <View>
                <Image source={{ uri: 'https://randomuser.me/api/portraits/men/32.jpg' }} style={styles.profilePic} />
                <View style={styles.onlineIndicator} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Page Title & Action Buttons */}
        <View style={styles.titleAndActionsRow}>
          <View style={styles.titleTextWrapper}>
            <Text style={styles.pageTitle}>Degree & Education</Text>
            <Text style={styles.pageSubtitle} numberOfLines={1}>Explore online degrees from top universities</Text>
          </View>
          
          <View style={styles.topActionsContainer}>
            <TouchableOpacity style={styles.actionBtn}>
              <Ionicons name="school-outline" size={14} color="#94A3B8" style={{ marginRight: 4 }} />
              <Text style={styles.actionBtnText}>My Enrollments</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn}>
              <Ionicons name="scale-outline" size={14} color="#94A3B8" style={{ marginRight: 4 }} />
              <Text style={styles.actionBtnText}>Compare</Text>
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
            />
          </View>
          <TouchableOpacity style={styles.filterBtn}>
            <Ionicons name="funnel-outline" size={18} color="#94A3B8" style={{ marginRight: 4 }} />
            <Text style={styles.filterBtnText}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Scrollable Filter Chips */}
        <View style={{ marginBottom: 25 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filters.map((filter, index) => (
              <TouchableOpacity 
                key={filter} 
                style={[
                  styles.filterChip, 
                  activeFilter === filter && styles.activeFilterChip,
                  { marginRight: index === filters.length - 1 ? 0 : 8 }
                ]}
                onPress={() => setActiveFilter(filter)}
              >
                <Text style={[styles.filterText, activeFilter === filter && styles.activeFilterText]}>
                  {filter}
                </Text>
                {filter === 'More' && (
                  <Feather name="chevron-down" size={14} color="#94A3B8" style={{ marginLeft: 4 }} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 5. Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeading}>Popular Degrees</Text>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.viewAllText}>View all</Text>
            <Feather name="arrow-right" size={14} color="#FF6B00" style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        </View>

        {/* 6. Degree Cards (Dark Theme) */}
        {degreesData.map((item) => (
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
                    <Text style={styles.degreeTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.uniName} numberOfLines={1}>{item.university}</Text>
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
                    <Ionicons name="calendar-outline" size={12} color="#94A3B8" style={{ marginRight: 4 }} />
                    <Text style={styles.metaText}>{item.duration}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="school-outline" size={12} color="#94A3B8" style={{ marginRight: 4 }} />
                    <Text style={styles.metaText}>{item.type}</Text>
                  </View>
                </View>

                <Text style={styles.descText} numberOfLines={2}>{item.desc}</Text>

                <View style={styles.bottomRow}>
                  <View style={styles.tagsContainer}>
                    {item.tags.map((tag, idx) => (
                      <View key={idx} style={styles.tagBadge}>
                        <Text style={styles.tagBadgeText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                  
                  <View style={styles.actionContainer}>
                    <TouchableOpacity style={styles.detailsBtn}>
                      <Text style={styles.detailsBtnText}>View Details</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.compareBtn}>
                      <View style={styles.checkbox} />
                      <Text style={styles.compareText}>Compare</Text>
                    </TouchableOpacity>
                  </View>
                </View>

              </View>
            </View>
          </View>
        ))}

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
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  screen: { flex: 1, paddingHorizontal: 20 },
  
  // Header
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
  
  // Title & Actions Flex Layout
  titleAndActionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  titleTextWrapper: { flexShrink: 1, minWidth: '50%', marginBottom: 10 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  pageSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  topActionsContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1E293B', marginRight: 8 },
  actionBtnText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },

  // Search & Filters Row
  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 12, paddingHorizontal: 12, height: 46, marginRight: 10 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 13, color: '#F8FAFC' },
  filterBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 12, paddingHorizontal: 12, height: 46, justifyContent: 'center' },
  filterBtnText: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },

  // Chips
  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  filterText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },

  // Section Header
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionHeading: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  viewAllText: { fontSize: 13, color: '#FF6B00', fontWeight: '600' },

  // Degree Cards Layout
  card: { backgroundColor: '#0E1629', borderRadius: 16, borderWidth: 1, borderColor: '#1E293B', padding: 15, marginBottom: 15 },
  cardLayout: { flexDirection: 'row' },
  leftCol: { width: 70, alignItems: 'center', marginRight: 15 },
  uniLogo: { width: 50, height: 50, borderRadius: 8, marginBottom: 15 },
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
  
  actionContainer: { alignItems: 'flex-end', minWidth: 90 },
  detailsBtn: { backgroundColor: '#FF6B00', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, width: '100%', alignItems: 'center', marginBottom: 8 },
  detailsBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  compareBtn: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 14, height: 14, borderWidth: 1, borderColor: '#64748B', borderRadius: 3, marginRight: 6 },
  compareText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  // Trust Badges Grid
  trustGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  trustItem: { width: '48%', flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', padding: 12, borderRadius: 12, marginBottom: 12 },
  trustIconBg: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  trustTitle: { fontSize: 12, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  trustDesc: { fontSize: 9, color: '#94A3B8', lineHeight: 12 }
});

export default DegreeScreen;