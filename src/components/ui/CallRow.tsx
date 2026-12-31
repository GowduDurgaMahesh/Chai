import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../constants/theme';
import { SPACING, FONT, TOUCH, HIT_SLOP, rw, rs } from '../../constants/responsive';
import { Icon, ICONS } from './index';
import { useStrings } from '../../localization/LocalizationContext';

interface CallRowProps {
  id: string;
  name: string;
  initials: string;
  color: string;
  type: string;
  dur: string;
  time: string;
  isLast: boolean;
  onPress: () => void;
  onCallPress: () => void;
}

const CallRow = memo(function CallRow({
  name, initials, color, type, dur, time,
  isLast, onPress, onCallPress,
}: CallRowProps) {
  const T = useTheme();
  const t = useStrings();
  const isMissed = type === 'missed';

  const getCallIconName = () =>
    type === 'outgoing' ? ICONS.callOutgoing :
    type === 'missed'   ? ICONS.callMissed :
    ICONS.callIncoming;

  const iconColor =
    isMissed ? T.endRed :
    type === 'outgoing' ? T.answerGreen :
    T.textSecondary;

  return (
    <TouchableOpacity
      style={[
        S.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[S.avatar, { backgroundColor: color }]}>
        <Text style={S.avatarText}>{initials}</Text>
      </View>

      <View style={S.info}>
        <Text
          style={[S.name, { color: isMissed ? T.endRed : T.textPrimary }]}
          numberOfLines={1}
        >
          {name}
        </Text>
        <View style={S.meta}>
          <Icon name={getCallIconName()} size={13} color={iconColor} />
          <Text
            style={[S.type, { color: isMissed ? T.endRed : T.textMuted }]}
            numberOfLines={1}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
            {dur ? ` · ${dur}` : ''}
          </Text>
        </View>
      </View>

      <View style={S.right}>
        <Text style={[S.time, { color: T.textMuted }]}>{time}</Text>
        <TouchableOpacity
          style={[S.callBtn, { backgroundColor: T.answerGreen + '15' }]}
          onPress={onCallPress}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
          accessibilityLabel={`${t.call} ${name}`}
          accessibilityRole="button"
        >
          <Icon name={ICONS.call} size={14} color={T.answerGreen} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}, (prev, next) =>
  prev.id === next.id &&
  prev.isLast === next.isLast &&
  prev.type === next.type
);

export default CallRow;

const S = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
    minHeight: TOUCH.lg,
  },
  avatar: {
    width: rw(46), height: rw(46), borderRadius: rw(23),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: FONT.md, fontWeight: '700', letterSpacing: 0.4 },
  info: { flex: 1, minWidth: 0, gap: rs(3) },
  name: { fontSize: FONT.md, fontWeight: '600' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  type: { fontSize: FONT.sm, flexShrink: 1 },
  right: { alignItems: 'flex-end', gap: rs(6), flexShrink: 0 },
  time: { fontSize: FONT.xs },
  callBtn: {
    width: rw(34), height: rw(34), borderRadius: rw(17),
    alignItems: 'center', justifyContent: 'center',
  },
});