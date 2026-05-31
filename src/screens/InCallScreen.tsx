import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar, Animated,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useAICall } from '../hooks/useAICall';
import { PERSONAS, CALL_TYPES, formatCallDuration } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import WaveformBar from '../components/WaveformBar';

type InCallRouteProp = RouteProp<RootStackParamList, 'InCall'>;

interface ControlBtnProps {
  icon: string;
  label: string;
  active?: boolean;
  onPress: () => void;
  disabled?: boolean;
  activeBg?: string;
  color?: string;
}

function ControlBtn({ icon, label, active, onPress, disabled, activeBg, color }: ControlBtnProps) {
  const T = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.controlBtn,
        { backgroundColor: active ? (activeBg || T.controlBgActive) : T.controlBg },
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.controlIcon}>{icon}</Text>
      <Text style={[styles.controlLabel, { color: active ? (color || T.blue) : T.textSecondary }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function InCallScreen() {
  const navigation = useNavigation();
  const route = useRoute<InCallRouteProp>();
  const { personaKey, situation, moodKey, callType, contactId, voiceId, contactName } = route.params;
  const persona = PERSONAS[personaKey];
  const T = useTheme();
  const avatarColor = getAvatarColor(persona.name);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const {
    callState, startCall, endCall,
    toggleMute, toggleSpeaker,
    startUserSpeaking, stopUserSpeaking,
  } = useAICall({ personaKey, situation, moodKey, callType, contactId, voiceId, contactName });

  useEffect(() => { startCall(); }, []);

  useEffect(() => {
    if (callState.phase === 'ended') {
      const timeout = setTimeout(() => navigation.goBack(), 1500);
      return () => clearTimeout(timeout);
    }
  }, [callState.phase]);

  // Pulse avatar when AI speaking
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
  const isUserSpeaking = callState.phase === 'user_speaking';
  const isEnded = callState.phase === 'ended';

  const getStatusText = () => {
    switch (callState.phase) {
      case 'dialing': return 'Calling…';
      case 'connected': return 'Connecting…';
      case 'ai_thinking': return 'Thinking…';
      case 'user_speaking': return 'Listening…';
      case 'user_thinking': return 'Processing…';
      case 'ended': return 'Call ended';
      default: return formatCallDuration(callState.duration);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.inCallBg }]}>
      <StatusBar
        barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'}
        backgroundColor={T.inCallBg}
      />

      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={[styles.phoneIcon, { color: T.textSecondary }]}>📞</Text>
        <Text style={[styles.timerText, { color: T.textSecondary }]}>{getStatusText()}</Text>
      </View>

      {/* Caller name */}
      <View style={styles.callerSection}>
        <Text style={[styles.callerName, { color: T.callerName }]}>{contactName || persona.name}</Text>
        <Text style={[styles.callerSub, { color: T.textSecondary }]}>
          {persona.label} • {situation.label}
        </Text>
        {voiceId && (
          <View style={[styles.voiceClonedBadge, { backgroundColor: T.answerGreen + '22' }]}>
            <Text style={[styles.voiceClonedText, { color: T.answerGreen }]}>
              🎤 Cloned Voice Active
            </Text>
          </View>
        )}
      </View>

      {/* Avatar */}
      <View style={styles.avatarSection}>
        {isAISpeaking && (
          <Animated.View style={[
            styles.pulseRing,
            { borderColor: avatarColor, transform: [{ scale: pulseAnim }] }
          ]} />
        )}
        <Animated.View style={[
          styles.avatar,
          { backgroundColor: avatarColor, transform: [{ scale: isAISpeaking ? pulseAnim : 1 }] }
        ]}>
          <Text style={styles.avatarEmoji}>{persona.emoji}</Text>
        </Animated.View>

        {/* Waveform */}
        <View style={styles.waveformRow}>
          <WaveformBar
            isActive={isAISpeaking || isUserSpeaking}
            color={isUserSpeaking ? T.answerGreen : avatarColor}
            barCount={7}
            height={28}
          />
        </View>

        {/* Transcript */}
        {callState.currentTranscript !== '' && !isDialing && (
          <View style={[styles.transcriptBox, { backgroundColor: T.surface }]}>
            <Text style={[styles.transcriptText, { color: T.textSecondary }]} numberOfLines={2}>
              "{callState.currentTranscript}"
            </Text>
          </View>
        )}
      </View>

      {/* Controls */}
      {!isDialing && !isEnded && (
        <View style={styles.controlsSection}>
          <View style={styles.controlRow}>
            <ControlBtn icon="⌨️" label="Keypad" onPress={() => {}} />
            <ControlBtn
              icon={callState.isMuted ? '🔇' : '🎙️'}
              label="Mute"
              active={callState.isMuted}
              activeBg={T.controlBgMuted}
              color={T.textRed}
              onPress={toggleMute}
            />
            <ControlBtn
              icon="🔊"
              label="Speaker"
              active={callState.isSpeaker}
              onPress={toggleSpeaker}
            />
          </View>
          <View style={styles.controlRow}>
            <ControlBtn icon="➕" label="Add call" onPress={() => {}} disabled />
            <ControlBtn icon="⏸" label="Hold" onPress={() => {}} disabled />
            <ControlBtn icon="⋯" label="More" onPress={() => {}} />
          </View>
        </View>
      )}

      {/* Two-way mic button */}
      {callType === 'talk' && callState.phase === 'user_turn' && (
        <View style={styles.micRow}>
          <TouchableOpacity
            style={[styles.micButton, { backgroundColor: T.surface, borderColor: T.blue }]}
            onPressIn={startUserSpeaking}
            onPressOut={stopUserSpeaking}
            activeOpacity={0.8}
          >
            <Text style={styles.micButtonIcon}>🎤</Text>
            <Text style={[styles.micButtonLabel, { color: T.blue }]}>Hold to speak</Text>
          </TouchableOpacity>
        </View>
      )}

      {callType === 'talk' && callState.phase === 'user_speaking' && (
        <View style={styles.micRow}>
          <TouchableOpacity
            style={[styles.micButton, { backgroundColor: T.answerGreen + '22', borderColor: T.answerGreen }]}
            onPressOut={stopUserSpeaking}
            activeOpacity={0.8}
          >
            <Text style={styles.micButtonIcon}>🎙️</Text>
            <Text style={[styles.micButtonLabel, { color: T.answerGreen }]}>Release to send</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* End call */}
      <View style={styles.endCallSection}>
        {!isEnded ? (
          <TouchableOpacity
            style={[styles.endCallPill, { backgroundColor: T.endRed }]}
            onPress={endCall}
            activeOpacity={0.85}
          >
            <Text style={styles.endCallIcon}>📵</Text>
          </TouchableOpacity>
        ) : (
          <Text style={[styles.endedText, { color: T.textMuted }]}>Call ended</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: 16, gap: 8 },
  phoneIcon: { fontSize: 14 },
  timerText: { fontSize: 15, fontVariant: ['tabular-nums'] },
  callerSection: { alignItems: 'center', paddingTop: 8, paddingBottom: 4, gap: 4 },
  callerName: { fontSize: 40, fontWeight: '300', letterSpacing: -0.5 },
  callerSub: { fontSize: 14, marginTop: 4 },
  voiceClonedBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginTop: 6 },
  voiceClonedText: { fontSize: 12, fontWeight: '500' },
  avatarSection: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  pulseRing: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 2 },
  avatar: { width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  avatarEmoji: { fontSize: 68 },
  waveformRow: { height: 36, alignItems: 'center', justifyContent: 'center' },
  transcriptBox: { marginHorizontal: 32, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  transcriptText: { fontSize: 13, textAlign: 'center', lineHeight: 20, fontStyle: 'italic' },
  controlsSection: { paddingHorizontal: 24, paddingBottom: 8, gap: 16 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between' },
  controlBtn: { width: 96, height: 80, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 6 },
  controlIcon: { fontSize: 26 },
  controlLabel: { fontSize: 12, fontWeight: '400' },
  disabled: { opacity: 0.35 },
  micRow: { paddingHorizontal: 32, paddingBottom: 12 },
  micButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 28, paddingVertical: 12, borderWidth: 1.5 },
  micButtonIcon: { fontSize: 18 },
  micButtonLabel: { fontSize: 14, fontWeight: '500' },
  endCallSection: { alignItems: 'center', paddingBottom: 44 },
  endCallPill: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  endCallIcon: { fontSize: 30 },
  endedText: { fontSize: 16 },
});