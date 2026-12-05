import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  TextInput,
  ActivityIndicator,
  Modal,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome, Feather } from '@expo/vector-icons';

import { api } from '../services/api';

const ConnectProfilesScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  // --------------------------------------------------
  // Profile connection states
  // --------------------------------------------------

  const [isGithubConnected, setIsGithubConnected] = useState(true);
  const [isLinkedinConnected, setIsLinkedinConnected] = useState(true);
  const [isPortfolioConnected, setIsPortfolioConnected] = useState(false);

  // --------------------------------------------------
  // Profile URLs
  // --------------------------------------------------

  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  const [isLoading, setIsLoading] = useState(false);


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

  // --------------------------------------------------
  // Animations
  // --------------------------------------------------

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),

      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 25,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // ==================================================
  // URL VALIDATION
  // ==================================================

  const isValidUrl = (url: string) =>
    /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url.trim());

  const isValidGithubUrl = (url: string) =>
    /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/?$/i.test(url.trim());

  const isValidLinkedinUrl = (url: string) =>
    /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|company)\/[A-Za-z0-9_.-]+\/?$/i.test(url.trim());

  // ==================================================
  // CONTINUE
  // ==================================================

  const handleContinue = async () => {
    if (isLoading) {
      return;
    }

    // ------------------------------------------------
    // GitHub validation
    // ------------------------------------------------

    if (isGithubConnected) {
      if (!githubUrl.trim()) {
        showPopup(
          'GitHub URL Required',
          'Please enter your GitHub profile URL.'
        );
        return;
      }

      if (!isValidGithubUrl(githubUrl.trim())) {
        showPopup(
          'Invalid GitHub URL',
          'Please enter a valid GitHub profile URL.\n\nExample:\nhttps://github.com/username'
        );
        return;
      }
    }

    // ------------------------------------------------
    // LinkedIn validation
    // ------------------------------------------------

    if (isLinkedinConnected) {
      if (!linkedinUrl.trim()) {
        showPopup(
          'LinkedIn URL Required',
          'Please enter your LinkedIn profile URL.'
        );
        return;
      }

      if (!isValidLinkedinUrl(linkedinUrl.trim())) {
        showPopup(
          'Invalid LinkedIn URL',
          'Please enter a valid LinkedIn profile URL.\n\nExample:\nhttps://www.linkedin.com/in/username'
        );
        return;
      }
    }

    // ------------------------------------------------
    // Portfolio validation
    // ------------------------------------------------

    if (isPortfolioConnected) {
      if (!portfolioUrl.trim()) {
        showPopup(
          'Portfolio URL Required',
          'Please enter your portfolio URL.'
        );
        return;
      }

      if (!isValidUrl(portfolioUrl.trim())) {
        showPopup(
          'Invalid Portfolio URL',
          'Please enter a valid portfolio URL.'
        );
        return;
      }
    }

    try {
      setIsLoading(true);

      // ==================================================
      // 1. Save selected social links to canonical profile
      // ==================================================

      const socialLinksPayload = {
        github_url: isGithubConnected
          ? githubUrl.trim()
          : null,

        linkedin_url: isLinkedinConnected
          ? linkedinUrl.trim()
          : null,

        portfolio_url: isPortfolioConnected
          ? portfolioUrl.trim()
          : null,
      };

      console.log(
        'Saving social links:',
        socialLinksPayload
      );

      const socialResponse = await api.patch(
        '/profile/social-links',
        socialLinksPayload
      );

      console.log(
        'Social links response:',
        socialResponse.data
      );

      // ==================================================
      // 2. Connect GitHub
      // ==================================================

      if (isGithubConnected) {
        try {
          const githubResponse = await api.post(
            '/profile/connect-github'
          );

          console.log(
            'GitHub connected:',
            githubResponse.data
          );
        } catch (error: any) {
          console.log(
            'GitHub connection error:',
            error?.response?.data
          );

          const message =
            error?.response?.data?.detail ||
            'Unable to connect GitHub profile.';

          showPopup(
            'GitHub Connection Failed',
            message
          );

          setIsLoading(false);
          return;
        }
      }

      // ==================================================
      // 3. Portfolio
      // ==================================================

      if (isPortfolioConnected) {
        try {
          const portfolioResponse = await api.post(
            '/portfolio/connect',
            {
              portfolio_url: portfolioUrl.trim(),
            }
          );

          console.log(
            'Portfolio connected:',
            portfolioResponse.data
          );
        } catch (error: any) {
          console.log(
            'Portfolio connection error:',
            error?.response?.data
          );

          const message =
            error?.response?.data?.detail ||
            'Unable to connect portfolio.';

          showPopup(
            'Portfolio Connection Failed',
            message
          );

          setIsLoading(false);
          return;
        }
      }

      // ==================================================
      // 4. Sync complete profile
      // ==================================================

      try {
        const syncResponse = await api.post(
          '/profile/sync'
        );

        console.log(
          'Profile sync response:',
          syncResponse.data
        );
      } catch (error: any) {
        console.log(
          'Profile sync error:',
          error?.response?.data
        );

        const message =
          error?.response?.data?.detail ||
          'Profile synchronization failed.';

        showPopup(
          'Profile Sync Failed',
          message
        );

        setIsLoading(false);
        return;
      }

      // ==================================================
      // 5. Everything successful
      // ==================================================

      setIsLoading(false);

      navigation.replace('BuildingProfile');

    } catch (error: any) {
      console.log(
        'Connect Profiles Error:',
        error?.response?.data || error
      );

      const message =
        error?.response?.data?.detail ||
        'Unable to connect profiles. Please try again.';

      setIsLoading(false);

      showPopup(
        'Connection Failed',
        message
      );
    }
  };

  return (
    <View
      style={[
        styles.mainContainer,
        {
          paddingTop: insets.top,
        },
      ]}
    >
      {/* Back Button */}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        disabled={isLoading}
      >
        <Ionicons
          name="arrow-back"
          size={24}
          color="#FFFFFF"
        />
      </TouchableOpacity>

      <Animated.View
        style={[
          styles.contentWrapper,
          {
            opacity: fadeAnim,

            transform: [
              {
                translateY: slideAnim,
              },
            ],

            paddingBottom:
              insets.bottom > 0
                ? insets.bottom + 20
                : 40,
          },
        ]}
      >
        <View>

          {/* ==================================================
              TITLE
          ================================================== */}

          <View style={styles.titleSection}>
            <Text style={styles.mainTitle}>
              Connect your profiles
            </Text>

            <Text style={styles.subtitle}>
              We'll fetch your projects,{'\n'}
              skills and achievements
            </Text>
          </View>

          {/* ==================================================
              GITHUB
          ================================================== */}

          <View style={styles.profileSection}>

            <TouchableOpacity
              style={[
                styles.connectionCard,
                isGithubConnected &&
                  styles.activeCard,
              ]}
              activeOpacity={0.8}
              onPress={() =>
                setIsGithubConnected(
                  !isGithubConnected
                )
              }
              disabled={isLoading}
            >
              <View style={styles.cardLeft}>

                <FontAwesome
                  name="github"
                  size={28}
                  color="#FFFFFF"
                />

                <View
                  style={styles.cardTextWrapper}
                >
                  <Text style={styles.cardTitle}>
                    GitHub
                  </Text>

                  <Text
                    style={styles.cardSubtitle}
                  >
                    Fetch your repositories
                  </Text>
                </View>

              </View>

              <Ionicons
                name={
                  isGithubConnected
                    ? 'checkbox'
                    : 'square-outline'
                }
                size={24}
                color={
                  isGithubConnected
                    ? '#FF6B00'
                    : '#64748B'
                }
              />
            </TouchableOpacity>

            {isGithubConnected && (
              <TextInput
                style={styles.urlInput}
                placeholder="https://github.com/username"
                placeholderTextColor="#64748B"
                value={githubUrl}
                onChangeText={setGithubUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            )}

          </View>

          {/* ==================================================
              LINKEDIN
          ================================================== */}

          <View style={styles.profileSection}>

            <TouchableOpacity
              style={[
                styles.connectionCard,
                isLinkedinConnected &&
                  styles.activeCard,
              ]}
              activeOpacity={0.8}
              onPress={() =>
                setIsLinkedinConnected(
                  !isLinkedinConnected
                )
              }
              disabled={isLoading}
            >
              <View style={styles.cardLeft}>

                <View
                  style={styles.linkedinIconBg}
                >
                  <FontAwesome
                    name="linkedin"
                    size={18}
                    color="#FFFFFF"
                  />
                </View>

                <View
                  style={styles.cardTextWrapper}
                >
                  <Text style={styles.cardTitle}>
                    LinkedIn
                  </Text>

                  <Text
                    style={styles.cardSubtitle}
                  >
                    Import your profile
                  </Text>
                </View>

              </View>

              <Ionicons
                name={
                  isLinkedinConnected
                    ? 'checkbox'
                    : 'square-outline'
                }
                size={24}
                color={
                  isLinkedinConnected
                    ? '#FF6B00'
                    : '#64748B'
                }
              />
            </TouchableOpacity>

            {isLinkedinConnected && (
              <TextInput
                style={styles.urlInput}
                placeholder="https://linkedin.com/in/username"
                placeholderTextColor="#64748B"
                value={linkedinUrl}
                onChangeText={setLinkedinUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            )}

          </View>

          {/* ==================================================
              PORTFOLIO
          ================================================== */}

          <View style={styles.profileSection}>

            <TouchableOpacity
              style={[
                styles.connectionCard,
                isPortfolioConnected &&
                  styles.activeCard,
              ]}
              activeOpacity={0.8}
              onPress={() =>
                setIsPortfolioConnected(
                  !isPortfolioConnected
                )
              }
              disabled={isLoading}
            >
              <View style={styles.cardLeft}>

                <Feather
                  name="globe"
                  size={26}
                  color="#94A3B8"
                />

                <View
                  style={styles.cardTextWrapper}
                >
                  <Text style={styles.cardTitle}>
                    Other Portfolio
                  </Text>

                  <Text
                    style={styles.cardSubtitle}
                  >
                    Behance, Dribbble, etc.
                  </Text>
                </View>

              </View>

              <Ionicons
                name={
                  isPortfolioConnected
                    ? 'checkbox'
                    : 'square-outline'
                }
                size={24}
                color={
                  isPortfolioConnected
                    ? '#FF6B00'
                    : '#64748B'
                }
              />
            </TouchableOpacity>

            {isPortfolioConnected && (
              <TextInput
                style={styles.urlInput}
                placeholder="https://yourportfolio.com"
                placeholderTextColor="#64748B"
                value={portfolioUrl}
                onChangeText={setPortfolioUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
            )}

          </View>

        </View>

        {/* ==================================================
            CONTINUE
        ================================================== */}

        <TouchableOpacity
          style={[
            styles.continueBtn,
            isLoading && styles.disabledButton,
          ]}
          onPress={handleContinue}
          activeOpacity={0.8}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Text style={styles.continueBtnText}>
              Continue
            </Text>
          )}
        </TouchableOpacity>

      </Animated.View>

      <Modal
        transparent
        visible={popup.visible}
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: popupOpacity }]}>
          <Animated.View
            style={[
              styles.modalCard,
              { transform: [{ scale: popupScale }] },
            ]}
          >
            <View style={styles.modalIconBadge}>
              <Ionicons name="alert-circle" size={34} color="#EF4444" />
            </View>
            <Text style={styles.modalTitle}>{popup.title}</Text>
            <Text style={styles.modalMessage}>{popup.message}</Text>
            <TouchableOpacity
              style={styles.modalButton}
              activeOpacity={0.85}
              onPress={closePopup}
            >
              <Text style={styles.modalButtonText}>Got It</Text>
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

  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    alignSelf: 'flex-start',
  },

  contentWrapper: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    marginTop: 10,
  },

  // ==================================================
  // TITLE
  // ==================================================

  titleSection: {
    alignItems: 'center',
    marginBottom: 30,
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

  // ==================================================
  // PROFILE SECTION
  // ==================================================

  profileSection: {
    marginBottom: 15,
  },

  connectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    backgroundColor: '#0E1629',

    borderWidth: 1,
    borderColor: '#1E293B',

    borderRadius: 16,

    padding: 16,
  },

  activeCard: {
    borderColor:
      'rgba(255, 107, 0, 0.3)',

    backgroundColor:
      'rgba(255, 107, 0, 0.05)',
  },

  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  linkedinIconBg: {
    width: 28,
    height: 28,

    backgroundColor: '#0A66C2',

    borderRadius: 6,

    justifyContent: 'center',
    alignItems: 'center',
  },

  cardTextWrapper: {
    marginLeft: 15,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },

  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },

  // ==================================================
  // URL INPUT
  // ==================================================

  urlInput: {
    height: 48,

    backgroundColor: '#0E1629',

    borderWidth: 1,
    borderColor: '#1E293B',

    borderRadius: 12,

    marginTop: 8,

    paddingHorizontal: 15,

    color: '#F8FAFC',

    fontSize: 13,
  },

  // ==================================================
  // BUTTON
  // ==================================================

  continueBtn: {
    backgroundColor: '#FF6B00',

    width: '100%',

    paddingVertical: 16,

    borderRadius: 16,

    alignItems: 'center',
    justifyContent: 'center',

    shadowColor: '#FF6B00',

    shadowOffset: {
      width: 0,
      height: 4,
    },

    shadowOpacity: 0.3,

    shadowRadius: 8,

    elevation: 8,
  },

  disabledButton: {
    opacity: 0.7,
  },

  continueBtnText: {
    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '700',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  modalCard: {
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
  modalIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  modalButton: {
    width: '100%',
    backgroundColor: '#FF6B00',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ConnectProfilesScreen;