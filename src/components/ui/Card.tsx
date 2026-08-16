import React from 'react';
import {
  View, TouchableOpacity, StyleSheet,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { ROUND, SHADOW, SPACE } from '../../constants/design';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  padding?: keyof typeof SPACE;
  shadow?: keyof typeof SHADOW;
  radius?: number;
  border?: boolean;
}

export default function Card({
  children, onPress, style,
  padding = 4, shadow = 'sm',
  radius = ROUND.lg, border = false,
}: CardProps) {
  const T = useTheme();

  const containerStyle: ViewStyle = {
    backgroundColor: T.navBg,
    borderRadius: radius,
    padding: SPACE[padding],
    ...(shadow !== 'none' ? SHADOW[shadow] : {}),
    ...(border ? { borderWidth: 1, borderColor: T.divider } : {}),
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.base, containerStyle, style]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.base, containerStyle, style]}>
      {children}
    </View>
  );
}

// Specialized variants
export function SectionCard({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const T = useTheme();
  return (
    <View style={[{ backgroundColor: T.navBg }, style]}>
      {children}
    </View>
  );
}

export function InfoRow({
  children, last = false, style,
}: {
  children: React.ReactNode; last?: boolean; style?: ViewStyle;
}) {
  const T = useTheme();
  return (
    <View style={[
      styles.infoRow,
      { borderBottomColor: T.divider },
      !last && styles.infoRowBorder,
      style,
    ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE[5],
    paddingVertical: SPACE[3],
    minHeight: 52,
    gap: SPACE[3],
  },
  infoRowBorder: { borderBottomWidth: 1 },
});