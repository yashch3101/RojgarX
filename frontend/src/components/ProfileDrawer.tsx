import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  TouchableOpacity,
  Image,
  Dimensions,
  TextInput,
  Alert,
  ActivityIndicator,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateMyProfile, UserProfile } from '../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 330);

interface ProfileDrawerProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onProfileUpdated: (updated: UserProfile) => void;
  navigation: any;
}

const AVATAR_PRESETS = [
  'https://ui-avatars.com/api/?name=RX&background=FF6B00&color=fff&rounded=true&bold=true',
  'https://randomuser.me/api/portraits/men/32.jpg',
  'https://randomuser.me/api/portraits/women/44.jpg',
  'https://randomuser.me/api/portraits/men/75.jpg',
  'https://randomuser.me/api/portraits/women/68.jpg',
];

const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  visible,
  onClose,
  profile,
  onProfileUpdated,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
      backdropAnim.setValue(0);
    }
  }, [visible, slideAnim, backdropAnim]);

  const closeWithAnimation = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
      if (callback) callback();
    });
  };

  const fullName = profile?.full_name || profile?.email?.split('@')[0] || 'Student';
  const firstName = fullName.trim().split(/\s+/)[0];
  const avatarUri =
    profile?.avatar_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(firstName)}&background=FF6B00&color=fff&rounded=true&bold=true`;

  const openEditProfile = () => {
    setEditName(fullName);
    setEditAvatar(avatarUri);
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Name Required', 'Please enter your name.');
      return;
    }
    try {
      setSaving(true);
      const updated = await updateMyProfile({
        full_name: editName.trim(),
        avatar_url: editAvatar.trim() || avatarUri,
      });
      await AsyncStorage.setItem('user_profile', JSON.stringify(updated));
      onProfileUpdated(updated);
      setEditModalVisible(false);
      Alert.alert('Updated', 'Your profile name and photo have been updated.');
    } catch {
      const localUpdated: UserProfile = {
        id: profile?.id || 'local',
        email: profile?.email || '',
        full_name: editName.trim(),
        avatar_url: editAvatar.trim() || avatarUri,
      };
      await AsyncStorage.setItem('user_profile', JSON.stringify(localUpdated));
      onProfileUpdated(localUpdated);
      setEditModalVisible(false);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout from RojgarX?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          closeWithAnimation(async () => {
            await AsyncStorage.multiRemove(['access_token', 'token', 'user_profile', 'user']);
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          });
        },
      },
    ]);
  };

  const menuItems = [
    {
      id: 'ai_interview',
      title: 'AI Interview',
      subtitle: 'Retake interview to improve your score',
      icon: <MaterialCommunityIcons name="robot-excited-outline" size={20} color="#FF6B00" />,
      onPress: () =>
        closeWithAnimation(() =>
          navigation.navigate('AIInterview', { retake: true })
        ),
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Notifications, alerts & account preferences',
      icon: <Ionicons name="settings-outline" size={20} color="#38BDF8" />,
      onPress: () => closeWithAnimation(() => navigation.navigate('Settings')),
    },
    {
      id: 'terms',
      title: 'Terms & Conditions',
      subtitle: 'Platform rules & usage guidelines',
      icon: <Ionicons name="document-text-outline" size={20} color="#A78BFA" />,
      onPress: () => closeWithAnimation(() => navigation.navigate('Terms')),
    },
    {
      id: 'privacy',
      title: 'Privacy Policy',
      subtitle: 'How we protect your data & resume',
      icon: <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />,
      onPress: () => closeWithAnimation(() => navigation.navigate('PrivacyPolicy')),
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => closeWithAnimation()}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={() => closeWithAnimation()}>
          <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.drawerContainer,
            {
              width: DRAWER_WIDTH,
              paddingTop: Math.max(insets.top, 20) + 8,
              paddingBottom: Math.max(insets.bottom, 20),
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <View style={styles.brandRow}>
            <Text style={styles.brandText}>
              Rojgar<Text style={{ color: '#FF6B00' }}>X</Text>
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={() => closeWithAnimation()}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <View style={styles.profileHeaderCard}>
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
            <View style={styles.nameWrapper}>
              <Text style={styles.hiGreeting} numberOfLines={1}>
                Hi! {firstName}
              </Text>
              <Text style={styles.emailSub} numberOfLines={1}>
                {profile?.email || 'student@rojgarx.in'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.pencilBtn}
              onPress={openEditProfile}
              activeOpacity={0.75}
            >
              <Feather name="edit-2" size={16} color="#FF6B00" />
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                activeOpacity={0.75}
                onPress={item.onPress}
              >
                <View style={styles.menuIconBox}>{item.icon}</View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
                <Feather name="chevron-right" size={17} color="#64748B" />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#EF4444" style={{ marginRight: 8 }} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Edit Name & Photo Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.editBackdrop}>
          <View style={styles.editCard}>
            <View style={styles.editHeader}>
              <Text style={styles.editTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={{ alignItems: 'center', marginBottom: 14 }}>
              <Image
                source={{ uri: editAvatar || avatarUri }}
                style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: '#FF6B00' }}
              />
            </View>

            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your full name"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.inputLabel}>Profile Photo URL</Text>
            <TextInput
              style={styles.input}
              value={editAvatar}
              onChangeText={setEditAvatar}
              placeholder="Paste image URL or pick preset below"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>Quick Avatar Presets</Text>
            <View style={styles.presetRow}>
              {AVATAR_PRESETS.map((url, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setEditAvatar(url)}
                  style={[
                    styles.presetCircle,
                    editAvatar === url && { borderColor: '#FF6B00', borderWidth: 2 },
                  ]}
                >
                  <Image source={{ uri: url }} style={{ width: 38, height: 38, borderRadius: 19 }} />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  drawerContainer: {
    height: '100%',
    backgroundColor: '#090F1E',
    borderRightWidth: 1,
    borderRightColor: '#1E293B',
    paddingHorizontal: 18,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandText: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    padding: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#FF6B00',
  },
  nameWrapper: { flex: 1, marginLeft: 12, marginRight: 8 },
  hiGreeting: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  emailSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  pencilBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 107, 0, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 18 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#050B14',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  menuSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 10,
  },
  logoutText: { color: '#EF4444', fontSize: 14, fontWeight: '800' },

  editBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  editCard: {
    backgroundColor: '#0E1629',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 20,
  },
  editHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  editTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  inputLabel: { color: '#CBD5E1', fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 13,
  },
  presetRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, marginBottom: 16 },
  presetCircle: { borderRadius: 22, padding: 2, borderWidth: 1, borderColor: '#1E293B' },
  saveBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

export default ProfileDrawer;