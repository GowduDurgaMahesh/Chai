import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme, getAvatarColor } from '../../constants/theme';
import { SPACING, FONT, TOUCH, HIT_SLOP, rw, rs } from '../../constants/responsive';
import { Icon, ICONS } from './index';
import { useStrings } from '../../localization/LocalizationContext';

interface ContactRowProps {
  id: string;
  name: string;
  relation?: string;
  isFavorite?: boolean;
  isLast: boolean;
  onPress: () => void;
  onEditPress: () => void;
  onCallPress: () => void;
}

const ContactRow = memo(function ContactRow({
  name, relation, isFavorite, isLast,
  onPress, onEditPress, onCallPress,
}: ContactRowProps) {
  const T = useTheme();
  const t = useStrings();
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
      {/* Avatar */}
      <View style={[S.avatar, { backgroundColor: color }]}>
        <Text style={S.avatarText}>{initials}</Text>
        {isFavorite && (
          <View style={[S.favDot, { backgroundColor: '#FF6D00', borderColor: T.navBg }]} />
        )}
      </View>

      {/* Info */}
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

      {/* Actions */}
      <View style={S.actions}>
        {/* Call button */}
        <TouchableOpacity
          style={[S.actionBtn, { backgroundColor: T.answerGreen + '15' }]}
          onPress={onCallPress}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
          accessibilityLabel={`${t.call} ${name}`}
          accessibilityRole="button"
        >
          <Icon name={ICONS.call} size={14} color={T.answerGreen} />
        </TouchableOpacity>

        {/* Edit button */}
        <TouchableOpacity
          style={[S.actionBtn, { backgroundColor: T.surface }]}
          onPress={onEditPress}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
          accessibilityLabel={`${t.edit} ${name}`}
          accessibilityRole="button"
        >
          <Icon name={ICONS.edit} size={14} color={T.textSecondary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}, (prev, next) =>
  prev.id === next.id &&
  prev.name === next.name &&
  prev.relation === next.relation &&
  prev.isFavorite === next.isFavorite &&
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
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, position: 'relative',
  },
  avatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700', letterSpacing: 0.4 },
  favDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: rs(12), height: rs(12), borderRadius: rs(6), borderWidth: 2,
  },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: FONT.md, fontWeight: '500' },
  relation: { fontSize: FONT.sm, marginTop: rs(2) },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flexShrink: 0 },
  actionBtn: {
    width: rw(32), height: rw(32), borderRadius: rw(16),
    alignItems: 'center', justifyContent: 'center',
  },
});