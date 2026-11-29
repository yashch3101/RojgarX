import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { CommonActions, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

const AuthCheckScreen = () => {
  const navigation = useNavigation<any>();

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const token = await AsyncStorage.getItem('access_token');

        if (!token) {
          if (active) {
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              })
            );
          }
          return;
        }

        const response = await api.get('/auth/me');
        const nextRoute =
          response.data?.next_route === 'home' || response.data?.onboarding_completed
            ? 'MainTabs'
            : 'ResumeUpload';

        if (active) {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: nextRoute }],
            })
          );
        }
      } catch (error: any) {
        if (error?.response?.status === 401) {
          await AsyncStorage.removeItem('access_token');
        }
        if (active) {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'Welcome' }],
            })
          );
        }
      }
    };

    checkSession();

    return () => {
      active = false;
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#FF6B00" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050B14',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AuthCheckScreen;