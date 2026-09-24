import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PersonaKey, MoodKey, CallTypeKey, Situation } from '../constants/callConfig';
import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Screen imports ───────────────────────────────────────────────────────────
import OnboardingScreen      from '../screens/OnboardingScreen';
import LoginScreen           from '../screens/LoginScreen';
import SignUpScreen          from '../screens/SignUpScreen';
import ForgotPasswordScreen  from '../screens/ForgotPasswordScreen';
import HomeScreen            from '../screens/HomeScreen';
import DialPadScreen         from '../screens/DialPadScreen';
import ContactsScreen        from '../screens/ContactsScreen';
import SetupScreen           from '../screens/SetupScreen';
import DialingScreen         from '../screens/DialingScreen';
import InCallScreen          from '../screens/InCallScreen';
import SettingsScreen        from '../screens/SettingsScreen';
import ContactSetupScreen    from '../screens/ContactSetupScreen';
import ContactDetailsScreen  from '../screens/ContactDetailsScreen';
import EditContactScreen     from '../screens/EditContactScreen';
import EditProfileScreen     from '../screens/EditProfileScreen';
import SubscriptionScreen    from '../screens/SubscriptionScreen';
import RingtoneScreen        from '../screens/RingtoneScreen';
import ContactRingtoneScreen from '../screens/ContactRingtoneScreen';
import IncomingCallScreen    from '../screens/IncomingCallScreen';
import CallEndedScreen       from '../screens/CallEndedScreen';
import TermsScreen           from '../screens/TermsScreen';
import PrivacyScreen         from '../screens/PrivacyScreen';

// ─── Route param types ────────────────────────────────────────────────────────
export type RootStackParamList = {
  Onboarding:      undefined;
  Login:           undefined;
  SignUp:          undefined;
  ForgotPassword:  undefined;
  Home:            undefined;
  DialPad:         undefined;
  Contacts:        undefined;
  Setup:           undefined;
  Settings:        undefined;
  ContactSetup:    undefined;
  ContactDetails:  { contactId: string };
  EditContact:     { contactId: string };
  EditProfile:     undefined;
  Subscription:    undefined;
  Ringtone:        undefined;
  Terms:           undefined;
  Privacy:         undefined;
  ContactRingtone: { contactId: string; contactName: string };
  Dialing: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    contactId?:   string;
    voiceId?:     string;
    contactName?: string;
    plan?:        string;
  };
  InCall: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    contactId?:   string;
    voiceId?:     string;
    contactName?: string;
    plan?:        string;
  };
  IncomingCall: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    contactId?:   string;
    voiceId?:     string;
    contactName?: string;
    plan?:        string;
  };
  CallEnded: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    contactId?:   string;
    voiceId?:     string;
    contactName?: string;
    plan?:        string;
    duration:     number;
    status:       'completed' | 'missed' | 'cancelled';
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// ─── Navigator ────────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const onboarded = await AsyncStorage.getItem('onboarding_complete');
        setOnboardingComplete(onboarded === 'true');
      } catch {
        setOnboardingComplete(false);
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
      } catch {
        setSession(null);
      }

      setLoading(false);
    }

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => { setSession(session); }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  const getInitialRoute = (): keyof RootStackParamList => {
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
          contentStyle: { backgroundColor: '#FFFFFF' },
          animation: 'slide_from_right',
        }}
      >
        {/* ── Auth ── */}
        <Stack.Screen name="Onboarding"     component={OnboardingScreen}     options={{ animation: 'fade' }} />
        <Stack.Screen name="Login"          component={LoginScreen}          options={{ animation: 'fade' }} />
        <Stack.Screen name="SignUp"         component={SignUpScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />

        {/* ── Main ── */}
        <Stack.Screen name="Home"           component={HomeScreen}           options={{ animation: 'fade' }} />
        <Stack.Screen name="Contacts"       component={ContactsScreen}       options={{ animation: 'fade' }} />
        <Stack.Screen name="DialPad"        component={DialPadScreen}        options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="Setup"          component={SetupScreen}          options={{ animation: 'slide_from_bottom' }} />

        {/* ── Contacts ── */}
        <Stack.Screen name="ContactSetup"   component={ContactSetupScreen} />
        <Stack.Screen name="ContactDetails" component={ContactDetailsScreen} />
        <Stack.Screen name="EditContact"    component={EditContactScreen} />
        <Stack.Screen name="ContactRingtone" component={ContactRingtoneScreen} />

        {/* ── Settings ── */}
        <Stack.Screen name="Settings"       component={SettingsScreen} />
        <Stack.Screen name="EditProfile"    component={EditProfileScreen} />
        <Stack.Screen name="Subscription"   component={SubscriptionScreen} />
        <Stack.Screen name="Ringtone"       component={RingtoneScreen} />
        <Stack.Screen name="Terms"          component={TermsScreen} />
        <Stack.Screen name="Privacy"        component={PrivacyScreen} />

        {/* ── Calling — gesture disabled to prevent accidental swipe ── */}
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
        <Stack.Screen
          name="IncomingCall"
          component={IncomingCallScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen
          name="CallEnded"
          component={CallEndedScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}