import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS, getPersonaLabel } from '../constants/callConfig';
import { SPACING, FONT, RADIUS, TOUCH, SCREEN_W, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import { useRingtone } from '../hooks/useRingtone';
import { startConnectionCall, endConnectionCall } from '../services/connections';
import { useConnectionStrings, callErrorMessage } from '../localization/connectionStrings';
import { useStrings } from '../localization/LocalizationContext';

type DialingRouteProp = RouteProp<RootStackParamList, 'Dialing'>;

const AVATAR = Math.min(rw(112), SCREEN_W * 0.30);
const END_BTN = Math.min(rw(68), SCREEN_W * 0.18);
const CTRL_BTN = Math.min(rw(60), SCREEN_W * 0.15);

export default function DialingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<DialingRouteProp>();
  const t = useStrings();
  const c = useConnectionStrings();
  const {
    personaKey, situation, moodKey, callType,
    connectionId, contactName, plan,
  } = route.params;

  const persona = PERSONAS[personaKey];
  const T = useTheme();
  const avatarColor = getAvatarColor(contactName || persona.name);
  const displayName = contactName || persona.name;

  const ringtone = useRingtone({ autoPlay: true, loop: true, volume: 1.0, contactId: connectionId });
  const callIdRef = useRef<string | null>(null);
  const cancelledRef = useRef(false);
  const startedRef = useRef(false);
  const [starting, setStarting] = useState(true);

  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const statusDotAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const createRingAnim = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 1600, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );

    const r1 = createRingAnim(ring1, 0);
    const r2 = createRingAnim(ring2, 500);
    const r3 = createRingAnim(ring3, 1000);
    const dotPulse = Animated.loop(
      Animated.sequence([
        Animated.timing(statusDotAnim, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(statusDotAnim, { toValue: 1,   duration: 600, useNativeDriver: true }),
      ])
    );

    r1.start(); r2.start(); r3.start(); dotPulse.start();

    return () => {
      r1.stop(); r2.stop(); r3.stop(); dotPulse.stop();
    };
  }, []);

  // Start the call on the server first. The database checks the connection,
  // the plan limit and the voice permission before it creates the call.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    async function start() {
      if (startedRef.current) return;
      startedRef.current = true;
      try {
        const callId = await startConnectionCall(connectionId);
        callIdRef.current = callId;
        if (!active) return;
        if (cancelledRef.current) {
          await endConnectionCall(callId, 'cancelled').catch(() => {});
          return;
        }
        setStarting(false);
        timer = setTimeout(() => {
          if (!active || cancelledRef.current) return;
          navigation.replace('InCall', {
            personaKey, situation, moodKey, callType,
            connectionId, contactName, plan, callId,
          });
        }, 3200);
      } catch (err: any) {
        if (!active) return;
        await ringtone.stop();
        Alert.alert(c.newCallTitle, callErrorMessage(err?.code, c), [
          { text: t.ok, onPress: () => navigation.goBack() },
        ]);
      }
    }

    start();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleEndDuringDialing = async () => {
    if (cancelledRef.current) return;
    cancelledRef.current = true;
    await ringtone.stop();
    if (callIdRef.current) {
      try {
        await endConnectionCall(callIdRef.current, 'cancelled');
      } catch (err) {
        console.log('[Dialing] End cancelled call error:', err);
      }
    }
    navigation.navigate('Home');
  };

  const makeRingStyle = (anim: Animated.Value, multiplier: number) => {
    const size = Math.min(AVATAR + rw(multiplier * 24), SCREEN_W * 0.80);
    return {
      position: 'absolute' as const,
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: avatarColor,
      opacity: anim.interpolate({
        inputRange: [0, 0.3, 1], outputRange: [0, 0.16, 0],
      }),
      transform: [{
        scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.1] }),
      }],
    };
  };

  const RING_WRAP = Math.min(AVATAR + rw(84), SCREEN_W * 0.84);

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.callBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.callBg}
      />

      {/* Status */}
      <View style={S.statusBar}>
        <Animated.View style={[
          S.statusDot,
          { backgroundColor: T.answerGreen, opacity: statusDotAnim },
        ]} />
        <Text style={[S.statusText, { color: T.callTextMuted }]}>
          {starting ? c.callStatusInitiated : c.callStatusConnecting}
        </Text>
      </View>

      {/* Identity */}
      <View style={S.identitySection}>
        <View style={[S.ringWrapper, { width: RING_WRAP, height: RING_WRAP }]}>
          <Animated.View style={makeRingStyle(ring3, 3)} />
          <Animated.View style={makeRingStyle(ring2, 2)} />
          <Animated.View style={makeRingStyle(ring1, 1)} />
          <View style={[S.avatar, {
            width: AVATAR, height: AVATAR,
            borderRadius: AVATAR / 2,
            backgroundColor: avatarColor,
          }]}>
            <Text style={[S.avatarInitial, { fontSize: AVATAR * 0.38 }]}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
        <Text
          style={[S.contactName, { color: T.callText }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {displayName}
        </Text>
        <Text style={[S.contactSub, { color: T.callTextMuted }]} numberOfLines={1}>
          {getPersonaLabel(personaKey, t)}
        </Text>
      </View>

      {/* Controls */}
      <View style={S.controlsSection}>
        <View style={S.controlRow}>
          {[
            { icon: ICONS.mic,     label: t.muteLabel },
            { icon: ICONS.speaker, label: t.speakerLabel },
            { icon: ICONS.keypad,  label: t.keypadLabel },
          ].map(item => (
            <View key={item.label} style={S.controlItem}>
              <View style={[S.controlBtn, {
                backgroundColor: T.callSurface,
                borderColor: T.callControlBorder,
              }]}>
                <Icon name={item.icon} size={rs(20)} color={T.callTextMuted} />
              </View>
              <Text style={[S.controlLabel, { color: T.callTextMuted }]}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={S.endCallRow}>
          <TouchableOpacity
            style={[S.endCallBtn, { backgroundColor: T.endRed, shadowColor: T.endRed }]}
            onPress={handleEndDuringDialing}
            activeOpacity={0.85}
            accessibilityLabel={t.endCallLabel}
            accessibilityRole="button"
          >
            <Icon
              name={ICONS.callEnd}
              size={rs(26)}
              color="#FFF"
              style={{ transform: [{ rotate: '135deg' }] }}
            />
          </TouchableOpacity>
          <Text style={[S.endCallLabel, { color: T.callTextMuted }]}>{t.endWord}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  statusBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingTop: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm,
  },
  statusDot: { width: rs(8), height: rs(8), borderRadius: rs(4) },
  statusText: { fontSize: FONT.md, fontWeight: '500' },
  identitySection: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    gap: SPACING.md, paddingHorizontal: SPACING.xl,
  },
  ringWrapper: { alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  avatar: {
    alignItems: 'center', justifyContent: 'center', elevation: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 16,
  },
  avatarInitial: { color: '#FFF', fontWeight: '300' },
  contactName: {
    fontSize: FONT.xxxl, fontWeight: '300', letterSpacing: -0.3,
    textAlign: 'center', width: '100%',
  },
  contactSub: { fontSize: FONT.sm, textAlign: 'center' },
  controlsSection: {
    paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xxl, gap: SPACING.xxl,
  },
  controlRow: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start',
  },
  controlItem: { alignItems: 'center', gap: SPACING.sm, flex: 1 },
  controlBtn: {
    width: CTRL_BTN, height: CTRL_BTN, borderRadius: CTRL_BTN / 2,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  controlLabel: { fontSize: FONT.xs, fontWeight: '500', textAlign: 'center' },
  endCallRow: { alignItems: 'center', gap: SPACING.sm },
  endCallBtn: {
    width: END_BTN, height: END_BTN, borderRadius: END_BTN / 2,
    alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12,
  },
  endCallLabel: { fontSize: FONT.xs, fontWeight: '500' },
});
