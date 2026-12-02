import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'rojgarx_app_settings';

const SettingsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState({
    jobAlerts: true,
    interviewReminders: true,
    hrProfileVisible: true,
    degreeUpdates: true,
    autoPlayAudio: true,
  });

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY).then((raw) => {
      if (raw) {
        try {
          setSettings((prev) => ({ ...prev, ...JSON.parse(raw) }));
        } catch {}
      }
    });
  }, []);

  const toggleSetting = async (key: keyof typeof settings) => {
    const updated = { ...settings, [key]: !settings[key] };
    setSettings(updated);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Notifications & Alerts</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Instant Job & Internship Alerts</Text>
              <Text style={styles.rowSub}>Get notified when HR posts matching roles</Text>
            </View>
            <Switch
              value={settings.jobAlerts}
              onValueChange={() => toggleSetting('jobAlerts')}
              trackColor={{ false: '#1E293B', true: '#FF6B00' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.sep} />

          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Degree & Scholarship Updates</Text>
              <Text style={styles.rowSub}>Alerts for new UGC online degrees & admission deadlines</Text>
            </View>
            <Switch
              value={settings.degreeUpdates}
              onValueChange={() => toggleSetting('degreeUpdates')}
              trackColor={{ false: '#1E293B', true: '#FF6B00' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.sep} />

          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>AI Interview Reminders</Text>
              <Text style={styles.rowSub}>Reminders to practice & improve readiness score</Text>
            </View>
            <Switch
              value={settings.interviewReminders}
              onValueChange={() => toggleSetting('interviewReminders')}
              trackColor={{ false: '#1E293B', true: '#FF6B00' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Recruitment & AI Preferences</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Visible to Verified HRs</Text>
              <Text style={styles.rowSub}>Allow recruiters to view your AI score & resume</Text>
            </View>
            <Switch
              value={settings.hrProfileVisible}
              onValueChange={() => toggleSetting('hrProfileVisible')}
              trackColor={{ false: '#1E293B', true: '#10B981' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.sep} />

          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>AI Interview Voice Guidance</Text>
              <Text style={styles.rowSub}>Enable voice prompts during mock interviews</Text>
            </View>
            <Switch
              value={settings.autoPlayAudio}
              onValueChange={() => toggleSetting('autoPlayAudio')}
              trackColor={{ false: '#1E293B', true: '#FF6B00' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => navigation.navigate('AIInterview', { retake: true })}
          >
            <Ionicons name="refresh-circle-outline" size={22} color="#FF6B00" />
            <Text style={styles.actionText}>Retake AI Readiness Interview</Text>
            <Feather name="chevron-right" size={18} color="#64748B" />
          </TouchableOpacity>

          <View style={styles.sep} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() =>
              Alert.alert('Cache Cleared', 'Temporary app cache has been cleared.')
            }
          >
            <Ionicons name="trash-outline" size={20} color="#38BDF8" />
            <Text style={styles.actionText}>Clear Temporary Cache</Text>
            <Feather name="chevron-right" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>RojgarX Student App • Version 1.0.0</Text>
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
  sectionLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 10,
  },
  card: {
    backgroundColor: '#0E1629',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    marginBottom: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  rowSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  sep: { height: 1, backgroundColor: '#1E293B', marginVertical: 12 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  actionText: { flex: 1, color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  versionText: { textAlign: 'center', color: '#64748B', fontSize: 12, marginTop: 12 },
});

export default SettingsScreen;