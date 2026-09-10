import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useAICall } from '../hooks/useAICall';
import { PERSONAS } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';

type InCallRouteProp = RouteProp<RootStackParamList, 'InCall'>;

const PLAN_LIMITS: Record<string, number> = {
  free:    5 * 60,
  pro:     15 * 60,
  premium: 30 * 60,
};

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ControlBtnProps {
  iconName: any;
  label: string;
  active?: boolean;
  onPress: () => void;
  disabled?: boolean;
  activeColor?: string;
}

function ControlBtn({ iconName, label, active, onPress, disabled, activeColor }: ControlBtnProps) {
  const T = useTheme();
  const bg = active
    ? (activeColor ? activeColor + '22' : T.callSurfaceActive)
    : T.callSurface;
  const iconColor = active
    ? (activeColor || T.answerGreen)
    : T.callTextSub;

  return (
    <TouchableOpacity
      style={[
        S.controlBtn,
        {
          backgroundColor: bg,
          borderColor: active
            ? (activeColor || T.answerGreen) + '40'
            : T.callControlBorder,
        },
        disabled && S.dimmed,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Icon name={iconName} size={22} color={iconColor} />
      <Text style={[S.controlLabel, { color: T.callTextMuted }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function InCallScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<InCallRouteProp>();
  const {
    personaKey, situation, moodKey, callType,
    contactId, voiceId, contactName, plan = 'free',
  } = route.params;

  const persona = PERSONAS[personaKey];
  const T = useTheme();
  const avatarColor = getAvatarColor(contactName || persona.name);

  const totalSeconds = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [timeExpired, setTimeExpired] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isFemaleVoice, setIsFemaleVoice] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  const {
    callState, startCall, endCall,
    startUserSpeaking, stopUserSpeaking,
  } = useAICall({
    personaKey, situation, moodKey, callType,
    contactId, voiceId, contactName,
    plan: plan as any,
  });

  useEffect(() => { startCall(); }, []);

  useEffect(() => {
    if (callState.phase === 'ended') {
      const t = setTimeout(() => navigation.navigate('Home'), 1200);
      return () => clearTimeout(t);
    }
  }, [callState.phase]);

  useEffect(() => {
    if (callState.phase === 'ended' || timeExpired) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeExpired(true);
          endCall();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [callState.phase, timeExpired]);

  useEffect(() => {
    if (callState.phase === 'ai_speaking') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.07, duration: 650, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 650, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => { pulse.stop(); pulseAnim.setValue(1); };
    }
  }, [callState.phase]);

  const isAISpeaking = callState.phase === 'ai_speaking';
  const isDialing    = callState.phase === 'dialing';
  const isEnded      = callState.phase === 'ended';

  // Timer color: red when < 60s remaining
  const timerIsWarning = timeLeft <= 60 && !timeExpired;

  const handleEndCall = useCallback(async () => {
    await endCall();
    navigation.navigate('Home');
  }, [endCall]);

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.callBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.callBg}
      />

      {/* ── Timer ── */}
      <View style={S.timerSection}>
        {timeExpired ? (
          <View style={[S.timerPill, { backgroundColor: T.endRed + '15' }]}>
            <Text style={[S.timerText, { color: T.endRed }]}>Time Expired</Text>
          </View>
        ) : (
          <View style={[
            S.timerPill,
            {
              backgroundColor: timerIsWarning
                ? T.endRed + '12'
                : T.callSurface,
              borderColor: timerIsWarning
                ? T.endRed + '30'
                : T.callControlBorder,
            },
          ]}>
            <View style={[S.timerDot, { backgroundColor: timerIsWarning ? T.endRed : T.callStatusDot }]} />
            <Text style={[
              S.timerText,
              { color: timerIsWarning ? T.endRed : T.callText },
            ]}>
              {formatCountdown(timeLeft)}
            </Text>
          </View>
        )}
        {isDialing && (
          <Text style={[S.dialingText, { color: T.callTextMuted }]}>Connecting...</Text>
        )}
      </View>

      {/* ── Contact Info ── */}
      <View style={S.contactSection}>
        <Animated.View style={[
          S.avatarWrapper,
          {
            shadowColor: avatarColor,
            shadowOpacity: isAISpeaking ? 0.35 : 0.15,
            transform: [{ scale: isAISpeaking ? pulseAnim : 1 }],
          },
        ]}>
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            <Text style={S.avatarText}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
          {isAISpeaking && (
            <View style={[S.speakingRing, { borderColor: avatarColor }]} />
          )}
        </Animated.View>

        <Text style={[S.contactName, { color: T.callText }]} numberOfLines={1}>
          {contactName || persona.name}
        </Text>
        <Text style={[S.contactSub, { color: T.callTextMuted }]} numberOfLines={2}>
          {persona.label}
          {callState.currentTranscript
            ? ` · ${callState.currentTranscript.slice(0, 35)}...`
            : ` · ${situation.label}`}
        </Text>

        {/* AI speaking indicator */}
        {isAISpeaking && (
          <View style={[S.speakingBadge, { backgroundColor: T.answerGreen + '18', borderColor: T.answerGreen + '30' }]}>
            <View style={[S.speakingDot, { backgroundColor: T.answerGreen }]} />
            <Text style={[S.speakingLabel, { color: T.answerGreen }]}>Speaking</Text>
          </View>
        )}
      </View>

      {/* ── Controls ── */}
      {!isDialing && !isEnded && (
        <View style={S.controlsSection}>
          <View style={S.controlRow}>
            <ControlBtn
              iconName={isMuted ? ICONS.micOff : ICONS.mic}
              label={isMuted ? 'Unmute' : 'Mute'}
              active={isMuted}
              onPress={() => setIsMuted(!isMuted)}
              activeColor={T.endRed}
            />
            <ControlBtn
              iconName={ICONS.hold}
              label="Hold"
              active={isOnHold}
              onPress={() => setIsOnHold(!isOnHold)}
            />
            <ControlBtn
              iconName={isSpeaker ? ICONS.speaker : ICONS.speakerOff}
              label="Speaker"
              active={isSpeaker}
              onPress={() => setIsSpeaker(!isSpeaker)}
            />
          </View>

          {/* Voice toggle */}
          <TouchableOpacity
            style={[S.voiceToggle, {
              backgroundColor: T.callSurface,
              borderColor: T.callControlBorder,
            }]}
            onPress={() => setIsFemaleVoice(!isFemaleVoice)}
            activeOpacity={0.8}
          >
            <Icon name={ICONS.voice} size={15} color={T.callTextSub} />
            <Text style={[S.voiceToggleText, { color: T.callTextSub }]}>
              AI Voice: {isFemaleVoice ? 'Female' : 'Male'}
            </Text>
            <Icon name={ICONS.forward} size={14} color={T.callTextMuted} />
          </TouchableOpacity>

          {/* Two-way mic */}
          {callType === 'talk' && callState.phase === 'user_turn' && (
            <TouchableOpacity
              style={[S.micButton, {
                borderColor: T.blue + '50',
                backgroundColor: T.blue + '0D',
              }]}
              onPressIn={startUserSpeaking}
              onPressOut={stopUserSpeaking}
              activeOpacity={0.8}
              accessibilityLabel="Hold to speak"
            >
              <Icon name={ICONS.mic} size={20} color={T.blue} />
              <Text style={[S.micLabel, { color: T.blue }]}>Hold to speak</Text>
            </TouchableOpacity>
          )}

          {callType === 'talk' && callState.phase === 'user_speaking' && (
            <TouchableOpacity
              style={[S.micButton, S.micButtonActive, {
                borderColor: T.answerGreen + '50',
                backgroundColor: T.answerGreen + '0D',
              }]}
              onPressOut={stopUserSpeaking}
              activeOpacity={0.8}
              accessibilityLabel="Release to send"
            >
              <Icon name={ICONS.mic} size={20} color={T.answerGreen} />
              <Text style={[S.micLabel, { color: T.answerGreen }]}>Release to send</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── End Call ── */}
      <View style={S.endCallSection}>
        {!isEnded ? (
          <TouchableOpacity
            style={S.endCallBtn}
            onPress={handleEndCall}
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
        ) : (
          <View style={[S.endedPill, { backgroundColor: T.callSurface }]}>
            <Text style={[S.endedText, { color: T.callTextMuted }]}>
              {timeExpired ? 'Time Expired' : 'Call ended'}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const AVATAR_SIZE = rw(110);

const S = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },

  // Timer
  timerSection: {
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xs,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: rs(6),
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  timerDot: { width: rs(7), height: rs(7), borderRadius: rs(4) },
  timerText: {
    fontSize: FONT.lg,
    fontWeight: '300',
    letterSpacing: rs(1),
    fontVariant: ['tabular-nums'] as any,
  },
  dialingText: { fontSize: FONT.sm },

  // Contact
  contactSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  avatarWrapper: {
    position: 'relative',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: rw(16),
    elevation: 8,
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontSize: rw(44), fontWeight: '300' },
  speakingRing: {
    position: 'absolute',
    top: -rs(6), left: -rs(6), right: -rs(6), bottom: -rs(6),
    borderRadius: (AVATAR_SIZE + rs(12)) / 2,
    borderWidth: 2,
    opacity: 0.6,
  },
  contactName: {
    fontSize: FONT.xxl,
    fontWeight: '400',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  contactSub: {
    fontSize: FONT.sm,
    textAlign: 'center',
    lineHeight: rs(20),
    paddingHorizontal: SPACING.xl,
  },
  speakingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(4),
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    marginTop: SPACING.xs,
  },
  speakingDot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
  speakingLabel: { fontSize: FONT.xs, fontWeight: '600' },

  // Controls
  controlsSection: {
    width: '100%',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  controlBtn: {
    flex: 1,
    height: rw(68),
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(5),
  },
  controlLabel: { fontSize: FONT.xs },
  dimmed: { opacity: 0.35 },
  voiceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'center',
  },
  voiceToggleText: { fontSize: FONT.sm, fontWeight: '500' },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.pill,
    paddingVertical: SPACING.md,
    borderWidth: 1.5,
    minHeight: TOUCH.md,
  },
  micButtonActive: {},
  micLabel: { fontSize: FONT.sm, fontWeight: '500' },

  // End call
  endCallSection: {
    paddingBottom: SPACING.xxl,
    paddingTop: SPACING.sm,
    alignItems: 'center',
  },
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
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  endedPill: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  endedText: { fontSize: FONT.md },
});