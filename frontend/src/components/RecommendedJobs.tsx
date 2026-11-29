import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { JobItem } from '../services/api';

interface RecommendedJobsProps {
  jobs?: JobItem[];
  loading?: boolean;
  onToggleSave?: (job: JobItem) => void;
  onPressJob?: (job: JobItem) => void;
  onViewAllRecommended?: () => void;
  onViewAllJobs?: () => void;
  onToggleSavedView?: () => void;
  isShowingAllRecommended?: boolean;
  isShowingAllJobs?: boolean;
  isShowingSavedJobs?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

const DEFAULT_LOGO = 'https://img.icons8.com/color/96/briefcase.png';

const formatSalary = (job: JobItem): string => {
  if (!job.salary_min && !job.salary_max) return 'Competitive';
  const currencySymbol = job.salary_currency === 'USD' ? '$' : '₹';

  if (job.employment_type === 'internship') {
    const minK = job.salary_min ? `${Math.round(job.salary_min / 1000)}k` : '';
    const maxK = job.salary_max ? `${Math.round(job.salary_max / 1000)}k` : '';
    return minK && maxK ? `${currencySymbol}${minK} - ${maxK}/mo` : `${currencySymbol}${minK || maxK}/mo`;
  }

  const maxVal = job.salary_max ?? job.salary_min ?? 0;
  if (maxVal >= 100000) {
    const minLpa = job.salary_min ? (job.salary_min / 100000).toFixed(job.salary_min % 100000 === 0 ? 0 : 1) : '';
    const maxLpa = job.salary_max ? (job.salary_max / 100000).toFixed(job.salary_max % 100000 === 0 ? 0 : 1) : '';
    return minLpa && maxLpa ? `${currencySymbol}${minLpa} - ${maxLpa} LPA` : `${currencySymbol}${maxLpa || minLpa} LPA`;
  }

  return `${currencySymbol}${job.salary_min ?? ''} - ${currencySymbol}${job.salary_max ?? ''}`;
};

const formatTimeAgo = (isoDate?: string): string => {
  if (!isoDate) return 'Just now';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMins = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
};

const formatEmploymentLabel = (type?: string): string => {
  if (!type) return 'Full Time';
  return type
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const RecommendedJobs: React.FC<RecommendedJobsProps> = ({
  jobs = [],
  loading = false,
  onToggleSave = () => {},
  onPressJob = () => {},
  onViewAllRecommended = () => {},
  onViewAllJobs = () => {},
  onToggleSavedView = () => {},
  isShowingAllRecommended = false,
  isShowingAllJobs = false,
  isShowingSavedJobs = false,
  hasMore = false,
  onLoadMore = () => {},
}) => {
  const safeJobs = Array.isArray(jobs) ? jobs : [];

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {isShowingSavedJobs
            ? 'Saved Jobs'
            : isShowingAllJobs
            ? 'All Jobs'
            : 'Recommended for You'}
        </Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.savedChip, isShowingSavedJobs && styles.savedChipActive]}
            onPress={onToggleSavedView}
            activeOpacity={0.75}
          >
            <Ionicons
              name={isShowingSavedJobs ? 'bookmark' : 'bookmark-outline'}
              size={14}
              color={isShowingSavedJobs ? '#FFFFFF' : '#FF6B00'}
            />
            <Text style={[styles.savedChipText, isShowingSavedJobs && styles.savedChipTextActive]}>
              Saved
            </Text>
          </TouchableOpacity>

          {!isShowingAllJobs && !isShowingSavedJobs && (
            <TouchableOpacity onPress={onViewAllRecommended}>
              <Text style={styles.viewAllText}>
                {isShowingAllRecommended ? 'Show less' : 'View all'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="small" color="#FF6B00" />
          <Text style={styles.emptyText}>Matching jobs with your profile...</Text>
        </View>
      ) : safeJobs.length === 0 ? (
        <View style={styles.loaderBox}>
          <Text style={styles.emptyText}>
            {isShowingSavedJobs
              ? 'No saved jobs yet. Tap bookmark on any job to save it.'
              : 'No matching jobs found right now.'}
          </Text>
        </View>
      ) : (
        <View style={styles.listContainer}>
          {safeJobs.map((job) => {
            const matchPct = job.match_percentage ?? 0;
            const isHighMatch = matchPct >= 60;
            const badgeText =
              matchPct >= 60
                ? `Highly Matched (${Math.round(matchPct)}%)`
                : matchPct > 0
                ? `${Math.round(matchPct)}% Matched`
                : 'Recommended';

            const tags = [
              formatEmploymentLabel(job.employment_type),
              ...(Array.isArray(job.required_skills) ? job.required_skills.slice(0, 2) : []),
            ];

            return (
              <TouchableOpacity
                key={job.id}
                style={styles.card}
                activeOpacity={0.82}
                onPress={() => onPressJob(job)}
              >
                <View style={styles.logoContainer}>
                  <Image
                    source={{ uri: job.company_logo_url || DEFAULT_LOGO }}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.detailsContainer}>
                  <View style={styles.rowBetween}>
                    <View
                      style={[
                        styles.badge,
                        !isHighMatch && styles.neutralBadge,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="magic-staff"
                        size={12}
                        color={isHighMatch ? '#10B981' : '#94A3B8'}
                      />
                      <Text
                        style={[
                          styles.badgeText,
                          { color: isHighMatch ? '#10B981' : '#94A3B8' },
                        ]}
                      >
                        {badgeText}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => onToggleSave(job)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons
                        name={job.is_saved ? 'bookmark' : 'bookmark-outline'}
                        size={20}
                        color={job.is_saved ? '#FF6B00' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={styles.jobTitle} numberOfLines={1}>
                      {job.title}
                    </Text>
                    <Text style={styles.salaryText}>{formatSalary(job)}</Text>
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={styles.companyText} numberOfLines={1}>
                      {job.company_name}
                      {job.location ? ` • ${job.location}` : ''}
                    </Text>
                    <Text style={styles.timeText}>{formatTimeAgo(job.posted_at)}</Text>
                  </View>

                  <View style={styles.tagsContainer}>
                    {tags.map((tag, index) => (
                      <View key={`${job.id}-tag-${index}`} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {!isShowingSavedJobs && hasMore && (
        <TouchableOpacity style={styles.loadMoreBtn} onPress={onLoadMore}>
          <Text style={styles.loadMoreText}>Load more</Text>
        </TouchableOpacity>
      )}

      {!isShowingSavedJobs && (
        <TouchableOpacity style={styles.viewAllBtn} onPress={onViewAllJobs}>
          <Text style={styles.viewAllBtnText}>
            {isShowingAllJobs ? 'Back to recommended' : 'View all jobs'}
          </Text>
          <Ionicons
            name={isShowingAllJobs ? 'arrow-back' : 'arrow-forward'}
            size={18}
            color="#FF6B00"
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 25, paddingBottom: 100 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  viewAllText: { fontSize: 14, color: '#FF6B00', fontWeight: '600' },
  loaderBox: { backgroundColor: '#0E1629', borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#1E293B', gap: 10 },
  emptyText: { color: '#94A3B8', fontSize: 13 },
  listContainer: { gap: 15 },
  card: { flexDirection: 'row', backgroundColor: '#0E1629', borderRadius: 20, padding: 15, borderWidth: 1, borderColor: '#1E293B' },
  logoContainer: { width: 48, height: 48, backgroundColor: '#050B14', borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1E293B', marginRight: 15 },
  logo: { width: 28, height: 28 },
  detailsContainer: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  neutralBadge: { backgroundColor: 'rgba(148, 163, 184, 0.12)' },
  badgeText: { fontSize: 10, fontWeight: '600' },
  jobTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  salaryText: { fontSize: 13, fontWeight: '600', color: '#FF6B00' },
  companyText: { flex: 1, fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  timeText: { fontSize: 11, color: '#64748B' },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tag: { backgroundColor: '#1E293B', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  tagText: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  loadMoreBtn: { alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, paddingVertical: 12, marginTop: 16 },
  loadMoreText: { color: '#94A3B8', fontSize: 14, fontWeight: '600' },
  viewAllBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, paddingVertical: 14, marginTop: 14, gap: 8 },
  viewAllBtnText: { color: '#FF6B00', fontSize: 15, fontWeight: '600' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  savedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  savedChipActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  savedChipText: { color: '#FF6B00', fontSize: 12, fontWeight: '600' },
  savedChipTextActive: { color: '#FFFFFF' },
});

export default RecommendedJobs;