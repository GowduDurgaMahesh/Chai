import React, { useEffect, useState } from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { APP_SCHEME } from '../config/env';
import { PersonaKey, MoodKey, CallTypeKey, Situation } from '../constants/callConfig';
import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Screen imports ───────────────────────────────────────────────────────────
import OnboardingScreen      from '../screens/OnboardingScreen';
import LoginScreen           from '../screens/LoginScreen';
import SignUpScreen          from '../screens/SignUpScreen';
import ForgotPasswordScreen  from '../screens/ForgotPasswordScreen';
import HomeScreen            from '../screens/HomeScreen';
import ContactsScreen        from '../screens/ContactsScreen';
import SetupScreen           from '../screens/SetupScreen';
import DialingScreen         from '../screens/DialingScreen';
import InCallScreen          from '../screens/InCallScreen';
import SettingsScreen        from '../screens/SettingsScreen';
import ShareContactScreen    from '../screens/ShareContactScreen';
import ShareConnectScreen    from '../screens/ShareConnectScreen';
import ContactDetailsScreen  from '../screens/ContactDetailsScreen';
import ConnectionCallsScreen from '../screens/ConnectionCallsScreen';
import ConnectionSummariesScreen from '../screens/ConnectionSummariesScreen';
import EditProfileScreen     from '../screens/EditProfileScreen';
import MyVoiceScreen         from '../screens/MyVoiceScreen';
import SubscriptionScreen    from '../screens/SubscriptionScreen';
import RingtoneScreen        from '../screens/RingtoneScreen';
import ContactRingtoneScreen from '../screens/ContactRingtoneScreen';
import CallEndedScreen       from '../screens/CallEndedScreen';
import TermsScreen           from '../screens/TermsScreen';
import PrivacyScreen         from '../screens/PrivacyScreen';
import SafetyAlertsScreen    from '../screens/SafetyAlertsScreen';
import AccountBlockedScreen  from '../screens/AccountBlockedScreen';

// ─── Route param types ────────────────────────────────────────────────────────
export type RootStackParamList = {
  Onboarding:      undefined;
  // pendingToken lets a recipient finish the Share Contact flow after sign in.
  Login:           { pendingToken?: string } | undefined;
  SignUp:          { pendingToken?: string } | undefined;
  ForgotPassword:  undefined;
  Home:            undefined;
  Contacts:        undefined;
  Setup:           undefined;
  Settings:        undefined;
  ShareContact:    undefined;
  Connect:         { token?: string } | undefined;
  ContactDetails:  { connectionId: string };
  ConnectionCalls: { connectionId: string; contactName: string };
  ConnectionSummaries: { connectionId: string; contactName: string };
  EditProfile:     undefined;
  MyVoice:         undefined;
  Subscription:    undefined;
  Ringtone:        undefined;
  Terms:           undefined;
  Privacy:         undefined;
  SafetyAlerts:    undefined;
  ContactRingtone: { connectionId: string; contactName: string };
  Dialing: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    connectionId: string;
    contactName?: string;
    plan?:        string;
  };
  InCall: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    connectionId: string;
    contactName?: string;
    plan?:        string;
    callId:       string;
  };
  CallEnded: {
    personaKey:   PersonaKey;
    situation:    Situation;
    moodKey:      MoodKey;
    callType:     CallTypeKey;
    connectionId: string;
    contactName?: string;
    plan?:        string;
    duration:     number;
    status:       'completed' | 'missed' | 'rejected' | 'failed' | 'cancelled';
    endedAt?:     string | null;
    callId?:      string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Deep link: chai://connect?token=<64 hex chars>.
// The web handoff page (<backend>/share/<token>) opens this link.
// Only the Connect screen is mapped. Other links (auth callbacks) are ignored
// by the navigator and handled by the auth code.
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [`${APP_SCHEME}://`],
  config: {
    screens: {
      Connect: {
        path: 'connect',
        parse: { token: (value: string) => value },
      },
    },
  },
};

// ─── Navigator ────────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [accountBlocked, setAccountBlocked] = useState(false);
  const [accountChecked, setAccountChecked] = useState(false);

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

  // A permanently blocked account cannot use the normal app screens.
  useEffect(() => {
    let active = true;
    const uid = session?.user?.id;
    if (!uid) {
      setAccountBlocked(false);
      setAccountChecked(true);
      return () => { active = false; };
    }
    setAccountChecked(false);
    (async () => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('is_permanently_blocked')
          .eq('id', uid)
          .maybeSingle();
        if (!active) return;
        setAccountBlocked(!!data?.is_permanently_blocked);
      } catch {
        if (!active) return;
        setAccountBlocked(false);
      } finally {
        if (active) setAccountChecked(true);
      }
    })();
    return () => { active = false; };
  }, [session?.user?.id]);

  if (loading || !accountChecked) return null;
  if (session && accountBlocked) return <AccountBlockedScreen />;

  const getInitialRoute = (): keyof RootStackParamList => {
    if (!onboardingComplete) return 'Onboarding';
    if (session) return 'Home';
    return 'Login';
  };

  return (
    <NavigationContainer linking={linking}>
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
        <Stack.Screen name="Setup"          component={SetupScreen}          options={{ animation: 'slide_from_bottom' }} />

        {/* ── Connections ── */}
        <Stack.Screen name="ShareContact"   component={ShareContactScreen} />
        <Stack.Screen name="Connect"        component={ShareConnectScreen} />
        <Stack.Screen name="ContactDetails" component={ContactDetailsScreen} />
        <Stack.Screen name="ConnectionCalls" component={ConnectionCallsScreen} />
        <Stack.Screen name="ConnectionSummaries" component={ConnectionSummariesScreen} />
        <Stack.Screen name="ContactRingtone" component={ContactRingtoneScreen} />

        {/* ── Settings ── */}
        <Stack.Screen name="Settings"       component={SettingsScreen} />
        <Stack.Screen name="EditProfile"    component={EditProfileScreen} />
        <Stack.Screen name="MyVoice"        component={MyVoiceScreen} />
        <Stack.Screen name="Subscription"   component={SubscriptionScreen} />
        <Stack.Screen name="Ringtone"       component={RingtoneScreen} />
        <Stack.Screen name="Terms"          component={TermsScreen} />
        <Stack.Screen name="Privacy"        component={PrivacyScreen} />
        <Stack.Screen name="SafetyAlerts"   component={SafetyAlertsScreen} />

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
          name="CallEnded"
          component={CallEndedScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
