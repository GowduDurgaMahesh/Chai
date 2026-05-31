import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PersonaKey, MoodKey, CallTypeKey, Situation } from '../constants/callConfig';
import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import SetupScreen from '../screens/SetupScreen';
import DialingScreen from '../screens/DialingScreen';
import InCallScreen from '../screens/InCallScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ContactSetupScreen from '../screens/ContactSetupScreen';

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  ForgotPassword: undefined;
  Home: undefined;
  Setup: undefined;
  Settings: undefined;
  ContactSetup: undefined;
  Dialing: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
  };
  InCall: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    async function init() {
      // Check onboarding status
      const onboarded = await AsyncStorage.getItem('onboarding_complete');
      setOnboardingComplete(onboarded === 'true');

      // Check auth session
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
    }
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  // Determine initial route
  const getInitialRoute = () => {
    if (!onboardingComplete) return 'Onboarding';
    if (session) return 'Home';
    return 'Login';
  };

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={getInitialRoute()}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#000000' },
        }}
      >
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="Setup"
          component={SetupScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="ContactSetup"
          component={ContactSetupScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Dialing"
          component={DialingScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen
          name="InCall"
          component={InCallScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}