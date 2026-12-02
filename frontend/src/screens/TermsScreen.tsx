import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

const TermsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  const sections = [
    {
      heading: '1. Acceptance of Terms',
      body: 'By accessing or using the RojgarX mobile application, you agree to comply with these Terms & Conditions. RojgarX connects students and job seekers with verified employers, freelance gigs, AI readiness assessments, and UGC-entitled online degree programs.',
    },
    {
      heading: '2. User Account & Authenticity',
      body: 'You must provide accurate academic, skill, and contact details. Uploading false resumes, impersonating another individual, or submitting fraudulent freelance bids may result in account suspension.',
    },
    {
      heading: '3. AI Readiness Interview & Scores',
      body: 'AI Interview scores are generated to help evaluate communication and technical readiness. Users may retake the AI Interview to improve their score; however, automated proctoring and anti-cheating guidelines apply.',
    },
    {
      heading: '4. Jobs, Freelance Gigs & Degrees',
      body: 'Hiring decisions, freelance contract approvals, and university admissions are managed by the respective partner HR teams and universities. RojgarX acts as a verified discovery and application platform.',
    },
    {
      heading: '5. Updates to Terms',
      body: 'RojgarX may update these terms periodically to reflect new features and compliance standards. Continued use of the app constitutes acceptance of the revised terms.',
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.updated}>Effective Date: December 2026</Text>
        {sections.map((sec) => (
          <View key={sec.heading} style={styles.card}>
            <Text style={styles.heading}>{sec.heading}</Text>
            <Text style={styles.body}>{sec.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050B14' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  content: { padding: 18, paddingBottom: 40 },
  updated: { color: '#FF6B00', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  card: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 15,
    marginBottom: 12,
  },
  heading: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  body: { color: '#CBD5E1', fontSize: 13, lineHeight: 20 },
});

export default TermsScreen;