import React, { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PersonaKey, MoodKey, CallTypeKey, Situation } from '../constants/callConfig';
import { supabase } from '../services/supabase';
import { useTheme } from '../constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import IncomingCallScreen from '../screens/IncomingCallScreen';
import CallEndedScreen from '../screens/CallEndedScreen';

import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import DialPadScreen from '../screens/DialPadScreen';
import ContactsScreen from '../screens/ContactsScreen';
import SetupScreen from '../screens/SetupScreen';
import DialingScreen from '../screens/DialingScreen';
import ContactRingtoneScreen from '../screens/ContactRingtoneScreen';
import InCallScreen from '../screens/InCallScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ContactSetupScreen from '../screens/ContactSetupScreen';
import ContactDetailsScreen from '../screens/ContactDetailsScreen';
import EditContactScreen from '../screens/EditContactScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import RingtoneScreen from '../screens/RingtoneScreen';
import TermsScreen from '../screens/TermsScreen';
import PrivacyScreen from '../screens/PrivacyScreen';

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  Home: undefined;
  DialPad: undefined;
  Contacts: undefined;
  Setup: undefined;
  Settings: undefined;
  ContactSetup: undefined;
  ContactDetails: { contactId: string };
  EditContact: { contactId: string };
  EditProfile: undefined;
  Subscription: undefined;
  Ringtone: undefined;
  ContactRingtone: { contactId: string; contactName: string };
    IncomingCall: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
    plan?: string;
  };
  CallEnded: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
    plan?: string;
    duration: number;
    status: 'completed' | 'missed' | 'cancelled';
  };
  Terms: undefined;
  Privacy: undefined;
  Dialing: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
    plan?: string;
  };
  InCall: {
    personaKey: PersonaKey;
    situation: Situation;
    moodKey: MoodKey;
    callType: CallTypeKey;
    contactId?: string;
    voiceId?: string;
    contactName?: string;
    plan?: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Inner component — can safely use useTheme() since it's inside ThemeProvider
function Navigator({ initialRoute }: { initialRoute: keyof RootStackParamList }) {
  const T = useTheme();

  return (
    <>
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.navBg}
      />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: T.bg },
          }}
        >
          <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="SignUp" component={SignUpScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Home" component={HomeScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="DialPad" component={DialPadScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Contacts" component={ContactsScreen} options={{ animation: 'fade' }} />
          <Stack.Screen name="Setup" component={SetupScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Settings" component={SettingsScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ContactSetup" component={ContactSetupScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ContactDetails" component={ContactDetailsScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="EditContact" component={EditContactScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Ringtone" component={RingtoneScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="ContactRingtone" component={ContactRingtoneScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="IncomingCall" component={IncomingCallScreen} options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="CallEnded" component={CallEndedScreen} options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="Terms" component={TermsScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Dialing" component={DialingScreen} options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="InCall" component={InCallScreen} options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

// Outer component — handles auth state only, no theme dependency
export default function AppNavigator() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    async function init() {
      const onboarded = await AsyncStorage.getItem('onboarding_complete');
      setOnboardingComplete(onboarded === 'true');
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
    }
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => { setSession(session); }
    );
    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  const initialRoute: keyof RootStackParamList = !onboardingComplete
    ? 'Onboarding'
    : session
      ? 'Home'
      : 'Login';

  return <Navigator initialRoute={initialRoute} />;
}