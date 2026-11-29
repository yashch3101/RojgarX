import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const WelcomeScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleGetStarted = () => {
    navigation.navigate('Login'); 
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: translateYAnim }] }]}>
        
        {/* Top: Logo & Tagline */}
        <View style={styles.header}>
          <Text style={styles.logoText}>Rojgar<Text style={styles.logoHighlight}>X</Text></Text>
          <Text style={styles.tagline}>
            AI-Powered Career Platform{'\n'}
            Find Jobs. Get Hired.{'\n'}
            Build Your Future.
          </Text>
        </View>

        {/* Middle: 3D Illustration */}
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: 'https://cdn3d.iconscout.com/3d/premium/thumb/web-developer-4506461-3738664.png' }} 
            style={styles.illustration} 
            resizeMode="contain" 
          />
        </View>

        {/* Bottom: Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleGetStarted} activeOpacity={0.8}>
            <Text style={styles.primaryBtnText}>Get Started</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleGetStarted} activeOpacity={0.7}>
            <Text style={styles.secondaryBtnText}>Explore as Guest</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#050B14'
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 30,
  },
  
  // Header Styles
  header: {
    alignItems: 'center',
    marginTop: 20,
  },
  logoText: { 
    fontSize: 42, 
    fontWeight: '900', 
    color: '#FFFFFF', 
    letterSpacing: -1,
    marginBottom: 15
  },
  logoHighlight: { 
    color: '#FF6B00'
  },
  tagline: {
    fontSize: 16,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },

  // Image Styles
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  illustration: {
    width: '100%',
    height: 300,
  },

  // Button Styles
  actionContainer: {
    width: '100%',
    gap: 15,
  },
  primaryBtn: {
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
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '600',
  }
});

export default WelcomeScreen;