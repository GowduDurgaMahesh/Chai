import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

interface ControlButtonProps {
  icon: string;
  label: string;
  active?: boolean;
  activeColor?: string;
  onPress: () => void;
  disabled?: boolean;
}

function ControlButton({ icon, label, active = false, activeColor = COLORS.controlBgActive, onPress, disabled = false }: ControlButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, active && { backgroundColor: activeColor }, disabled && styles.disabled]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={disabled}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

interface CallControlsProps {
  isMuted: boolean;
  isSpeaker: boolean;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
}

export default function CallControls({ isMuted, isSpeaker, onToggleMute, onToggleSpeaker }: CallControlsProps) {
  return (
    <View style={styles.grid}>
      <ControlButton icon="🔇" label={isMuted ? 'Unmute' : 'Mute'} active={isMuted} activeColor={COLORS.controlBgMuted} onPress={onToggleMute} />
      <ControlButton icon="🔑" label="Keypad" onPress={() => {}} />
      <ControlButton icon={isSpeaker ? '🔊' : '🔈'} label="Speaker" active={isSpeaker} onPress={onToggleSpeaker} />
      <ControlButton icon="➕" label="Add call" onPress={() => {}} disabled />
      <ControlButton icon="⏸" label="Hold" onPress={() => {}} disabled />
      <ControlButton icon="⋯" label="More" onPress={() => {}} disabled />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16, gap: 16 },
  button: { width: '30%', aspectRatio: 1, borderRadius: 100, backgroundColor: COLORS.controlBg, alignItems: 'center', justifyContent: 'center', gap: 4 },
  icon: { fontSize: 24 },
  label: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '400', textAlign: 'center' },
  labelActive: { color: COLORS.white },
  disabled: { opacity: 0.35 },
});