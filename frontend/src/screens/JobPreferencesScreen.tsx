import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const JobPreferencesScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  
  // Smart pre-filled data
  const [role, setRole] = useState('MERN Stack Development');
  const [experience, setExperience] = useState('Select Experience');
  const [location, setLocation] = useState('Select Location');
  const [jobType, setJobType] = useState('Remote, On-site, Hybrid');
  type PickerFieldKey = 'role' | 'experience' | 'location' | 'jobType';

  const OPTIONS: Record<PickerFieldKey, string[]> = {
    role: [
      'MERN Stack Development',
      'Frontend Developer',
      'Backend Developer',
      'Full Stack Developer',
      'React Native / Mobile Developer',
      'AI / ML Engineer',
      'Data Analyst',
      'UI/UX Designer',
      'DevOps Engineer',
    ],
    experience: [
      'Fresher / Student (0-1 yr)',
      'Junior (1-2 yrs)',
      'Mid-Level (2-5 yrs)',
      'Senior (5+ yrs)',
    ],
    location: [
      'Anywhere in India',
      'Bengaluru',
      'Delhi NCR / Noida / Gurugram',
      'Hyderabad',
      'Pune',
      'Mumbai',
      'Chennai',
      'Remote Only',
    ],
    jobType: [
      'Remote, On-site, Hybrid',
      'Remote',
      'On-site',
      'Hybrid',
      'Internship',
      'Freelance / Contract',
    ],
  };

  const FIELD_TITLES: Record<PickerFieldKey, string> = {
    role: 'Preferred Job Role',
    experience: 'Experience Level',
    location: 'Preferred Location',
    jobType: 'Job Type',
  };

  const [activePicker, setActivePicker] = useState<PickerFieldKey | null>(null);
  const [saving, setSaving] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 25,
        friction: 8,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleSelectOption = (option: string) => {
    if (activePicker === 'role') setRole(option);
    if (activePicker === 'experience') setExperience(option);
    if (activePicker === 'location') setLocation(option);
    if (activePicker === 'jobType') setJobType(option);
    setActivePicker(null);
  };

  const handleSaveAndContinue = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await AsyncStorage.setItem(
        'job_preferences',
        JSON.stringify({
          role,
          experience: experience.includes('Select') ? '' : experience,
          location: location.includes('Select') ? '' : location,
          jobType,
        })
      );
    } catch (error) {
      console.warn('Could not save job preferences:', error);
    } finally {
      setSaving(false);
      navigation.replace('WelcomeFinal');
    }
  };

  const handleSkip = () => {
    navigation.replace('WelcomeFinal');
  };

  // Reusable Dropdown Component
  const DropdownField = ({
    label,
    value,
    fieldKey,
  }: {
    label: string;
    value: string;
    fieldKey: PickerFieldKey;
  }) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.dropdownBtn}
        activeOpacity={0.7}
        onPress={() => setActivePicker(fieldKey)}
      >
        <Text
          style={[
            styles.dropdownText,
            value.includes('Select') ? styles.placeholderText : styles.selectedText,
          ]}
        >
          {value}
        </Text>
        <Feather name="chevron-down" size={20} color="#94A3B8" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.mainContainer, { paddingTop: insets.top }]}>
      <Animated.View 
        style={[
          styles.contentWrapper, 
          { 
            opacity: fadeAnim, 
            transform: [{ translateY: slideAnim }],
            paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 30 
          }
        ]}
      >
        
        <View style={styles.centerContent}>
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.mainTitle}>Your Job Preferences</Text>
            <Text style={styles.subtitle}>We'll show you the best{'\n'}opportunities</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formContainer}>
            <DropdownField label="Preferred Job Role" value={role} fieldKey="role" />
            <DropdownField label="Experience Level" value={experience} fieldKey="experience" />
            <DropdownField label="Preferred Location" value={location} fieldKey="location" />
            <DropdownField label="Job Type" value={jobType} fieldKey="jobType" />
          </View>
        </View>

        {/* Bottom Actions */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.saveBtn}
            activeOpacity={0.8}
            onPress={handleSaveAndContinue}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save & Continue</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipBtn}
            activeOpacity={0.6}
            onPress={handleSkip}
            disabled={saving}
          >
            <Text style={styles.skipBtnText}>Skip for now</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>

      {/* OPTION PICKER MODAL */}
      <Modal
        transparent
        visible={Boolean(activePicker)}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {activePicker ? FIELD_TITLES[activePicker] : ''}
              </Text>
              <TouchableOpacity onPress={() => setActivePicker(null)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {activePicker &&
                OPTIONS[activePicker].map((option) => {
                  const currentValue =
                    activePicker === 'role'
                      ? role
                      : activePicker === 'experience'
                        ? experience
                        : activePicker === 'location'
                          ? location
                          : jobType;
                  const isSelected = currentValue === option;

                  return (
                    <TouchableOpacity
                      key={option}
                      style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                      activeOpacity={0.75}
                      onPress={() => handleSelectOption(option)}
                    >
                      <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                        {option}
                      </Text>
                      {isSelected && <Ionicons name="checkmark-circle" size={20} color="#FF6B00" />}
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    marginTop: 20,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
  },
  
  // Header
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },

  // Form Fields
  formContainer: {
    gap: 20,
  },
  inputGroup: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  dropdownBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 55,
  },
  dropdownText: {
    fontSize: 15,
    fontWeight: '500',
  },
  placeholderText: {
    color: '#64748B',
  },
  selectedText: {
    color: '#F8FAFC',
    fontWeight: '600',
  },

  // Actions
  actionContainer: {
    marginTop: 20,
    gap: 15,
  },
  saveBtn: {
    backgroundColor: '#FF6B00',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  skipBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipBtnText: {
    color: '#FF6B00',
    fontSize: 15,
    fontWeight: '600',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.78)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#0E1629',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 22,
    paddingTop: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  optionRowSelected: {
    borderColor: '#FF6B00',
    backgroundColor: 'rgba(255, 107, 0, 0.1)',
  },
  optionText: {
    fontSize: 15,
    color: '#CBD5E1',
    fontWeight: '500',
  },
  optionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default JobPreferencesScreen;