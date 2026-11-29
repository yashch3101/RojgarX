import React from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { JobFilterChip } from '../services/api';

interface SearchAndFilterProps {
  searchQuery?: string;
  onSearchChange?: (text: string) => void;
  activeFilter?: JobFilterChip;
  onFilterChange?: (filter: JobFilterChip) => void;
}

const filterCategories: { id: number; name: JobFilterChip; icon: string | null }[] = [
  { id: 1, name: 'All', icon: null },
  { id: 2, name: 'For You', icon: 'sparkles-outline' },
  { id: 3, name: 'Remote', icon: 'wifi-outline' },
  { id: 4, name: 'On-site', icon: 'business-outline' },
];

const SearchAndFilter: React.FC<SearchAndFilterProps> = ({
  searchQuery = '',
  onSearchChange = () => {},
  activeFilter = 'All',
  onFilterChange = () => {},
}) => {
  const safeQuery = searchQuery ?? '';

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by job title, skills..."
          placeholderTextColor="#64748B"
          value={safeQuery}
          onChangeText={onSearchChange}
          returnKeyType="search"
        />
        {safeQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange('')} style={styles.filterIconBtn}>
            <Ionicons name="close-circle" size={18} color="#64748B" />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.filterIconBtn}>
          <Ionicons name="options-outline" size={20} color="#94A3B8" />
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 25 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, paddingHorizontal: 15, height: 52, marginBottom: 20 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#F8FAFC' },
  filterIconBtn: { padding: 5 },
  filterScrollContainer: { gap: 12, paddingRight: 20 },
  filterChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1629', borderWidth: 1, borderColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  activeFilterChip: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  chipIcon: { marginRight: 6 },
  filterText: { fontSize: 13, color: '#94A3B8', fontWeight: '500' },
  activeFilterText: { color: '#FFFFFF', fontWeight: '600' },
});

export default SearchAndFilter;