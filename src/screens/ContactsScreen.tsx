import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useNavigation,
  useRoute,
  RouteProp,
} from '@react-navigation/native';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';
import {
  SPACING,
  FONT,
  rw,
  rs,
} from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import { useRingtone } from '../hooks/useRingtone';

type DialingRouteProp = RouteProp<RootStackParamList, 'Dialing'>;

const { height: SH } = Dimensions.get('window');

export default function DialingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<DialingRouteProp>();

  const {
    personaKey,
    situation,
    moodKey,
    callType,
    contactId,
    voiceId,
    contactName,
    plan,
  } = route.params;

  const persona = PERSONAS[personaKey];

  const T = useTheme();

  const avatarColor = getAvatarColor(
    contactName || persona.name
  );

  const displayName = contactName || persona.name;

  // Play ringtone while dialing
  useRingtone({
    autoPlay: true,
    loop: true,
    volume: 1.0,
    contactId,
  });

  // Animated expanding rings
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;

  // Calling status dot animation
  const statusDotAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const createRingAnim = (
      anim: Animated.Value,
      delay: number
    ) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),

          Animated.timing(anim, {
            toValue: 1,
            duration: 1600,
            useNativeDriver: true,
          }),

          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const r1 = createRingAnim(ring1, 0);
    const r2 = createRingAnim(ring2, 500);
    const r3 = createRingAnim(ring3, 1000);

    const dotPulse = Animated.loop(
      Animated.sequence([
        Animated.timing(statusDotAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),

        Animated.timing(statusDotAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    );

    r1.start();
    r2.start();
    r3.start();
    dotPulse.start();

    // Automatically move to active call
    // after the dialing animation
    const timer = setTimeout(() => {
      navigation.replace('InCall', {
        personaKey,
        situation,
        moodKey,
        callType,
        contactId,
        voiceId,
        contactName,
        plan,
      });
    }, 3200);

    return () => {
      clearTimeout(timer);

      r1.stop();
      r2.stop();
      r3.stop();
      dotPulse.stop();
    };
  }, []);

  const AVATAR = rw(112);

  const RING_BASE = AVATAR + rw(24);

  const makeRingStyle = (
    anim: Animated.Value,
    multiplier: number
  ) => {
    const ringSize =
      RING_BASE + rw(multiplier * 28);

    return {
      position: 'absolute' as const,

      width: ringSize,
      height: ringSize,

      borderRadius: ringSize / 2,

      backgroundColor: avatarColor,

      opacity: anim.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: [0, 0.18, 0],
      }),

      transform: [
        {
          scale: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.85, 1.1],
          }),
        },
      ],
    };
  };

  return (
    <SafeAreaView
      style={[
        S.container,
        {
          backgroundColor: T.callBg,
        },
      ]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={
          T.isDark
            ? 'light-content'
            : 'dark-content'
        }
        backgroundColor={T.callBg}
      />

      {/* Top status */}
      <View style={S.statusBar}>
        <Animated.View
          style={[
            S.statusDot,
            {
              backgroundColor: T.answerGreen,
              opacity: statusDotAnim,
            },
          ]}
        />

        <Text
          style={[
            S.statusText,
            {
              color: T.callTextMuted,
            },
          ]}
        >
          Calling
        </Text>
      </View>

      {/* Contact identity */}
      <View style={S.identitySection}>
        {/* Expanding rings behind avatar */}
        <View
          style={[
            S.ringWrapper,
            {
              width: RING_BASE + rw(84),
              height: RING_BASE + rw(84),
            },
          ]}
        >
          <Animated.View
            style={makeRingStyle(ring3, 3)}
          />

          <Animated.View
            style={makeRingStyle(ring2, 2)}
          />

          <Animated.View
            style={makeRingStyle(ring1, 1)}
          />

          {/* Avatar */}
          <View
            style={[
              S.avatar,
              {
                width: AVATAR,
                height: AVATAR,
                borderRadius: AVATAR / 2,
                backgroundColor: avatarColor,
              },
            ]}
          >
            <Text style={S.avatarInitial}>
              {displayName
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Contact name */}
        <Text
          style={[
            S.contactName,
            {
              color: T.callText,
            },
          ]}
          numberOfLines={1}
        >
          {displayName}
        </Text>

        {/* Persona */}
        <Text
          style={[
            S.contactSub,
            {
              color: T.callTextMuted,
            },
          ]}
          numberOfLines={1}
        >
          {persona.label}
        </Text>
      </View>

      {/* Controls */}
      <View style={S.controlsSection}>
        {/* Secondary controls */}
        <View style={S.controlRow}>
          {/* Mute */}
          <View style={S.controlItem}>
            <View
              style={[
                S.controlBtn,
                {
                  backgroundColor: T.callSurface,
                  borderColor: T.callControlBorder,
                },
              ]}
            >
              <Icon
                name={ICONS.mic}
                size={22}
                color={T.callTextMuted}
              />
            </View>

            <Text
              style={[
                S.controlLabel,
                {
                  color: T.callTextMuted,
                },
              ]}
            >
              Mute
            </Text>
          </View>

          {/* Speaker */}
          <View style={S.controlItem}>
            <View
              style={[
                S.controlBtn,
                {
                  backgroundColor: T.callSurface,
                  borderColor: T.callControlBorder,
                },
              ]}
            >
              <Icon
                name={ICONS.speaker}
                size={22}
                color={T.callTextMuted}
              />
            </View>

            <Text
              style={[
                S.controlLabel,
                {
                  color: T.callTextMuted,
                },
              ]}
            >
              Speaker
            </Text>
          </View>

          {/* Keypad */}
          <View style={S.controlItem}>
            <View
              style={[
                S.controlBtn,
                {
                  backgroundColor: T.callSurface,
                  borderColor: T.callControlBorder,
                },
              ]}
            >
              <Icon
                name={ICONS.keypad}
                size={22}
                color={T.callTextMuted}
              />
            </View>

            <Text
              style={[
                S.controlLabel,
                {
                  color: T.callTextMuted,
                },
              ]}
            >
              Keypad
            </Text>
          </View>
        </View>

        {/* End call */}
        <View style={S.endCallRow}>
          <TouchableOpacity
            style={S.endCallBtn}
            onPress={() =>
              navigation.navigate('Home')
            }
            activeOpacity={0.85}
            accessibilityLabel="End call"
            accessibilityRole="button"
          >
            <Icon
              name={ICONS.callEnd}
              size={28}
              color="#FFF"
              style={{
                transform: [
                  {
                    rotate: '135deg',
                  },
                ],
              }}
            />
          </TouchableOpacity>

          <Text
            style={[
              S.endCallLabel,
              {
                color: T.callTextMuted,
              },
            ]}
          >
            End
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Status
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,

    gap: SPACING.sm,
  },

  statusDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
  },

  statusText: {
    fontSize: FONT.md,
    fontWeight: '500',
  },

  // Identity
  identitySection: {
    flex: 1,

    alignItems: 'center',
    justifyContent: 'center',

    gap: SPACING.md,

    paddingHorizontal: SPACING.xl,
  },

  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',

    marginBottom: SPACING.lg,
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',

    elevation: 8,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },

  avatarInitial: {
    color: '#FFF',

    fontSize: rw(44),
    fontWeight: '300',
  },

  contactName: {
    fontSize: FONT.xxxl,
    fontWeight: '300',

    letterSpacing: -0.3,

    textAlign: 'center',
  },

  contactSub: {
    fontSize: FONT.sm,

    textAlign: 'center',
  },

  // Controls
  controlsSection: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl,

    gap: SPACING.xxl,
  },

  controlRow: {
    flexDirection: 'row',

    justifyContent: 'space-around',
  },

  controlItem: {
    alignItems: 'center',

    gap: SPACING.sm,

    width: rw(80),
  },

  controlBtn: {
    width: rw(62),
    height: rw(62),

    borderRadius: rw(31),

    borderWidth: 1,

    alignItems: 'center',
    justifyContent: 'center',
  },

  controlLabel: {
    fontSize: FONT.xs,
    fontWeight: '500',
  },

  endCallRow: {
    alignItems: 'center',

    gap: SPACING.sm,
  },

  endCallBtn: {
    width: rw(72),
    height: rw(72),

    borderRadius: rw(36),

    backgroundColor: '#EF4444',

    alignItems: 'center',
    justifyContent: 'center',

    elevation: 6,

    shadowColor: '#EF4444',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },

  endCallLabel: {
    fontSize: FONT.xs,
    fontWeight: '500',
  },
});