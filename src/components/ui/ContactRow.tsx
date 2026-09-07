import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme, getAvatarColor } from '../../constants/theme';
import { SPACING, FONT, TOUCH, HIT_SLOP, rw, rs } from '../../constants/responsive';
import { Icon, ICONS } from './index';

interface ContactRowProps {
  id: string;
  name: string;
  relation?: string;
  isLast: boolean;
  onPress: () => void;
  onEditPress: () => void;
}

const ContactRow = memo(function ContactRow({
  name, relation, isLast, onPress, onEditPress,
}: ContactRowProps) {
  const T = useTheme();
  const color = getAvatarColor(name);
  const initials = name
    .split(' ').filter(Boolean)
    .map((w: string) => w[0]).join('')
    .toUpperCase().slice(0, 2);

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
        <Text style={[S.name, { color: T.textPrimary }]} numberOfLines={1}>
          {name}
        </Text>
        {relation ? (
          <Text style={[S.relation, { color: T.textMuted }]} numberOfLines={1}>
            {relation}
          </Text>
        ) : null}
      </View>

      <TouchableOpacity
        style={[S.editBtn, { backgroundColor: T.surface }]}
        onPress={onEditPress}
        activeOpacity={0.7}
        hitSlop={HIT_SLOP}
        accessibilityLabel={`Edit ${name}`}
        accessibilityRole="button"
      >
        <Icon name={ICONS.edit} size={15} color={T.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}, (prev, next) =>
  prev.id === next.id &&
  prev.name === next.name &&
  prev.relation === next.relation &&
  prev.isLast === next.isLast
);

export default ContactRow;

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
    width: rw(44), height: rw(44), borderRadius: rw(22),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700', letterSpacing: 0.4 },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: FONT.md, fontWeight: '500' },
  relation: { fontSize: FONT.sm, marginTop: rs(2) },
  editBtn: {
    width: TOUCH.sm, height: TOUCH.sm,
    borderRadius: 8,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
});