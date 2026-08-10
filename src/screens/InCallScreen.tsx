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

type InCallRouteProp = RouteProp<RootStackParamList, 'InCall'>;

const PLAN_LIMITS: Record<string, number> = {
  free: 5 * 60,
  pro: 15 * 60,
  premium: 30 * 60,
};

const MOOD_EMOJIS = ['😊', '😌', '🤔', '😂', '😍', '😔', '🧐', '🥺'];

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ControlBtn({ icon, label, active, onPress, disabled }: {
  icon: string; label: string; active?: boolean;
  onPress: () => void; disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.controlBtn,
        { backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.09)' },
        disabled && styles.dimmed,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.controlIcon}>{icon}</Text>
      <Text style={[styles.controlLabel, { color: active ? '#FFFFFF' : 'rgba(255,255,255,0.5)' }]}>
        {label}
      </Text>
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
  const [moodEmoji, setMoodEmoji] = useState('😊');
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isFemaleVoice, setIsFemaleVoice] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const emojiAnim = useRef(new Animated.Value(1)).current;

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
    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(emojiAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(emojiAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
      setTimeout(() => {
        setMoodEmoji(MOOD_EMOJIS[Math.floor(Math.random() * MOOD_EMOJIS.length)]);
      }, 300);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (callState.phase === 'ai_speaking') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => { pulse.stop(); pulseAnim.setValue(1); };
    }
  }, [callState.phase]);

  const isAISpeaking = callState.phase === 'ai_speaking';
  const isDialing = callState.phase === 'dialing';
  const isEnded = callState.phase === 'ended';
  const timerColor = timeLeft <= 60 ? '#FF5252' : 'rgba(255,255,255,0.9)';

  const handleEndCall = useCallback(async () => {
    await endCall();
    navigation.navigate('Home');
  }, [endCall]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" />

      {/* Timer */}
      <View style={styles.timerSection}>
        {timeExpired ? (
          <Text style={styles.expiredText}>Call Time Expired</Text>
        ) : (
          <>
            <View style={styles.timerDot} />
            <Text style={[styles.timerText, { color: timerColor }]}>
              {formatCountdown(timeLeft)}
            </Text>
          </>
        )}
        {isDialing && (
          <Text style={styles.dialingText}>Connecting...</Text>
        )}
      </View>

      {/* Mood Emoji */}
      <Animated.View style={[styles.moodSection, { opacity: emojiAnim }]}>
        <Text style={styles.moodEmoji}>{moodEmoji}</Text>
      </Animated.View>

      {/* Contact Info */}
      <View style={styles.contactSection}>
        <Animated.View style={[
          styles.avatarWrapper,
          {
            shadowColor: avatarColor,
            shadowOpacity: isAISpeaking ? 0.8 : 0.3,
            transform: [{ scale: isAISpeaking ? pulseAnim : 1 }],
          },
        ]}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text style={styles.avatarText}>
              {(contactName || persona.name).charAt(0).toUpperCase()}
            </Text>
          </View>
          {isAISpeaking && (
            <View style={[styles.speakingRing, { borderColor: avatarColor }]} />
          )}
        </Animated.View>
        <Text style={styles.contactName} numberOfLines={1}>
          {contactName || persona.name}
        </Text>
        <Text style={styles.contactSub} numberOfLines={2}>
          {persona.label}
          {callState.currentTranscript
            ? ` · ${callState.currentTranscript.slice(0, 30)}...`
            : ` · ${situation.label}`}
        </Text>
      </View>

      {/* Controls */}
      {!isDialing && !isEnded && (
        <View style={styles.controlsSection}>
          {/* Row 1 */}
          <View style={styles.controlRow}>
            <ControlBtn
              icon={isMuted ? '🔇' : '🎙️'}
              label={isMuted ? 'Unmute' : 'Mute'}
              active={isMuted}
              onPress={() => setIsMuted(!isMuted)}
            />
            <ControlBtn
              icon="⏸"
              label="Hold"
              active={isOnHold}
              onPress={() => setIsOnHold(!isOnHold)}
            />
            <ControlBtn
              icon="🔊"
              label="Speaker"
              active={isSpeaker}
              onPress={() => setIsSpeaker(!isSpeaker)}
            />
          </View>

          {/* Voice toggle */}
          <View style={styles.voiceRow}>
            <TouchableOpacity
              style={[styles.voiceToggle, {
                borderColor: isFemaleVoice ? '#4285F4' : '#00C853',
              }]}
              onPress={() => setIsFemaleVoice(!isFemaleVoice)}
              activeOpacity={0.8}
            >
              <Text style={styles.voiceToggleIcon}>🔄</Text>
              <Text style={styles.voiceToggleText}>
                AI Voice: {isFemaleVoice ? 'Female' : 'Male'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Two-way mic */}
          {callType === 'talk' && callState.phase === 'user_turn' && (
            <TouchableOpacity
              style={styles.micButton}
              onPressIn={startUserSpeaking}
              onPressOut={stopUserSpeaking}
              activeOpacity={0.8}
            >
              <Text style={styles.micIcon}>🎤</Text>
              <Text style={styles.micLabel}>Hold to speak</Text>
            </TouchableOpacity>
          )}

          {callType === 'talk' && callState.phase === 'user_speaking' && (
            <TouchableOpacity
              style={[styles.micButton, styles.micButtonActive]}
              onPressOut={stopUserSpeaking}
              activeOpacity={0.8}
            >
              <Text style={styles.micIcon}>🎙️</Text>
              <Text style={[styles.micLabel, { color: '#00C853' }]}>
                Release to send
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* End Call */}
      <View style={styles.endCallSection}>
        {!isEnded ? (
          <TouchableOpacity
            style={styles.endCallBtn}
            onPress={handleEndCall}
            activeOpacity={0.85}
          >
            <Text style={styles.endCallIcon}>📵</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.endedText}>
            {timeExpired ? 'Time Expired' : 'Call ended'}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F1E',
    alignItems: 'center',
  },
  timerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  timerDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#00C853',
  },
  timerText: {
    fontSize: FONT.xl,
    fontWeight: '300',
    letterSpacing: rs(2),
    fontVariant: ['tabular-nums'],
  },
  dialingText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: FONT.sm,
  },
  expiredText: {
    color: '#FF5252',
    fontSize: FONT.lg,
    fontWeight: '500',
  },
  moodSection: { paddingVertical: SPACING.sm },
  moodEmoji: { fontSize: rw(44), textAlign: 'center' },
  contactSection: {
    alignItems: 'center',
    paddingBottom: SPACING.xl,
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
  },
  avatarWrapper: {
    position: 'relative',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: rw(20),
    elevation: 12,
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: rw(120),
    height: rw(120),
    borderRadius: rw(60),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: rw(48),
    fontWeight: '300',
  },
  speakingRing: {
    position: 'absolute',
    top: -rs(8),
    left: -rs(8),
    right: -rs(8),
    bottom: -rs(8),
    borderRadius: rw(68),
    borderWidth: 2,
    opacity: 0.5,
  },
  contactName: {
    fontSize: FONT.xxxl,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  contactSub: {
    fontSize: FONT.sm,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    lineHeight: rs(20),
  },
  controlsSection: {
    width: '100%',
    paddingHorizontal: SPACING.xxl,
    gap: SPACING.lg,
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: SPACING.lg,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  controlBtn: {
    flex: 1,
    height: rw(72),
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  controlIcon: { fontSize: FONT.xl },
  controlLabel: { fontSize: FONT.xs },
  dimmed: { opacity: 0.3 },
  voiceRow: { alignItems: 'center' },
  voiceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  voiceToggleIcon: { fontSize: FONT.md },
  voiceToggleText: {
    color: '#FFFFFF',
    fontSize: FONT.sm,
    fontWeight: '500',
  },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.pill,
    paddingVertical: SPACING.md,
    borderWidth: 1.5,
    borderColor: 'rgba(96,165,250,0.4)',
    backgroundColor: 'rgba(96,165,250,0.1)',
    minHeight: TOUCH.md,
  },
  micButtonActive: {
    borderColor: '#00C853',
    backgroundColor: 'rgba(0,200,83,0.1)',
  },
  micIcon: { fontSize: FONT.lg },
  micLabel: {
    color: '#60A5FA',
    fontSize: FONT.sm,
    fontWeight: '500',
  },
  endCallSection: {
    paddingBottom: SPACING.xxl,
    paddingTop: SPACING.sm,
    alignItems: 'center',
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
  endedText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: FONT.md,
  },
});