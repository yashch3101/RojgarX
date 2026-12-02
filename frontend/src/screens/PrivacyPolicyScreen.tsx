import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

const PrivacyPolicyScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  const policies = [
    {
      heading: '1. Information We Collect',
      body: 'We collect your account credentials (name, email, profile photo), resume details, AI Interview responses/scores, job applications, freelance bids, and university enrollment inquiries.',
    },
    {
      heading: '2. How We Use Your Data',
      body: 'Your profile and AI readiness score are used to match you with relevant jobs, internships, freelance projects, and online degree counselors. We never sell your personal data to third-party advertisers.',
    },
    {
      heading: '3. Recruiter & University Sharing',
      body: 'When you apply for a job, submit a freelance proposal, or request admission details for a degree, your relevant profile details are shared with that verified HR or university admission team.',
    },
    {
      heading: '4. Data Security & Controls',
      body: 'All API communications use encrypted tokens. You can update your profile photo/name anytime or toggle recruiter visibility in Settings.',
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.updated}>Your Data, Your Control • RojgarX</Text>
        {policies.map((item) => (
          <View key={item.heading} style={styles.card}>
            <Text style={styles.heading}>{item.heading}</Text>
            <Text style={styles.body}>{item.body}</Text>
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
  updated: { color: '#10B981', fontSize: 12, fontWeight: '700', marginBottom: 12 },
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

export default PrivacyPolicyScreen;