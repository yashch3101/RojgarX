import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Animated,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getJobDetails, JobItem, saveJob, unsaveJob } from '../services/api';

const DEFAULT_LOGO = 'https://img.icons8.com/color/96/briefcase.png';

const JobDetailScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const initialJob: JobItem | undefined = route?.params?.job;
  const jobId: string | undefined = route?.params?.jobId || initialJob?.id;

  const [job, setJob] = useState<JobItem | null>(initialJob || null);
  const [loading, setLoading] = useState<boolean>(!initialJob);
  const [saving, setSaving] = useState<boolean>(false);


  const [popup, setPopup] = useState<{
    visible: boolean;
    type: 'error' | 'info';
    title: string;
    message: string;
  }>({ visible: false, type: 'error', title: '', message: '' });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = (type: 'error' | 'info', title: string, message: string) => {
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

  useEffect(() => {
    if (!jobId) return;
    let active = true;

    const loadDetail = async () => {
      if (!initialJob) setLoading(true);
      try {
        const fresh = await getJobDetails(jobId);
        if (active) {
          setJob((prev) => ({
            ...fresh,
            match_percentage: prev?.match_percentage ?? fresh.match_percentage,
            matched_skills: prev?.matched_skills ?? fresh.matched_skills,
            missing_skills: prev?.missing_skills ?? fresh.missing_skills,
            is_saved: prev?.is_saved ?? fresh.is_saved,
          }));
        }
      } catch (error) {
        console.error('Failed to fetch job detail:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetail();
    return () => {
      active = false;
    };
  }, [jobId]);

  const handleBookmarkToggle = async () => {
    if (!job || saving) return;
    const nextSaved = !job.is_saved;
    setSaving(true);
    setJob({ ...job, is_saved: nextSaved });

    try {
      if (nextSaved) {
        await saveJob(job.id);
      } else {
        await unsaveJob(job.id);
      }
    } catch (error) {
      console.error('Bookmark error:', error);
      setJob({ ...job, is_saved: !nextSaved });
      showPopup('error', 'Save Failed', 'Could not update saved job status. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyNow = async () => {
    if (!job?.application_url) {
      showPopup('info', 'Link Unavailable', 'Application link is not available for this job.');
      return;
    }
    try {
      await Linking.openURL(job.application_url);
    } catch (error) {
      console.error('Open URL error:', error);
      showPopup('error', 'Unable to Open Link', 'Could not open the application link in your browser.');
    }
  };

  if (loading || !job) {
    return (
      <View style={[styles.centerBox, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  const salaryText =
    job.salary_min || job.salary_max
      ? `${job.salary_currency === 'USD' ? '$' : '₹'}${job.salary_min ?? ''} - ${
          job.salary_currency === 'USD' ? '$' : '₹'
        }${job.salary_max ?? ''}`
      : 'Competitive';

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>
          Job Details
        </Text>
        <TouchableOpacity onPress={handleBookmarkToggle} style={styles.iconBtn} disabled={saving}>
          <Ionicons
            name={job.is_saved ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={job.is_saved ? '#FF6B00' : '#94A3B8'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Company & Title Card */}
        <View style={styles.heroCard}>
          <View style={styles.logoBox}>
            <Image
              source={{ uri: job.company_logo_url || DEFAULT_LOGO }}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.title}>{job.title}</Text>
          <Text style={styles.company}>
            {job.company_name}
            {job.location ? ` • ${job.location}` : ''}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Text style={styles.metaText}>{job.work_mode.toUpperCase()}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaText}>{job.employment_type.replace('_', ' ').toUpperCase()}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.salaryText}>{salaryText}</Text>
            </View>
          </View>

          {typeof job.match_percentage === 'number' && job.match_percentage > 0 && (
            <View style={styles.matchBanner}>
              <MaterialCommunityIcons name="magic-staff" size={16} color="#10B981" />
              <Text style={styles.matchBannerText}>
                {Math.round(job.match_percentage)}% Profile Skill Match
              </Text>
            </View>
          )}
        </View>

        {/* Required Skills */}
        {job.required_skills?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Required Skills</Text>
            <View style={styles.wrapRow}>
              {job.required_skills.map((skill, idx) => {
                const isMatched = (job.matched_skills || []).some(
                  (m) => m.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <View
                    key={`${skill}-${idx}`}
                    style={[styles.skillChip, isMatched && styles.matchedSkillChip]}
                  >
                    <Text style={[styles.skillText, isMatched && styles.matchedSkillText]}>
                      {skill} {isMatched ? '✓' : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Full Job Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Description</Text>
          <Text style={styles.description}>{job.description}</Text>
        </View>
      </ScrollView>

      {/* Bottom Apply CTA */}
      <View style={[styles.footerBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.applyButton} onPress={handleApplyNow} activeOpacity={0.85}>
          <Text style={styles.applyButtonText}>Apply Now</Text>
          <Ionicons name="open-outline" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* ANIMATED POPUP MODAL */}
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
                  popup.type === 'info'
                    ? 'rgba(255, 107, 0, 0.35)'
                    : 'rgba(239, 68, 68, 0.35)',
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <View
              style={[
                styles.alertIconBadge,
                {
                  backgroundColor:
                    popup.type === 'info'
                      ? 'rgba(255, 107, 0, 0.14)'
                      : 'rgba(239, 68, 68, 0.14)',
                },
              ]}
            >
              <Ionicons
                name={popup.type === 'info' ? 'information-circle' : 'alert-circle'}
                size={34}
                color={popup.type === 'info' ? '#FF6B00' : '#EF4444'}
              />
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
  wrapper: { flex: 1, backgroundColor: '#050B14' },
  centerBox: { flex: 1, backgroundColor: '#050B14', justifyContent: 'center', alignItems: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  iconBtn: { padding: 6 },
  topTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  content: { padding: 20, paddingBottom: 110 },
  heroCard: { backgroundColor: '#0E1629', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1E293B', alignItems: 'center' },
  logoBox: { width: 58, height: 58, borderRadius: 16, backgroundColor: '#050B14', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1E293B', marginBottom: 12 },
  logo: { width: 34, height: 34 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  company: { color: '#94A3B8', fontSize: 13, marginTop: 4, textAlign: 'center' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
  metaChip: { backgroundColor: '#1E293B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  metaText: { color: '#CBD5E1', fontSize: 11, fontWeight: '600' },
  salaryText: { color: '#FF6B00', fontSize: 12, fontWeight: '700' },
  matchBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(16, 185, 129, 0.12)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, marginTop: 14 },
  matchBannerText: { color: '#10B981', fontSize: 12, fontWeight: '700' },
  section: { marginTop: 22 },
  sectionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12 },
  matchedSkillChip: { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: '#10B981' },
  skillText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  matchedSkillText: { color: '#10B981' },
  description: { color: '#CBD5E1', fontSize: 14, lineHeight: 22, backgroundColor: '#0E1629', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#1E293B' },
  footerBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#050B14', borderTopWidth: 1, borderTopColor: '#1E293B', paddingHorizontal: 20, paddingTop: 12 },
  applyButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FF6B00', borderRadius: 16, paddingVertical: 15, gap: 8 },
  applyButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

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
    width: 64,
    height: 64,
    borderRadius: 32,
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

export default JobDetailScreen;