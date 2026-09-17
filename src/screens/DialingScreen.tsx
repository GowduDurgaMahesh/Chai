import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import { useRingtone } from '../hooks/useRingtone';

type DialingRouteProp = RouteProp<RootStackParamList, 'Dialing'>;

export default function DialingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<DialingRouteProp>();
  const {
    personaKey, situation, moodKey, callType,
    contactId, voiceId, contactName, plan,
  } = route.params;

  const persona = PERSONAS[personaKey];
  const T = useTheme();
  const avatarColor = getAvatarColor(contactName || persona.name);

  const ringtone = useRingtone({ autoPlay: true, loop: true, volume: 1.0, contactId });

  // 3 pulse rings
  const rings = [
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.35)).current },
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.22)).current },
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.12)).current },
  ];

  useEffect(() => {
    const anims = rings.map(({ scale, opacity }, i) => {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.delay(i * 400),
          Animated.parallel([
            Animated.timing(scale,   { toValue: 1.6,  duration: 1400, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0,    duration: 1400, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale,   { toValue: 1,    duration: 0, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: [0.35, 0.22, 0.12][i], duration: 0, useNativeDriver: true }),
          ]),
        ])
      );
      anim.start();
      return anim;
    });

    const timer = setTimeout(() => {
      navigation.replace('InCall', {
        personaKey, situation, moodKey, callType,
        contactId, voiceId, contactName, plan,
      });
    }, 3000);

    return () => {
      clearTimeout(timer);
      anims.forEach(a => a.stop());
    };
  }, []);

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.callBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.callBg}
      />

      {/* Status row */}
      <View style={S.statusRow}>
        <View style={[S.statusDot, { backgroundColor: T.callStatusDot }]} />
        <Text style={[S.statusText, { color: T.callTextMuted }]}>Calling...</Text>
      </View>

      {/* Avatar + rings */}
      <View style={S.centerSection}>
        <View style={S.ringContainer}>
          {rings.map(({ scale, opacity }, i) => (
            <Animated.View
              key={i}
              style={[
                S.ring,
                { backgroundColor: avatarColor },
                { transform: [{ scale }], opacity },
              ]}
            />
          ))}
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            <Text style={S.avatarText}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={[S.contactName, { color: T.callText }]} numberOfLines={1}>
          {contactName || persona.name}
        </Text>
        <Text style={[S.contactSub, { color: T.callTextMuted }]} numberOfLines={1}>
          {persona.label} · {situation.label}
        </Text>
      </View>

      {/* Controls */}
      <View style={S.controlsSection}>
        <View style={S.controlRow}>
          <TouchableOpacity
            style={[S.controlBtn, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}
            activeOpacity={0.7}
          >
            <Icon name={ICONS.mic} size={22} color={T.callTextSub} />
            <Text style={[S.controlLabel, { color: T.callTextMuted }]}>Mute</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[S.controlBtn, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}
            activeOpacity={0.7}
          >
            <Icon name={ICONS.speaker} size={22} color={T.callTextSub} />
            <Text style={[S.controlLabel, { color: T.callTextMuted }]}>Speaker</Text>
          </TouchableOpacity>
        </View>

        {/* End call */}
        <TouchableOpacity
          style={S.endCallBtn}
          onPress={() => navigation.navigate('Home')}
          activeOpacity={0.85}
          accessibilityLabel="End call"
          accessibilityRole="button"
        >
          <Icon
            name={ICONS.callEnd}
            size={26}
            color="#FFF"
            style={{ transform: [{ rotate: '135deg' }] }}
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const AVATAR_SIZE = rw(120);

const S = StyleSheet.create({
  container: { flex: 1 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  statusDot: { width: rs(8), height: rs(8), borderRadius: rs(4) },
  statusText: { fontSize: FONT.md },
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  ringContainer: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  ring: {
    position: 'absolute',
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  avatarText: { color: '#FFF', fontSize: rw(48), fontWeight: '300' },
  contactName: {
    fontSize: FONT.xxxl,
    fontWeight: '300',
    letterSpacing: -0.3,
    textAlign: 'center',
    paddingHorizontal: SPACING.xl,
  },
  contactSub: {
    fontSize: FONT.sm,
    textAlign: 'center',
    paddingHorizontal: SPACING.xxxl,
  },
  controlsSection: {
    paddingHorizontal: SPACING.xxl,
    paddingBottom: SPACING.xxl,
    gap: SPACING.xl,
    alignItems: 'center',
  },
  controlRow: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  controlBtn: {
    width: rw(100),
    height: rw(72),
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  controlLabel: { fontSize: FONT.xs },
  endCallBtn: {
    width: rw(68),
    height: rw(68),
    borderRadius: rw(34),
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
});