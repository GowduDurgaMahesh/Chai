import React from 'react';
import {
  View, Text, StyleSheet, ViewStyle,
} from 'react-native';
import { getAvatarColor } from '../../constants/theme';
import { TYPE, ROUND, SIZE } from '../../constants/design';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface AvatarProps {
  name: string;
  size?: AvatarSize;
  color?: string;
  style?: ViewStyle;
  showOnline?: boolean;
  onlineBorderColor?: string;
}

const SIZES: Record<AvatarSize, number> = {
  xs:   SIZE.avatarXs,
  sm:   SIZE.avatarSm,
  md:   SIZE.avatarMd,
  lg:   SIZE.avatarLg,
  xl:   SIZE.avatarXl,
  '2xl': SIZE.avatar2xl,
};

const FONT_SIZES: Record<AvatarSize, number> = {
  xs:   TYPE.size.xs,
  sm:   TYPE.size.sm,
  md:   TYPE.size.base,
  lg:   TYPE.size.xl,
  xl:   TYPE.size['3xl'],
  '2xl': TYPE.size['4xl'],
};

export function getInitials(name: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function Avatar({
  name, size = 'md', color, style,
  showOnline = false, onlineBorderColor = '#FFFFFF',
}: AvatarProps) {
  const dim = SIZES[size];
  const fontSize = FONT_SIZES[size];
  const bg = color || getAvatarColor(name);
  const initials = getInitials(name);

  return (
    <View style={[style, { position: 'relative', width: dim, height: dim }]}>
      <View style={[
        styles.avatar,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: bg,
        },
      ]}>
        <Text style={[styles.initials, { fontSize }]}>
          {initials}
        </Text>
      </View>

      {showOnline && (
        <View style={[
          styles.onlineDot,
          {
            borderColor: onlineBorderColor,
            backgroundColor: '#00C853',
            width: dim * 0.25,
            height: dim * 0.25,
            borderRadius: dim * 0.125,
            bottom: 0,
            right: 0,
          },
        ]} />
      )}
    </View>
  );
}

// Large call screen avatar with pulse
export function CallAvatar({
  name, color, pulse = false, size = 130,
}: {
  name: string; color?: string; pulse?: boolean; size?: number;
}) {
  const bg = color || getAvatarColor(name);
  const initials = getInitials(name);
  const fontSize = size * 0.38;

  return (
    <View style={[
      styles.avatar,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
      },
    ]}>
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  onlineDot: {
    position: 'absolute',
    borderWidth: 2,
  },
});