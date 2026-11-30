import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { enrollInDegree } from '../services/api';

export interface DegreeProgram {
  id: string;
  logo: string;
  title: string;
  category: 'B.Tech' | 'MBA' | 'BCA' | 'BBA' | 'MCA' | 'M.Tech' | 'Diploma';
  university: string;
  duration: string;
  type: string;
  eligibility: string;
  desc: string;
  overview: string;
  specializations: string[];
  highlights: string[];
  tags: string[];
  price: string;
  pricePer: string;
  totalFees: string;
  emiOption: string;
}

const DegreeDetailScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const degree: DegreeProgram | undefined = route?.params?.degree;
  const [enrolled, setEnrolled] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!degree) {
    return (
      <View style={[styles.mainWrapper, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.emptyText}>Degree details not found.</Text>
        <TouchableOpacity style={styles.backPill} onPress={() => navigation.goBack()}>
          <Text style={styles.backPillText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleEnroll = async () => {
    if (enrolled || submitting) return;
    try {
      setSubmitting(true);
      await enrollInDegree(degree.id);
      setEnrolled(true);
      Alert.alert(
        'Application Sent!',
        `Your enrollment interest for ${degree.title} at ${degree.university} has been sent to the HR / Admissions team.`
      );
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.response?.data?.detail || 'Could not submit enrollment right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>Degree Details</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <Image source={{ uri: degree.logo }} style={styles.logo} resizeMode="contain" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={styles.ugcBadge}>
                <Text style={styles.ugcText}>UGC Entitled</Text>
              </View>
              <Text style={styles.title}>{degree.title}</Text>
              <Text style={styles.uni}>{degree.university}</Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Per Installment</Text>
              <Text style={styles.statValue}>
                {degree.price} <Text style={styles.statSub}>{degree.pricePer}</Text>
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Fees</Text>
              <Text style={styles.statValue}>{degree.totalFees.replace('Total Fees: ', '')}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>{degree.duration}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Program Level</Text>
              <Text style={styles.statValue}>{degree.type}</Text>
            </View>
          </View>

          <Text style={styles.emiHint}>{degree.emiOption}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Program Overview</Text>
          <Text style={styles.bodyText}>{degree.overview}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Eligibility Criteria</Text>
          <Text style={styles.bodyText}>{degree.eligibility}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Specializations & Electives</Text>
          <View style={styles.chipWrap}>
            {(degree.specializations || []).map((spec) => (
              <View key={spec} style={styles.specChip}>
                <Text style={styles.specChipText}>{spec}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Key Highlights</Text>
          {(degree.highlights || []).map((point) => (
            <View key={point} style={styles.bulletRow}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" style={{ marginRight: 8, marginTop: 1 }} />
              <Text style={[styles.bodyText, { flex: 1 }]}>{point}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <TouchableOpacity
          style={[styles.enrollBtn, enrolled && styles.enrolledBtn]}
          onPress={handleEnroll}
          activeOpacity={0.85}
        >
          <Text style={styles.enrollBtnText}>
            {enrolled ? 'Enrolled / Interest Sent ✓' : 'Apply / Enroll Now'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: { flex: 1, backgroundColor: '#050B14' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  screen: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },
  heroCard: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 16,
    marginBottom: 14,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  logo: { width: 56, height: 56, borderRadius: 28 },
  ugcBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  ugcText: { color: '#10B981', fontSize: 10, fontWeight: '700' },
  title: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  uni: { color: '#94A3B8', fontSize: 13, marginTop: 2 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  statBox: {
    width: '48%',
    backgroundColor: '#050B14',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
  },
  statLabel: { color: '#94A3B8', fontSize: 11, marginBottom: 4 },
  statValue: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  statSub: { color: '#94A3B8', fontSize: 11, fontWeight: '500' },
  emiHint: { color: '#FF6B00', fontSize: 12, fontWeight: '600', marginTop: 12 },
  sectionCard: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginBottom: 8 },
  bodyText: { color: '#CBD5E1', fontSize: 13, lineHeight: 20 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  specChipText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0E1629',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  enrollBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  enrolledBtn: { backgroundColor: '#10B981' },
  enrollBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  emptyText: { color: '#94A3B8', fontSize: 14, marginBottom: 12 },
  backPill: { backgroundColor: '#FF6B00', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  backPillText: { color: '#FFFFFF', fontWeight: '700' },
});

export default DegreeDetailScreen;