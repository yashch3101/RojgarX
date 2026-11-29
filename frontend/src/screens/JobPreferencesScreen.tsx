import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

const JobPreferencesScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  
  // Smart pre-filled data
  const [role, setRole] = useState('MERN Stack Development');
  const [experience, setExperience] = useState('Select Experience');
  const [location, setLocation] = useState('Select Location');
  const [jobType, setJobType] = useState('Remote, On-site, Hybrid');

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

  const handleFinish = () => {
    navigation.replace('WelcomeFinal');
  };

  // Reusable Dropdown Component
  const DropdownField = ({ label, value }: { label: string, value: string }) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.dropdownBtn} activeOpacity={0.7}>
        <Text style={[styles.dropdownText, value.includes('Select') ? styles.placeholderText : styles.selectedText]}>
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
            <DropdownField label="Preferred Job Role" value={role} />
            <DropdownField label="Experience Level" value={experience} />
            <DropdownField label="Preferred Location" value={location} />
            <DropdownField label="Job Type" value={jobType} />
          </View>
        </View>

        {/* Bottom Actions */}
        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={styles.saveBtn} 
            activeOpacity={0.8}
            onPress={handleFinish}
          >
            <Text style={styles.saveBtnText}>Save & Continue</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.skipBtn} 
            activeOpacity={0.6}
            onPress={handleFinish}
          >
            <Text style={styles.skipBtnText}>Skip for now</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>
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
});

export default JobPreferencesScreen;