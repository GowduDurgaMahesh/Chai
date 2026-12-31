import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useNavigation,
  useRoute,
  RouteProp,
} from '@react-navigation/native';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS, getPersonaLabel } from '../constants/callConfig';
import {
  SPACING,
  FONT,
  RADIUS,
  TOUCH,
  rw,
  rs,
} from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import SafetyNoticeCard from '../components/SafetyNoticeCard';
import { getCallSafetyNotice } from '../services/safety';
import { useStrings } from '../localization/LocalizationContext';

type CallEndedRoute = RouteProp<
  RootStackParamList,
  'CallEnded'
>;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  return `${pad(m)}:${pad(s)}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CallEndedScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<CallEndedRoute>();

  const {
    personaKey,
    callType,
    contactName,
    connectionId,
    callId,
    moodKey,
    situation,
    plan,
    duration,
    status,
    endedAt,
  } = route.params;

  const persona = PERSONAS[personaKey];

  const T = useTheme();
  const t = useStrings();

  const [hasSafetyNotice, setHasSafetyNotice] = useState(false);

  const avatarColor = getAvatarColor(
    contactName || persona.name
  );

  const displayName =
    contactName || persona.name;

  const AVATAR = rw(80);

  const fadeAnim = useRef(
    new Animated.Value(0)
  ).current;

  const scaleAnim = useRef(
    new Animated.Value(0.9)
  ).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),

      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!callId) return;
    let active = true;
    getCallSafetyNotice(callId)
      .then(notice => { if (active) setHasSafetyNotice(!!notice); })
      .catch(() => {});
    return () => { active = false; };
  }, [callId]);

  const isUnanswered =
    status === 'missed' || status === 'rejected' ||
    status === 'failed' || status === 'cancelled';

  const statusLabel =
    status === 'missed' ? t.missedCallLabel
      : status === 'rejected' ? t.rejectedCallLabel
        : status === 'failed' ? t.failedCallLabel
          : status === 'cancelled' ? t.cancelledCallLabel
            : t.callEndedTitle;

  const endedDate = endedAt ? new Date(endedAt) : null;
  const endTime = endedDate && !isNaN(endedDate.getTime()) ? formatTime(endedDate) : null;

  const handleCallAgain = () => {
    navigation.replace('Dialing', {
      personaKey,
      situation,
      moodKey,
      callType,
      connectionId,
      contactName,
      plan,
    });
  };

  const handleGoHome = () => {
    navigation.navigate('Home');
  };

  return (
    <SafeAreaView
      style={[
        S.container,
        {
          backgroundColor: T.bg,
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
        backgroundColor={T.bg}
      />

      <Animated.View
        style={[
          S.inner,
          {
            opacity: fadeAnim,
            transform: [
              {
                scale: scaleAnim,
              },
            ],
          },
        ]}
      >
        {/* ── Status icon ── */}
        <View style={S.statusSection}>
          <View
            style={[
              S.statusIconBox,
              {
                backgroundColor: isUnanswered
                  ? T.endRed + '12'
                  : T.answerGreen + '12',
              },
            ]}
          >
            <Icon
              name={
                isUnanswered
                  ? ICONS.callMissed
                  : ICONS.call
              }
              size={28}
              color={
                isUnanswered
                  ? T.endRed
                  : T.answerGreen
              }
            />
          </View>

          <Text
            style={[
              S.statusLabel,
              {
                color: isUnanswered
                  ? T.endRed
                  : T.answerGreen,
              },
            ]}
          >
            {statusLabel}
          </Text>
        </View>

        {/* ── Contact card ── */}
        <View
          style={[
            S.contactCard,
            {
              backgroundColor: T.navBg,
              borderColor: T.divider,
            },
          ]}
        >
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

          <View style={S.contactInfo}>
            <Text
              style={[
                S.contactName,
                {
                  color: T.textPrimary,
                },
              ]}
              numberOfLines={1}
            >
              {displayName}
            </Text>

            <Text
              style={[
                S.contactSub,
                {
                  color: T.textSecondary,
                },
              ]}
              numberOfLines={1}
            >
              {getPersonaLabel(personaKey, t)}
            </Text>
          </View>
        </View>

        {/* ── Call summary ── */}
        <View
          style={[
            S.summaryCard,
            {
              backgroundColor: T.navBg,
              borderColor: T.divider,
            },
          ]}
        >
          {/* Duration */}
          <View
            style={[
              S.summaryRow,
              S.summaryRowBorder,
              {
                borderBottomColor: T.divider,
              },
            ]}
          >
            <View style={S.summaryLeft}>
              <Icon
                name={ICONS.time}
                size={16}
                color={T.textMuted}
              />

              <Text
                style={[
                  S.summaryLabel,
                  {
                    color: T.textSecondary,
                  },
                ]}
              >
                {t.durationLabel}
              </Text>
            </View>

            <Text
              style={[
                S.summaryValue,
                {
                  color: T.textPrimary,
                },
              ]}
            >
              {duration > 0
                ? formatDuration(duration)
                : '—'}
            </Text>
          </View>

          {/* Type */}
          <View
            style={[
              S.summaryRow,
              S.summaryRowBorder,
              {
                borderBottomColor: T.divider,
              },
            ]}
          >
            <View style={S.summaryLeft}>
              <Icon
                name={ICONS.callOutgoing}
                size={16}
                color={T.textMuted}
              />

              <Text
                style={[
                  S.summaryLabel,
                  {
                    color: T.textSecondary,
                  },
                ]}
              >
                {t.callTypeLabel}
              </Text>
            </View>

            <Text
              style={[
                S.summaryValue,
                {
                  color: T.textPrimary,
                },
              ]}
            >
              {callType === 'listen'
                ? t.listenMode
                : t.twoWayCall}
            </Text>
          </View>

          {/* Ended at */}
          <View style={S.summaryRow}>
            <View style={S.summaryLeft}>
              <Icon
                name={ICONS.info}
                size={16}
                color={T.textMuted}
              />

              <Text
                style={[
                  S.summaryLabel,
                  {
                    color: T.textSecondary,
                  },
                ]}
              >
                {t.endedAtLabel}
              </Text>
            </View>

            <Text
              style={[
                S.summaryValue,
                {
                  color: T.textPrimary,
                },
              ]}
            >
              {endTime ?? '—'}
            </Text>
          </View>
        </View>

        {/* ── Safety notice (both participants) ── */}
        {hasSafetyNotice ? <SafetyNoticeCard /> : null}

        {/* ── Actions ── */}
        <View style={S.actionsSection}>
          {/* Call Again */}
          <TouchableOpacity
            style={[
              S.primaryBtn,
              {
                backgroundColor: T.answerGreen,
              },
            ]}
            onPress={handleCallAgain}
            activeOpacity={0.85}
            accessibilityLabel={`${t.callAgain}: ${displayName}`}
            accessibilityRole="button"
          >
            <Icon
              name={ICONS.call}
              size={18}
              color="#FFF"
            />

            <Text style={S.primaryBtnText}>
              {t.callAgain}
            </Text>
          </TouchableOpacity>

          {/* Home */}
          <TouchableOpacity
            style={[
              S.secondaryBtn,
              {
                borderColor: T.divider,
                backgroundColor: T.surface,
              },
            ]}
            onPress={handleGoHome}
            activeOpacity={0.8}
            accessibilityLabel={t.home}
            accessibilityRole="button"
          >
            <Icon
              name={ICONS.home}
              size={18}
              color={T.textSecondary}
            />

            <Text
              style={[
                S.secondaryBtnText,
                {
                  color: T.textSecondary,
                },
              ]}
            >
              {t.home}
            </Text>
          </TouchableOpacity>

          {/* View connection if applicable */}
          {connectionId && (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate(
                  'ContactDetails',
                  {
                    connectionId,
                  }
                )
              }
              style={S.linkBtn}
              hitSlop={{
                top: 8,
                bottom: 8,
                left: 8,
                right: 8,
              }}
              accessibilityRole="button"
              accessibilityLabel={t.viewContact}
            >
              <Text
                style={[
                  S.linkBtnText,
                  {
                    color: T.blue,
                  },
                ]}
              >
                {t.viewContact}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
  },

  inner: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxxl,
    gap: SPACING.xl,
  },

  // ── Status ──
  statusSection: {
    alignItems: 'center',
    gap: SPACING.sm,
  },

  statusIconBox: {
    width: rw(64),
    height: rw(64),
    borderRadius: rw(32),
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusLabel: {
    fontSize: FONT.xl,
    fontWeight: '600',
    letterSpacing: -0.2,
  },

  // ── Contact ──
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',

    gap: SPACING.md,

    padding: SPACING.lg,

    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',

    flexShrink: 0,
  },

  avatarInitial: {
    color: '#FFF',
    fontSize: FONT.xxl,
    fontWeight: '300',
  },

  contactInfo: {
    flex: 1,
    minWidth: 0,
  },

  contactName: {
    fontSize: FONT.xl,
    fontWeight: '500',
    letterSpacing: -0.2,
  },

  contactSub: {
    fontSize: FONT.sm,
    marginTop: rs(2),
  },

  // ── Summary ──
  summaryCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,

    minHeight: TOUCH.md,

    gap: SPACING.md,
  },

  summaryRowBorder: {
    borderBottomWidth: 1,
  },

  summaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },

  summaryLabel: {
    fontSize: FONT.sm,
  },

  summaryValue: {
    fontSize: FONT.sm,
    fontWeight: '500',
  },

  // ── Actions ──
  actionsSection: {
    gap: SPACING.md,
  },

  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    gap: SPACING.sm,

    height: TOUCH.lg,

    borderRadius: RADIUS.pill,

    elevation: 4,

    shadowColor: '#16A34A',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },

  primaryBtnText: {
    color: '#FFF',
    fontSize: FONT.md,
    fontWeight: '600',
  },

  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    gap: SPACING.sm,

    height: TOUCH.lg,

    borderRadius: RADIUS.pill,

    borderWidth: 1.5,
  },

  secondaryBtnText: {
    fontSize: FONT.md,
    fontWeight: '500',
  },

  linkBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },

  linkBtnText: {
    fontSize: FONT.sm,
    fontWeight: '500',
  },
});