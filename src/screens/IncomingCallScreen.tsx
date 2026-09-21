import React, { useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';
import { SPACING, FONT, RADIUS, TOUCH, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import { useRingtone } from '../hooks/useRingtone';
import { saveCallHistory } from '../services/supabase';

type IncomingRoute = RouteProp<RootStackParamList, 'IncomingCall'>;

const { height: SH } = Dimensions.get('window');

export default function IncomingCallScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<IncomingRoute>();
  const {
    personaKey, situation, moodKey, callType,
    contactId, voiceId, contactName, plan,
  } = route.params;

  const persona = PERSONAS[personaKey];
  const T = useTheme();
  const avatarColor = getAvatarColor(contactName || persona.name);
  const displayName = contactName || persona.name;
  const AVATAR = rw(120);

  // Play ringtone while ringing
  const ringtone = useRingtone({ autoPlay: true, loop: true, contactId });

  // Avatar pulse animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;

  const slideUpAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(slideUpAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();

    // Ring animations
    const createRing = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 1600, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 0,    useNativeDriver: true }),
        ])
      );

    const r1 = createRing(ring1, 0);
    const r2 = createRing(ring2, 500);
    const r3 = createRing(ring3, 1000);

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ])
    );

    r1.start(); r2.start(); r3.start(); pulse.start();

    return () => { r1.stop(); r2.stop(); r3.stop(); pulse.stop(); };
  }, []);

  const handleAnswer = useCallback(async () => {
    await ringtone.stop();
    navigation.replace('InCall', {
      personaKey, situation, moodKey, callType,
      contactId, voiceId, contactName, plan,
    });
  }, [ringtone]);

  const handleDecline = useCallback(async () => {
    await ringtone.stop();
    // Save as missed call
    try {
      await saveCallHistory({
        persona: personaKey,
        mood: moodKey,
        situation: situation.label,
        call_type: callType,
        duration: 0,
        status: 'missed',
        contact_id: contactId,
        contact_name: contactName,
      });
    } catch { /* ignore */ }
    navigation.navigate('Home');
  }, [ringtone]);

  const makeRingStyle = (anim: Animated.Value, scale: number) => ({
    position: 'absolute' as const,
    width: AVATAR + rw(scale * 28),
    height: AVATAR + rw(scale * 28),
    borderRadius: (AVATAR + rw(scale * 28)) / 2,
    backgroundColor: avatarColor,
    opacity: anim.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.15, 0] }),
    transform: [{
      scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] }),
    }],
  });

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.callBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.callBg}
      />

      <Animated.View style={[S.inner, { opacity: fadeAnim, transform: [{ translateY: slideUpAnim }] }]}>

        {/* ── Top label ── */}
        <View style={S.topSection}>
          <Text style={[S.incomingLabel, { color: T.callTextMuted }]}>
            Incoming AI Call
          </Text>
          <Text style={[S.callerSubtitle, { color: T.callTextMuted }]}>
            {persona.label}
          </Text>
        </View>

        {/* ── Avatar + rings ── */}
        <View style={S.identitySection}>
          <Animated.View style={[S.pulse, { transform: [{ scale: pulseAnim }] }]}>
            <View style={[S.ringWrap, {
              width: AVATAR + rw(90),
              height: AVATAR + rw(90),
            }]}>
              <Animated.View style={makeRingStyle(ring3, 3)} />
              <Animated.View style={makeRingStyle(ring2, 2)} />
              <Animated.View style={makeRingStyle(ring1, 1)} />
              <View style={[S.avatar, {
                width: AVATAR,
                height: AVATAR,
                borderRadius: AVATAR / 2,
                backgroundColor: avatarColor,
              }]}>
                <Text style={S.avatarInitial}>
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>
          </Animated.View>

          <Text style={[S.callerName, { color: T.callText }]} numberOfLines={1}>
            {displayName}
          </Text>

          {/* Situation chip */}
          <View style={[S.situationChip, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}>
            <Text style={[S.situationText, { color: T.callTextSub }]} numberOfLines={1}>
              {situation.label}
            </Text>
          </View>
        </View>

        {/* ── Answer / Decline ── */}
        <View style={S.actionsSection}>
          {/* Decline */}
          <View style={S.actionItem}>
          <TouchableOpacity
            style={[S.declineBtn, { backgroundColor: T.endRed, shadowColor: T.endRed }]}
            onPress={handleDecline}
            activeOpacity={0.85}
            accessibilityLabel="Decline call"
            accessibilityRole="button"
          >
              <Icon
                name={ICONS.callEnd}
                size={28}
                color="#FFF"
                style={{ transform: [{ rotate: '135deg' }] }}
              />
            </TouchableOpacity>
            <Text style={[S.actionLabel, { color: T.callTextMuted }]}>Decline</Text>
          </View>

          {/* Answer */}
          <View style={S.actionItem}>
           <TouchableOpacity
            style={[S.answerBtn, { backgroundColor: T.answerGreen, shadowColor: T.answerGreen }]}
            onPress={handleAnswer}
            activeOpacity={0.85}
            accessibilityLabel="Answer call"
            accessibilityRole="button"
           >
              <Icon name={ICONS.call} size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={[S.actionLabel, { color: T.callTextMuted }]}>Answer</Text>
          </View>
        </View>

                {/* ── Quick actions ── */}
        <View style={[S.quickActions, { borderTopColor: T.callDivider }]}>
          <TouchableOpacity
            style={[S.quickBtn, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}
            onPress={async () => {
              await ringtone.stop();
            }}
            activeOpacity={0.7}
            accessibilityLabel="Silence ringtone"
          >
            <Icon name={ICONS.micOff} size={18} color={T.callTextSub} />
            <Text style={[S.quickLabel, { color: T.callTextMuted }]}>Silence</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[S.quickBtn, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}
            onPress={handleDecline}
            activeOpacity={0.7}
            accessibilityLabel="Decline call"
          >
            <Icon name={ICONS.callEnd} size={18} color={T.callTextSub} />
            <Text style={[S.quickLabel, { color: T.callTextMuted }]}>Decline</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, flexDirection: 'column' },
  topSection: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
    gap: rs(4),
  },
  incomingLabel: { fontSize: FONT.md, fontWeight: '600', letterSpacing: 0.2 },
  callerSubtitle: { fontSize: FONT.sm },
  identitySection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.xl,
  },
  pulse: { alignItems: 'center', justifyContent: 'center' },
  ringWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  avatarInitial: { color: '#FFF', fontSize: rw(46), fontWeight: '300' },
  callerName: {
    fontSize: FONT.display,
    fontWeight: '300',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  situationChip: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: rs(6),
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    maxWidth: '75%',
  },
  situationText: { fontSize: FONT.sm, textAlign: 'center' },
  actionsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.xxxl,
    paddingBottom: SPACING.xl,
    gap: SPACING.xl,
  },
  actionItem: { alignItems: 'center', gap: SPACING.md },
    declineBtn: {
    width: rw(76),
    height: rw(76),
    borderRadius: rw(38),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  answerBtn: {
    width: rw(76),
    height: rw(76),
    borderRadius: rw(38),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  actionLabel: { fontSize: FONT.sm, fontWeight: '500' },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.xl,
    borderTopWidth: 1,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  quickLabel: { fontSize: FONT.sm, fontWeight: '500' },
});