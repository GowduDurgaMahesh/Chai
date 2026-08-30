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

  // 3 pulse rings — each offset by 400ms
  const rings = [
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.5)).current },
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.35)).current },
    { scale: useRef(new Animated.Value(1)).current, opacity: useRef(new Animated.Value(0.2)).current },
  ];

  useEffect(() => {
    const anims = rings.map(({ scale, opacity }, i) => {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.delay(i * 400),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1.55, duration: 1200, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: 1200, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: i === 0 ? 0.5 : i === 1 ? 0.35 : 0.2, duration: 0, useNativeDriver: true }),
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
    <SafeAreaView style={S.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" />

      {/* Status */}
      <View style={S.statusRow}>
        <View style={S.statusDot} />
        <Text style={S.statusText}>Calling...</Text>
      </View>

      {/* Avatar with rings */}
      <View style={S.centerSection}>
        <View style={S.ringContainer}>
          {/* Rings render back to front */}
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
          {/* Avatar on top */}
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            <Text style={S.avatarText}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={S.contactName} numberOfLines={1}>
          {contactName || persona.name}
        </Text>
        <Text style={S.contactSub} numberOfLines={1}>
          {persona.label} · {situation.label}
        </Text>
      </View>

      {/* Controls — only mute/speaker shown (message/reminder hidden until functional) */}
      <View style={S.controlsSection}>
        <View style={S.controlRow}>
          <TouchableOpacity style={S.controlBtn} activeOpacity={0.7}>
            <Text style={S.controlIcon}>🎙️</Text>
            <Text style={S.controlLabel}>Mute</Text>
          </TouchableOpacity>
          <TouchableOpacity style={S.controlBtn} activeOpacity={0.7}>
            <Text style={S.controlIcon}>🔊</Text>
            <Text style={S.controlLabel}>Speaker</Text>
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
          <Text style={S.endCallIcon}>📵</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const AVATAR_SIZE = rw(130);

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0F1E' },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: SPACING.xl,
    gap: SPACING.sm,
  },
  statusDot: {
    width: rs(8), height: rs(8), borderRadius: rs(4),
    backgroundColor: '#00C853',
  },
  statusText: { color: 'rgba(255,255,255,0.7)', fontSize: FONT.md },
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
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
  },
  avatarText: { color: '#FFF', fontSize: rw(52), fontWeight: '300' },
  contactName: {
    fontSize: FONT.xxxl,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: -0.3,
    textAlign: 'center',
    paddingHorizontal: SPACING.xl,
  },
  contactSub: {
    fontSize: FONT.sm,
    color: 'rgba(255,255,255,0.45)',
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
    width: rw(90),
    height: rw(72),
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  controlIcon: { fontSize: FONT.xl },
  controlLabel: { color: 'rgba(255,255,255,0.5)', fontSize: FONT.xs },
  endCallBtn: {
    width: rw(72),
    height: rw(72),
    borderRadius: rw(36),
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  endCallIcon: { fontSize: FONT.xxl },
});