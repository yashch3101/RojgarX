import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AdvancedJobFilters, EmploymentType, JobFilterChip } from '../services/api';

interface SearchAndFilterProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  activeFilter: JobFilterChip;
  onFilterChange: (filter: JobFilterChip) => void;
  advancedFilters: AdvancedJobFilters;
  onApplyAdvancedFilters: (filters: AdvancedJobFilters) => void;
}

const filterCategories: { id: number; name: JobFilterChip; icon: string | null }[] = [
  { id: 1, name: 'All', icon: null },
  { id: 2, name: 'For You', icon: 'sparkles-outline' },
  { id: 3, name: 'Remote', icon: 'wifi-outline' },
  { id: 4, name: 'On-site', icon: 'business-outline' },
];

const EMPLOYMENT_OPTIONS: { label: string; value?: EmploymentType }[] = [
  { label: 'Any', value: undefined },
  { label: 'Full Time', value: 'full_time' },
  { label: 'Internship', value: 'internship' },
  { label: 'Part Time', value: 'part_time' },
  { label: 'Contract', value: 'contract' },
];

const SALARY_OPTIONS: { label: string; value?: number }[] = [
  { label: 'Any', value: undefined },
  { label: '₹3+ LPA', value: 300000 },
  { label: '₹6+ LPA', value: 600000 },
  { label: '₹10+ LPA', value: 1000000 },
  { label: '₹15+ LPA', value: 1500000 },
];

const EXPERIENCE_OPTIONS: { label: string; value?: number }[] = [
  { label: 'Any', value: undefined },
  { label: 'Fresher (0-1 yr)', value: 1 },
  { label: 'Mid (1-3 yrs)', value: 3 },
  { label: 'Senior (3+ yrs)', value: 10 },
];

const SearchAndFilter: React.FC<SearchAndFilterProps> = ({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  advancedFilters = {},
  onApplyAdvancedFilters,
}) => {
  const safeFilters = advancedFilters || {};
  const [modalVisible, setModalVisible] = useState(false);
  const [draftFilters, setDraftFilters] = useState<AdvancedJobFilters>(safeFilters);

  const activeCount = [
    safeFilters.employment_type,
    safeFilters.min_salary,
    safeFilters.max_experience,
  ].filter((v) => v !== undefined).length;

  const openModal = () => {
    setDraftFilters(advancedFilters || {});
    setModalVisible(true);
  };

  const handleReset = () => {
    const empty: AdvancedJobFilters = {};
    setDraftFilters(empty);
    onApplyAdvancedFilters(empty);
    setModalVisible(false);
  };

  const handleApply = () => {
    onApplyAdvancedFilters(draftFilters);
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by job title, skills..."
          placeholderTextColor="#64748B"
          value={searchQuery}
          onChangeText={onSearchChange}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange('')} style={styles.filterIconBtn}>
            <Ionicons name="close-circle" size={18} color="#64748B" />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.filterIconBtn} onPress={openModal}>
          <Ionicons
            name="options-outline"
            size={20}
            color={activeCount > 0 ? '#FF6B00' : '#94A3B8'}
          />
          {activeCount > 0 && (
            <View style={styles.filterDot}>
              <Text style={styles.filterDotText}>{activeCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScrollContainer}>
        {filterCategories.map((item) => {
          const isActive = activeFilter === item.name;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.filterChip, isActive && styles.activeFilterChip]}
              onPress={() => onFilterChange(item.name)}
            >
              {item.icon && (
                <Ionicons
                  name={item.icon as any}
                  size={16}
                  color={isActive ? '#FFFFFF' : '#94A3B8'}
                  style={styles.chipIcon}
                />
              )}
              <Text style={[styles.filterText, isActive && styles.activeFilterText]}>{item.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Advanced Filter Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Jobs</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.groupLabel}>Job Type</Text>
            <View style={styles.optionWrap}>
              {EMPLOYMENT_OPTIONS.map((opt) => {
                const selected = draftFilters?.employment_type === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.optionChip, selected && styles.optionChipActive]}
                    onPress={() => setDraftFilters((prev) => ({ ...prev, employment_type: opt.value }))}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.groupLabel}>Minimum Package</Text>
            <View style={styles.optionWrap}>
              {SALARY_OPTIONS.map((opt) => {
                const selected = draftFilters?.min_salary === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.optionChip, selected && styles.optionChipActive]}
                    onPress={() => setDraftFilters((prev) => ({ ...prev, min_salary: opt.value }))}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.groupLabel}>Experience Level</Text>
            <View style={styles.optionWrap}>
              {EXPERIENCE_OPTIONS.map((opt) => {
                const selected = draftFilters?.max_experience === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.optionChip, selected && styles.optionChipActive]}
                    onPress={() => setDraftFilters((prev) => ({ ...prev, max_experience: opt.value }))}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 25 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, paddingHorizontal: 15, height: 52, marginBottom: 20 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#F8FAFC' },
  filterIconBtn: { padding: 5, position: 'relative' },
  filterDot: { position: 'absolute', top: 0, right: 0, backgroundColor: '#FF6B00', width: 14, height: 14, borderRadius: 7, justifyContent: 'center', alignItems: 'center' },
  filterDotText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  filterScrollContainer: { gap: 12, paddingRight: 20 },
  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  chipIcon: { marginRight: 6 },
  filterText: { fontSize: 13, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#0E1629', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  groupLabel: { color: '#94A3B8', fontSize: 13, fontWeight: '600', marginTop: 12, marginBottom: 8 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { backgroundColor: '#050B14', borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  optionChipActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  optionText: { color: '#94A3B8', fontSize: 12, fontWeight: '500' },
  optionTextActive: { color: '#FFFFFF', fontWeight: '600' },
  modalFooter: { flexDirection: 'row', gap: 12, marginTop: 22, marginBottom: 8 },
  resetBtn: { flex: 1, borderWidth: 1, borderColor: '#1E293B', borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  resetBtnText: { color: '#94A3B8', fontSize: 14, fontWeight: '600' },
  applyBtn: { flex: 2, backgroundColor: '#FF6B00', borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  applyBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

export default SearchAndFilter;