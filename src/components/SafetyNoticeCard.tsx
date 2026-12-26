import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../constants/theme';
import { useSafetyStrings } from '../localization/safetyStrings';
import { Icon, ICONS } from './ui';
import { SPACING, FONT, RADIUS, rw, rs } from '../constants/responsive';

// Generic call-level safety notice. Both call participants see the same text.
// It never shows who was alerted, the alert number, or the moderation reason.
export default function SafetyNoticeCard() {
  const T = useTheme();
  const s = useSafetyStrings();

  return (
    <View
      style={[S.card, { backgroundColor: T.endRed + '0E', borderColor: T.endRed + '35' }]}
      accessibilityRole="alert"
    >
      <View style={[S.iconBox, { backgroundColor: T.endRed + '15' }]}>
        <Icon name={ICONS.shield} size={18} color={T.endRed} />
      </View>
      <View style={S.info}>
        <Text style={[S.title, { color: T.endRed }]}>{s.alertTitle}</Text>
        <Text style={[S.body, { color: T.textPrimary }]}>{s.alertBody}</Text>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  iconBox: {
    width: rw(36),
    height: rw(36),
    borderRadius: rw(18),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: rs(3),
  },
  title: {
    fontSize: FONT.md,
    fontWeight: '600',
  },
  body: {
    fontSize: FONT.sm,
    lineHeight: rs(19),
  },
});
