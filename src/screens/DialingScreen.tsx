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

  const ring1 = useRef(new Animated.Value(1)).current;
  const ring2 = useRef(new Animated.Value(1)).current;
  const ring3 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0.6)).current;
  const opacity2 = useRef(new Animated.Value(0.4)).current;
  const opacity3 = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const pulse = (scale: Animated.Value, opacity: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1.5, duration: 1200, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: 1200, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.6, duration: 0, useNativeDriver: true }),
          ]),
        ])
      );

    const a1 = pulse(ring1, opacity1, 0);
    const a2 = pulse(ring2, opacity2, 400);
    const a3 = pulse(ring3, opacity3, 800);
    a1.start(); a2.start(); a3.start();

    const timer = setTimeout(() => {
      navigation.replace('InCall', {
        personaKey, situation, moodKey, callType,
        contactId, voiceId, contactName, plan,
      });
    }, 3000);

    return () => {
      clearTimeout(timer);
      a1.stop(); a2.stop(); a3.stop();
    };
  }, []);

  const handleEndCall = () => navigation.navigate('Home');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" />

      {/* Status */}
      <View style={styles.statusRow}>
        <View style={styles.statusDot} />
        <Text style={styles.statusText}>Calling...</Text>
      </View>

      {/* Avatar with rings */}
      <View style={styles.avatarSection}>
        <View style={styles.ringsWrapper}>
          {[ring3, ring2, ring1].map((ring, i) => (
            <Animated.View
              key={i}
              style={[
                styles.ring,
                {
                  backgroundColor: avatarColor,
                  transform: [{ scale: ring }],
                  opacity: [opacity3, opacity2, opacity1][i],
                  width: rw(130),
                  height: rw(130),
                  borderRadius: rw(65),
                },
              ]}
            />
          ))}
          <View style={[styles.avatar, { backgroundColor: avatarColor, width: rw(130), height: rw(130), borderRadius: rw(65) }]}>
            <Text style={styles.avatarText}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.contactName} numberOfLines={1}>
          {contactName || persona.name}
        </Text>
        <Text style={styles.contactSub} numberOfLines={1}>
          {persona.label} · {situation.label}
        </Text>
      </View>

      {/* Controls */}
      <View style={styles.controlsSection}>
        <View style={styles.controlRow}>
          <TouchableOpacity style={styles.controlBtn} activeOpacity={0.7}>
            <Text style={styles.controlIcon}>⌨️</Text>
            <Text style={styles.controlLabel}>Keypad</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} activeOpacity={0.7}>
            <Text style={styles.controlIcon}>🎙️</Text>
            <Text style={styles.controlLabel}>Mute</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} activeOpacity={0.7}>
            <Text style={styles.controlIcon}>🔊</Text>
            <Text style={styles.controlLabel}>Speaker</Text>
          </TouchableOpacity>
        </View>

        {/* End Call */}
        <TouchableOpacity
          style={styles.endCallBtn}
          onPress={handleEndCall}
          activeOpacity={0.85}
        >
          <Text style={styles.endCallIcon}>📵</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F1E',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: SPACING.xl,
    gap: SPACING.sm,
  },
  statusDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#00C853',
  },
  statusText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: FONT.md,
    fontWeight: '400',
  },
  avatarSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  ringsWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  ring: {
    position: 'absolute',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: rw(52),
    fontWeight: '300',
  },
  contactName: {
    fontSize: FONT.xxxl,
    fontWeight: '300',
    color: '#FFFFFF',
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
    justifyContent: 'space-between',
    width: '100%',
    gap: SPACING.lg,
  },
  controlBtn: {
    flex: 1,
    height: rw(72),
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  controlIcon: { fontSize: FONT.xl },
  controlLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: FONT.xs,
  },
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