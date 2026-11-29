import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import SearchAndFilter from '../components/SearchAndFilter';
import RecommendedJobs from '../components/RecommendedJobs';
import {
  getAllJobs,
  getRecommendedJobs,
  JobFilterChip,
  JobItem,
  saveJob,
  unsaveJob,
} from '../services/api';

const HomeScreen = () => {
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<JobFilterChip>('All');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchJobsFeed = useCallback(async (queryText: string, chip: JobFilterChip) => {
    setLoading(true);
    try {
      const categoryMap: Record<JobFilterChip, 'all' | 'remote' | 'onsite'> = {
        All: 'all',
        'For You': 'all',
        Remote: 'remote',
        'On-site': 'onsite',
      };

      if (chip === 'For You' || chip === 'All') {
        const res = await getRecommendedJobs({
          search: queryText,
          category: categoryMap[chip],
          page: 1,
          limit: 10,
        });
        setJobs(res.items || []);
      } else {
        const res = await getAllJobs({
          search: queryText,
          category: categoryMap[chip],
          page: 1,
          limit: 10,
        });
        setJobs(res.items || []);
      }
    } catch (error) {
      console.error('Failed to load jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobsFeed(searchQuery, activeFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, activeFilter, fetchJobsFeed]);

  const handleToggleSave = async (job: JobItem) => {
    const nextSaved = !job.is_saved;

    setJobs((prev) =>
      prev.map((item) => (item.id === job.id ? { ...item, is_saved: nextSaved } : item))
    );

    try {
      if (nextSaved) {
        await saveJob(job.id);
      } else {
        await unsaveJob(job.id);
      }
    } catch (error) {
      console.error('Save job toggle failed:', error);
      setJobs((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, is_saved: !nextSaved } : item))
      );
    }
  };

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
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
            <TouchableOpacity style={styles.aiCoachButton} activeOpacity={0.7}>
              <MaterialCommunityIcons name="robot-outline" size={16} color="#FF6B00" />
              <Text style={styles.aiCoachText}>AI Coach</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
              <Ionicons name="notifications-outline" size={22} color="#94A3B8" />
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>3</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.7}>
              <View>
                <Image
                  source={{ uri: 'https://randomuser.me/api/portraits/men/32.jpg' }}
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
        />

        <RecommendedJobs
          jobs={jobs}
          loading={loading}
          onToggleSave={handleToggleSave}
        />
      </ScrollView>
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