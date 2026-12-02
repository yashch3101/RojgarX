import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Screens

import AICoachScreen from './src/screens/AICoachScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import OtpScreen from './src/screens/OtpScreen';
import ResumeUploadScreen from './src/screens/ResumeUploadScreen';
import ConnectProfilesScreen from './src/screens/ConnectProfilesScreen';
import BuildingProfileScreen from './src/screens/BuildingProfileScreen';
import ReviewProfileScreen from './src/screens/ReviewProfileScreen';
import AIInterviewScreen from './src/screens/AIInterviewScreen';
import InterviewSessionScreen from './src/screens/InterviewSessionScreen';
import InterviewCompletedScreen from './src/screens/InterviewCompletedScreen';
import WelcomeFinalScreen from './src/screens/WelcomeFinalScreen';
import InterviewHistoryScreen from './src/screens/InterviewHistoryScreen';

import HomeScreen from './src/screens/HomeScreen';
import InterviewScreen from './src/screens/InterviewScreen';
import FreelanceScreen from './src/screens/FreelanceScreen';
import DegreeScreen from './src/screens/DegreeScreen';
import BottomNavBar from './src/components/BottomNavBar';
import JobDetailScreen from './src/screens/JobDetailScreen';
import AuthCheckScreen from './src/screens/AuthCheckScreen';
import DegreeDetailScreen from './src/screens/DegreeDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TermsScreen from './src/screens/TermsScreen';
import PrivacyPolicyScreen from './src/screens/PrivacyPolicyScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const MainTabNavigator = () => {
  return (
    <Tab.Navigator 
      tabBar={(props) => <BottomNavBar {...props} />} 
      screenOptions={{ headerShown: false }} 
    >
      <Tab.Screen name="Jobs" component={HomeScreen} />
      <Tab.Screen name="Interview" component={InterviewScreen} />
      <Tab.Screen name="Freelance" component={FreelanceScreen} />
      <Tab.Screen name="Degree" component={DegreeScreen} />
    </Tab.Navigator>
  );
};

const App = () => {
  return (

    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />

      <NavigationContainer>

        <Stack.Navigator
          initialRouteName="AuthCheck"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="AuthCheck" component={AuthCheckScreen} />

          <Stack.Screen name="AICoach" component={AICoachScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Otp" component={OtpScreen} />
          <Stack.Screen name="ResumeUpload" component={ResumeUploadScreen} />
          <Stack.Screen name="ConnectProfiles" component={ConnectProfilesScreen} />
          <Stack.Screen name="BuildingProfile" component={BuildingProfileScreen} />
          <Stack.Screen name="ReviewProfile" component={ReviewProfileScreen} />
          <Stack.Screen name="AIInterview" component={AIInterviewScreen} />
          <Stack.Screen name="InterviewSession" component={InterviewSessionScreen} />
          <Stack.Screen name="InterviewCompleted" component={InterviewCompletedScreen} />
          <Stack.Screen name="InterviewHistory" component={InterviewHistoryScreen} />
          <Stack.Screen name="WelcomeFinal" component={WelcomeFinalScreen} />
          <Stack.Screen name="JobDetail" component={JobDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="DegreeDetail" component={DegreeDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Terms" component={TermsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ headerShown: false }} />
          
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />

        </Stack.Navigator>

      </NavigationContainer>
    </SafeAreaProvider>
  );
};

export default App;