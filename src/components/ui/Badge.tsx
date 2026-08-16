import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../constants/theme';
import { TYPE, SPACE, ROUND } from '../../constants/design';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'neutral';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: ViewStyle;
}

export default function Badge({
  label, variant = 'neutral', size = 'sm', style,
}: BadgeProps) {
  const T = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return { bg: T.answerGreen + '18', text: T.answerGreen };
      case 'secondary':
        return { bg: T.blue + '18', text: T.blue };
      case 'success':
        return { bg: T.answerGreen + '18', text: T.answerGreen };
      case 'danger':
        return { bg: T.endRed + '18', text: T.endRed };
      case 'warning':
        return { bg: '#F97316' + '18', text: '#F97316' };
      case 'neutral':
      default:
        return { bg: T.surface, text: T.textSecondary };
    }
  };

  const { bg, text } = getColors();
  const isSmall = size === 'sm';

  return (
    <View style={[
      styles.badge,
      {
        backgroundColor: bg,
        paddingHorizontal: isSmall ? SPACE[2] : SPACE[3],
        paddingVertical: isSmall ? 3 : SPACE[1],
        borderRadius: ROUND.md,
      },
      style,
    ]}>
      <Text style={[
        styles.label,
        {
          color: text,
          fontSize: isSmall ? TYPE.size.xs : TYPE.size.sm,
        },
      ]}>
        {label}
      </Text>
    </View>
  );
}

// Dot indicator
export function StatusDot({
  color = '#00C853',
  size = 8,
}: { color?: string; size?: number }) {
  return (
    <View style={[
      styles.dot,
      {
        backgroundColor: color,
        width: size,
        height: size,
        borderRadius: size / 2,
      },
    ]} />
  );
}

// Section label used above settings groups
export function SectionLabel({ label }: { label: string }) {
  const T = useTheme();
  return (
    <Text style={[styles.sectionLabel, { color: T.textMuted }]}>
      {label}
    </Text>
  );
}

// Chip — selectable tag
export function Chip({
  label, selected = false, onPress,
}: { label: string; selected?: boolean; onPress: () => void }) {
  const T = useTheme();
  return (
    <View>
      <View style={[
        styles.chip,
        {
          backgroundColor: selected ? T.controlBgActive : T.surface,
          borderColor: selected ? T.blue : T.divider,
        },
      ]}>
        <Text
          onPress={onPress}
          style={[
            styles.chipLabel,
            { color: selected ? T.blue : T.textPrimary },
          ]}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start' },
  label: { fontWeight: '700', letterSpacing: 0.3 },
  dot: {},
  sectionLabel: {
    fontSize: TYPE.size.xs,
    fontWeight: '600',
    letterSpacing: 0.8,
    paddingHorizontal: SPACE[5],
    paddingTop: SPACE[3],
    paddingBottom: SPACE[2],
    textTransform: 'uppercase',
  },
  chip: {
    borderWidth: 1,
    borderRadius: ROUND.full,
    paddingVertical: SPACE[2],
    paddingHorizontal: SPACE[4],
  },
  chipLabel: {
    fontSize: TYPE.size.sm,
    fontWeight: '500',
  },
});