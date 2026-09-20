import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useAICall } from '../hooks/useAICall';
import { PERSONAS } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { saveCallHistory } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';

type InCallRouteProp = RouteProp<RootStackParamList, 'InCall'>;

const { height: SH } = Dimensions.get('window');

const PLAN_LIMITS: Record<string, number> = {
  free:    5 * 60,
  pro:     15 * 60,
  premium: 30 * 60,
};

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

// ─── Control button ───────────────────────────────────────────────────────────
interface CtrlBtnProps {
  iconName: any;
  label: string;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

function CtrlBtn({ iconName, label, active, danger, disabled, onPress }: CtrlBtnProps) {
  const T = useTheme();

  const bg = danger
    ? T.endRed + '18'
    : active
      ? T.answerGreen + '1A'
      : T.callSurface;

  const border = danger
    ? T.endRed + '35'
    : active
      ? T.answerGreen + '45'
      : T.callControlBorder;

  const iconColor = danger
    ? T.endRed
    : active
      ? T.answerGreen
      : T.callTextSub;

  return (
    <TouchableOpacity
      style={[S.ctrlItem]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[
        S.ctrlBtn,
        { backgroundColor: bg, borderColor: border },
        disabled && S.ctrlDisabled,
      ]}>
        <Icon name={iconName} size={22} color={iconColor} />
      </View>
      <Text style={[S.ctrlLabel, { color: T.callTextMuted }]}>{label}</Text>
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
  const displayName = contactName || persona.name;

  const AVATAR = rw(108);
  const totalSeconds = PLAN_LIMITS[plan] || PLAN_LIMITS.free;

  // ─── State ──────────────────────────────────────────────────────────────────
  const [elapsed, setElapsed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [timeExpired, setTimeExpired] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isFemaleVoice, setIsFemaleVoice] = useState(false);
  const [callSaved, setCallSaved] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const speakingOpacity = useRef(new Animated.Value(0)).current;

  // ─── AI Call hook ────────────────────────────────────────────────────────────
  const {
    callState, startCall, endCall,
    startUserSpeaking, stopUserSpeaking,
  } = useAICall({
    personaKey, situation, moodKey, callType,
    contactId, voiceId, contactName,
    plan: plan as any,
  });

  useEffect(() => { startCall(); }, []);

  // ─── Timer ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (callState.phase === 'ended' || timeExpired) return;
    const interval = setInterval(() => {
      setElapsed(e => e + 1);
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

  // ─── Speaking pulse ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (callState.phase === 'ai_speaking') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 700, useNativeDriver: true }),
        ])
      ).start();
      Animated.timing(speakingOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    } else {
      pulseAnim.setValue(1);
      Animated.timing(speakingOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    }
  }, [callState.phase]);

  // ─── Auto-navigate when ended ────────────────────────────────────────────────
  useEffect(() => {
    if (callState.phase === 'ended' && !callSaved) {
      persistCallAndNavigate();
    }
  }, [callState.phase]);

  const persistCallAndNavigate = useCallback(async () => {
    setCallSaved(true);
    try {
      await saveCallHistory({
        persona: personaKey,
        mood: moodKey,
        situation: situation.label,
        call_type: callType,
        duration: elapsed,
        status: 'completed',
        contact_id: contactId,
        contact_name: contactName,
      });
    } catch (err) {
      console.log('[InCall] Save error:', err);
    }
    navigation.replace('CallEnded', {
      personaKey, situation, moodKey, callType,
      contactId, voiceId, contactName, plan,
      duration: elapsed,
      status: 'completed',
    });
  }, [elapsed, personaKey, moodKey, situation, callType, contactId, contactName, voiceId, plan]);

  const handleEndCall = useCallback(async () => {
    if (callSaved) return;
    setCallSaved(true);
    await endCall();
    try {
      await saveCallHistory({
        persona: personaKey,
        mood: moodKey,
        situation: situation.label,
        call_type: callType,
        duration: elapsed,
        status: 'completed',
        contact_id: contactId,
        contact_name: contactName,
      });
    } catch (err) {
      console.log('[InCall] Save error:', err);
    }
    navigation.replace('CallEnded', {
      personaKey, situation, moodKey, callType,
      contactId, voiceId, contactName, plan,
      duration: elapsed,
      status: 'completed',
    });
  }, [endCall, elapsed, personaKey, moodKey, situation, callType, contactId, contactName, voiceId, plan, callSaved]);

  // ─── Derived state ────────────────────────────────────────────────────────────
  const isAISpeaking = callState.phase === 'ai_speaking';
  const isDialing    = callState.phase === 'dialing';
  const isEnded      = callState.phase === 'ended';
  const isUserSpeaking = callState.phase === 'user_speaking';
  const timerWarning = timeLeft <= 60 && !timeExpired;

  const getStatusText = () => {
    if (timeExpired) return 'Time expired';
    if (isEnded)   return 'Call ended';
    if (isDialing) return 'Connecting...';
    if (isAISpeaking) return 'Speaking';
    if (isUserSpeaking) return 'Listening...';
    if (isOnHold)  return 'On hold';
    return formatDuration(elapsed);
  };

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.callBg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.callBg}
      />

      {/* ── Top bar: timer + time-limit ── */}
      <View style={[S.topBar, { borderBottomColor: T.callDivider }]}>
        <View style={[
          S.timerPill,
          {
            backgroundColor: timerWarning ? T.endRed + '12' : T.callSurface,
            borderColor: timerWarning ? T.endRed + '30' : T.callControlBorder,
          },
        ]}>
          <View style={[S.timerDot, {
            backgroundColor: isEnded || timeExpired ? T.endRed : T.callStatusDot,
          }]} />
          <Text style={[S.timerText, {
            color: timerWarning ? T.endRed : T.callText,
          }]}>
            {getStatusText()}
          </Text>
        </View>

        {/* Time limit badge */}
        <View style={[S.limitBadge, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}>
          <Text style={[S.limitText, { color: T.callTextMuted }]}>
            {formatDuration(timeLeft)} left
          </Text>
        </View>
      </View>

      {/* ── Contact identity ── */}
      <View style={S.identitySection}>
        {/* Avatar with speaking pulse */}
        <Animated.View style={[
          S.avatarContainer,
          { transform: [{ scale: isAISpeaking ? pulseAnim : 1 }] },
        ]}>
          {/* Speaking ring */}
          <Animated.View style={[
            S.speakingRing,
            {
              width: AVATAR + rw(16),
              height: AVATAR + rw(16),
              borderRadius: (AVATAR + rw(16)) / 2,
              borderColor: avatarColor,
              opacity: speakingOpacity,
            },
          ]} />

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
        </Animated.View>

        <Text style={[S.contactName, { color: T.callText }]} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={[S.contactSub, { color: T.callTextMuted }]} numberOfLines={2}>
          {persona.label}
          {callState.currentTranscript
            ? ` · ${callState.currentTranscript.slice(0, 40)}...`
            : ''}
        </Text>

        {/* AI Speaking badge */}
        <Animated.View style={[
          S.speakingBadge,
          {
            backgroundColor: T.answerGreen + '18',
            borderColor: T.answerGreen + '35',
            opacity: speakingOpacity,
          },
        ]}>
          <View style={[S.speakingDot, { backgroundColor: T.answerGreen }]} />
          <Text style={[S.speakingLabel, { color: T.answerGreen }]}>AI Speaking</Text>
        </Animated.View>
      </View>

      {/* ── Controls ── */}
      {!isEnded && (
        <View style={S.controlsSection}>
          {/* Row 1: Mute / Hold / Speaker */}
          <View style={S.controlRow}>
            <CtrlBtn
              iconName={isMuted ? ICONS.micOff : ICONS.mic}
              label={isMuted ? 'Unmute' : 'Mute'}
              active={isMuted}
              danger={isMuted}
              onPress={() => setIsMuted(!isMuted)}
            />
            <CtrlBtn
              iconName={ICONS.hold}
              label={isOnHold ? 'Resume' : 'Hold'}
              active={isOnHold}
              onPress={() => setIsOnHold(!isOnHold)}
            />
            <CtrlBtn
              iconName={isSpeaker ? ICONS.speaker : ICONS.speakerOff}
              label="Speaker"
              active={isSpeaker}
              onPress={() => setIsSpeaker(!isSpeaker)}
            />
          </View>

          {/* Row 2: Voice + Talk button */}
          <View style={S.controlRow}>
            {/* AI Voice toggle */}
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
                {isFemaleVoice ? 'Female' : 'Male'} Voice
              </Text>
            </TouchableOpacity>

            {/* Two-way talk button */}
            {callType === 'talk' && (
              <TouchableOpacity
                style={[
                  S.talkBtn,
                  {
                    backgroundColor: isUserSpeaking
                      ? T.answerGreen
                      : T.callSurface,
                    borderColor: isUserSpeaking
                      ? T.answerGreen
                      : T.callControlBorder,
                  },
                ]}
                onPressIn={startUserSpeaking}
                onPressOut={stopUserSpeaking}
                activeOpacity={0.85}
                accessibilityLabel={isUserSpeaking ? 'Release to send' : 'Hold to speak'}
              >
                <Icon
                  name={ICONS.mic}
                  size={16}
                  color={isUserSpeaking ? '#FFF' : T.callTextSub}
                />
                <Text style={[
                  S.talkBtnText,
                  { color: isUserSpeaking ? '#FFF' : T.callTextSub },
                ]}>
                  {isUserSpeaking ? 'Release' : 'Hold to speak'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* ── End Call ── */}
      <View style={S.endSection}>
        {isEnded || timeExpired ? (
          <View style={[S.endedPill, { backgroundColor: T.callSurface, borderColor: T.callControlBorder }]}>
            <Text style={[S.endedText, { color: T.callTextMuted }]}>
              {timeExpired ? 'Time expired' : 'Call ended'}
            </Text>
          </View>
        ) : (
          <View style={S.endCallGroup}>
            <TouchableOpacity
              style={S.endCallBtn}
              onPress={handleEndCall}
              activeOpacity={0.85}
              accessibilityLabel="End call"
              accessibilityRole="button"
            >
              <Icon
                name={ICONS.callEnd}
                size={28}
                color="#FFF"
                style={{ transform: [{ rotate: '135deg' }] }}
              />
            </TouchableOpacity>
            <Text style={[S.endCallLabel, { color: T.callTextMuted }]}>End Call</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(6),
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  timerDot: { width: rs(7), height: rs(7), borderRadius: rs(4) },
  timerText: {
    fontSize: FONT.md,
    fontWeight: '500',
    fontVariant: ['tabular-nums'] as any,
  },
  limitBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(5),
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  limitText: { fontSize: FONT.xs, fontWeight: '500' },

  // Identity
  identitySection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  speakingRing: {
    position: 'absolute',
    borderWidth: 2.5,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  avatarInitial: {
    color: '#FFF',
    fontSize: rw(42),
    fontWeight: '300',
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
    paddingHorizontal: SPACING.lg,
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
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    gap: SPACING.lg,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  ctrlItem: { alignItems: 'center', gap: SPACING.sm, width: rw(80) },
  ctrlBtn: {
    width: rw(62),
    height: rw(62),
    borderRadius: rw(31),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlLabel: { fontSize: FONT.xs, fontWeight: '500', textAlign: 'center' },
  ctrlDisabled: { opacity: 0.35 },

  // Voice toggle
  voiceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    flex: 1,
    marginHorizontal: SPACING.sm,
  },
  voiceToggleText: { fontSize: FONT.sm, fontWeight: '500' },

  // Talk button
  talkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    flex: 1,
    marginHorizontal: SPACING.sm,
  },
  talkBtnText: { fontSize: FONT.sm, fontWeight: '500' },

  // End call
  endSection: {
    paddingBottom: SPACING.xxl,
    paddingTop: SPACING.sm,
    alignItems: 'center',
  },
  endCallGroup: { alignItems: 'center', gap: SPACING.sm },
  endCallBtn: {
    width: rw(72),
    height: rw(72),
    borderRadius: rw(36),
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  endCallLabel: { fontSize: FONT.xs, fontWeight: '500' },
  endedPill: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  endedText: { fontSize: FONT.md },
});