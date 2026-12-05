import React, { useRef, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ImageBackground, 
  KeyboardAvoidingView, 
  Platform,
  Animated,
  Modal,
  ActivityIndicator,
} from 'react-native';

import { api } from '../services/api';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const LoginScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = (title: string, message: string) => {
    popupOpacity.setValue(0);
    popupScale.setValue(0.85);
    setPopup({ visible: true, title, message });
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(popupScale, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  const closePopup = () => {
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(popupScale, { toValue: 0.9, duration: 150, useNativeDriver: true }),
    ]).start(() => setPopup((prev) => ({ ...prev, visible: false })));
  };

const handleContinue = async () => {
  if (sending) return;
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    showPopup('Email Required', 'Please enter your email address to continue.');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizedEmail)) {
    showPopup('Invalid Email', 'Please enter a valid email address (e.g. name@example.com).');
    return;
  }

  try {
    setSending(true);
    const response = await api.post(
      '/auth/send-otp',
      null,
      {
        params: {
          email: normalizedEmail,
        },
      }
    );

    console.log('Send OTP response:', response.data);

    navigation.navigate('Otp', {
      email: normalizedEmail,
    });
  } catch (error: any) {
    console.log('Send OTP Error:', error?.response?.data || error);

    const message =
      error?.response?.data?.detail ||
      'Unable to send OTP. Please try again.';

    showPopup('OTP Failed', message);
  } finally {
    setSending(false);
  }
};

  return (
    <View style={styles.mainContainer}>
      <ImageBackground 
        source={{ uri: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=1000&auto=format&fit=crop' }} 
        style={styles.backgroundImage}
      >
        <LinearGradient
          colors={['transparent', 'rgba(5, 11, 20, 0.6)', '#050B14', '#050B14']}
          locations={[0, 0.4, 0.7, 1]}
          style={styles.gradientOverlay}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.contentContainer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}
          >
            
            {/* Top Area (Empty space to let background show) */}
            <View style={styles.topSpace} />

            {/* Bottom Form Area */}
            <View style={styles.formContainer}>
              
              {/* Title Section */}
              <View style={styles.titleWrapper}>
                <Text style={styles.welcomeText}>
                  Welcome to <Text style={styles.highlightText}>RojgarX</Text>
                </Text>
                <Text style={styles.subtitleText}>Sign up or login to your account</Text>
              </View>

              {/* Email Input Field */}
              <View style={styles.inputContainer}>
                <View style={styles.iconWrapper}>
                  <Feather name="mail" size={20} color="#94A3B8" />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Email Address"
                  placeholderTextColor="#64748B"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              {/* Continue Button */}
              <TouchableOpacity
                style={[styles.continueBtn, sending && { opacity: 0.7 }]}
                onPress={handleContinue}
                activeOpacity={0.8}
                disabled={sending}
              >
                {sending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.continueBtnText}>Continue</Text>
                )}
              </TouchableOpacity>

              {/* Terms and Conditions */}
              <Text style={styles.termsText}>
                By continuing you agree to our <Text style={styles.termsLink}>T&C Privacy policy</Text>
              </Text>

            </View>

          </KeyboardAvoidingView>
        </LinearGradient>
      </ImageBackground>

      {/* ANIMATED POPUP MODAL */}
      <Modal
        transparent
        visible={popup.visible}
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <Animated.View style={[styles.alertBackdrop, { opacity: popupOpacity }]}>
          <Animated.View
            style={[
              styles.alertCard,
              { transform: [{ scale: popupScale }] },
            ]}
          >
            <View style={styles.alertIconBadge}>
              <Ionicons name="alert-circle" size={34} color="#EF4444" />
            </View>
            <Text style={styles.alertTitle}>{popup.title}</Text>
            <Text style={styles.alertMessage}>{popup.message}</Text>
            <TouchableOpacity
              style={styles.alertButton}
              activeOpacity={0.85}
              onPress={closePopup}
            >
              <Text style={styles.alertButtonText}>Got It</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    flex: 1,
    width: '100%',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 25,
  },
  topSpace: {
    flex: 1, 
  },
  formContainer: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  titleWrapper: {
    alignItems: 'center',
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  highlightText: {
    color: '#FF6B00',
  },
  subtitleText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    height: 55,
    marginBottom: 20,
    overflow: 'hidden',
  },
  iconWrapper: {
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#1E293B',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  input: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 15,
    paddingHorizontal: 15,
    height: '100%',
  },
  continueBtn: {
    backgroundColor: '#FF6B00',
    height: 55,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  termsText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 12,
  },
  termsLink: {
    color: '#94A3B8',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  alertBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  alertCard: {
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    elevation: 18,
  },
  alertIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  alertMessage: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  alertButton: {
    width: '100%',
    backgroundColor: '#FF6B00',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default LoginScreen;