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
  ActivityIndicator,
  TouchableWithoutFeedback,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { updateMyProfile, uploadMyAvatar, UserProfile } from '../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 330);

interface ProfileDrawerProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onProfileUpdated: (updated: UserProfile) => void;
  navigation: any;
}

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
  const [pickedImageUri, setPickedImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [logoutConfirmVisible, setLogoutConfirmVisible] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({ visible: false, title: '', message: '', type: 'success' });

  const toastTranslateY = useRef(new Animated.Value(-90)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;

  const showAnimatedToast = (
    title: string,
    message: string,
    type: 'success' | 'error' = 'success'
  ) => {
    setToast({ visible: true, title, message, type });
    toastTranslateY.setValue(-90);
    toastOpacity.setValue(0);

    Animated.parallel([
      Animated.spring(toastTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 8,
      }),
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastTranslateY, {
          toValue: -90,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setToast((prev) => ({ ...prev, visible: false }));
      });
    }, 2600);
  };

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
    setPickedImageUri(null);
    setEditModalVisible(true);
  };

  const handlePickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAnimatedToast(
        'Permission Required',
        'Please allow gallery access to select a photo.',
        'error'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPickedImageUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showAnimatedToast(
        'Camera Permission',
        'Please allow camera access to take a photo.',
        'error'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPickedImageUri(result.assets[0].uri);
    }
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      showAnimatedToast('Name Required', 'Please enter your full name.', 'error');
      return;
    }

    try {
      setSaving(true);
      let latestProfile: UserProfile | null = null;

      if (pickedImageUri) {
        latestProfile = await uploadMyAvatar(pickedImageUri);
      }

      if (editName.trim() !== fullName || !latestProfile) {
        latestProfile = await updateMyProfile({
          full_name: editName.trim(),
        });
      }

      if (latestProfile) {
        await AsyncStorage.setItem('user_profile', JSON.stringify(latestProfile));
        onProfileUpdated(latestProfile);
      }

      setEditModalVisible(false);
      showAnimatedToast(
        'Profile Updated',
        'Your name and photo have been saved!',
        'success'
      );
    } catch (err: any) {
      showAnimatedToast(
        'Upload Failed',
        err?.response?.data?.detail || 'Could not update profile. Please try again.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setLogoutConfirmVisible(true);
  };

  const confirmLogout = () => {
    setLogoutConfirmVisible(false);
    closeWithAnimation(async () => {
      await AsyncStorage.multiRemove(['access_token', 'token', 'user_profile', 'user']);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    });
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

      {/* Edit Name & Phone Photo Upload Modal */}
        <Modal
          visible={editModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setEditModalVisible(false)}
        >
          <KeyboardAvoidingView
            style={styles.editBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView
              contentContainerStyle={styles.editScrollContainer}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.editCard}>
                <View style={styles.editHeader}>
                  <Text style={styles.editTitle}>Edit Profile</Text>
                  <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                    <Ionicons name="close" size={22} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                {/* Circular Photo Preview with Camera Badge */}
                <View style={{ alignItems: 'center', marginBottom: 14 }}>
                  <TouchableOpacity onPress={handlePickFromGallery} activeOpacity={0.85}>
                    <Image
                      source={{ uri: pickedImageUri || avatarUri }}
                      style={styles.editAvatarPreview}
                    />
                    <View style={styles.cameraBadge}>
                      <Ionicons name="camera" size={15} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Upload from Gallery / Camera Buttons */}
                <View style={styles.uploadBtnRow}>
                  <TouchableOpacity
                    style={styles.uploadActionBtn}
                    onPress={handlePickFromGallery}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="images-outline" size={17} color="#FF6B00" />
                    <Text style={styles.uploadActionText}>Choose Photo</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.uploadActionBtn}
                    onPress={handleTakePhoto}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="camera-outline" size={17} color="#38BDF8" />
                    <Text style={styles.uploadActionText}>Camera</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#64748B"
                  returnKeyType="done"
                />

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
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>

      {/* Custom Dark-Theme Logout Confirmation Modal */}
      <Modal
        visible={logoutConfirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutConfirmVisible(false)}
      >
        <View style={styles.editBackdrop}>
          <View style={styles.logoutConfirmCard}>
            <View style={styles.logoutIconCircle}>
              <Ionicons name="log-out-outline" size={26} color="#EF4444" />
            </View>
            <Text style={styles.logoutConfirmTitle}>Logout from RojgarX?</Text>
            <Text style={styles.logoutConfirmSub}>
              You will need to verify via OTP again to access your dashboard.
            </Text>
            <View style={styles.logoutBtnRow}>
              <TouchableOpacity
                style={styles.cancelConfirmBtn}
                onPress={() => setLogoutConfirmVisible(false)}
              >
                <Text style={styles.cancelConfirmText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.yesLogoutBtn}
                onPress={confirmLogout}
              >
                <Text style={styles.yesLogoutText}>Yes, Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Top Slide-Down Animated Toast */}
      {toast.visible && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastBanner,
            {
              top: Math.max(insets.top, 16) + 8,
              borderColor:
                toast.type === 'error'
                  ? 'rgba(239, 68, 68, 0.5)'
                  : 'rgba(16, 185, 129, 0.5)',
              opacity: toastOpacity,
              transform: [{ translateY: toastTranslateY }],
            },
          ]}
        >
          <View
            style={[
              styles.toastIconBox,
              {
                backgroundColor:
                  toast.type === 'error'
                    ? 'rgba(239, 68, 68, 0.16)'
                    : 'rgba(16, 185, 129, 0.16)',
              },
            ]}
          >
            <Ionicons
              name={toast.type === 'error' ? 'alert-circle' : 'checkmark-circle'}
              size={22}
              color={toast.type === 'error' ? '#EF4444' : '#10B981'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.toastTitle}>{toast.title}</Text>
            <Text style={styles.toastMessage}>{toast.message}</Text>
          </View>
        </Animated.View>
      )}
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
  },
  editScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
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
  editAvatarPreview: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2.5,
    borderColor: '#FF6B00',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF6B00',
    borderWidth: 2,
    borderColor: '#0E1629',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  uploadActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingVertical: 10,
    borderRadius: 12,
  },
  uploadActionText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  inputLabel: { color: '#CBD5E1', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 16,
  },
  saveBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  toastBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 12,
    zIndex: 9999,
  },
  toastIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  toastMessage: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  logoutConfirmCard: {
    backgroundColor: '#0E1629',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 22,
    alignItems: 'center',
  },
  logoutIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoutConfirmTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  logoutConfirmSub: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  logoutBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#050B14',
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  cancelConfirmText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  yesLogoutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  yesLogoutText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});

export default ProfileDrawer;