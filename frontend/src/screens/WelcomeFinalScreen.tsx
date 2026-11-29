import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';

const WelcomeFinalScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Smooth Entry Animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      })
    ]).start();

    // 2. Floating Animation for the 3D Character
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -15, 
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0, 
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        })
      ])
    ).start();
  }, []);

  const handleGoToDashboard = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      })
    );
  };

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
        
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <Text style={styles.mainTitle}>
            Welcome to <Text style={styles.highlightText}>RojgarX</Text> 🎉
          </Text>
          <Text style={styles.subtitle}>
            Your profile is ready and you can{'\n'}start exploring opportunities
          </Text>
        </View>

        {/* MIDDLE SECTION: Floating Image (Takes remaining space) */}
        <View style={styles.middleSection}>
          <Animated.View style={[styles.imageContainer, { transform: [{ translateY: floatAnim }] }]}>
            <Image 
              source={{ uri: 'https://cdn3d.iconscout.com/3d/premium/thumb/web-developer-4506461-3738664.png' }} 
              style={styles.illustration} 
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* BOTTOM SECTION: Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={styles.primaryBtn} 
            activeOpacity={0.8}
            onPress={handleGoToDashboard}
          >
            <Text style={styles.primaryBtnText}>Explore Jobs</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryBtn} 
            activeOpacity={0.6}
            onPress={handleGoToDashboard}
          >
            <Text style={styles.secondaryBtnText}>Go to Dashboard</Text>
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
  
  // Header
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 10,
    textAlign: 'center',
  },
  highlightText: {
    color: '#FF6B00',
  },
  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },

  // Middle Section (Expands to fill empty space)
  middleSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: 350,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustration: {
    width: '100%',
    height: '100%',
  },

  // Actions
  actionContainer: {
    marginTop: 20,
    gap: 15,
  },
  primaryBtn: {
    backgroundColor: '#FF6B00',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default WelcomeFinalScreen;