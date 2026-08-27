import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../constants/theme';
import { ROUND } from '../../constants/design';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  radius?: number;
  style?: ViewStyle;
}

export default function Skeleton({
  width = '100%', height = 16, radius = ROUND.sm, style,
}: SkeletonProps) {
  const T = useTheme();
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.85],
  });

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius: radius,
          backgroundColor: T.isDark ? '#2A2A2A' : '#E5E7EB',
          opacity,
        },
        style,
      ]}
    />
  );
}

// ─── Pre-built skeleton layouts ────────────────────────────────────────────────

export function SkeletonCallRow() {
  return (
    <View style={sk.callRow}>
      <Skeleton width={44} height={44} radius={22} />
      <View style={sk.callInfo}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={11} style={{ marginTop: 6 }} />
      </View>
      <View style={sk.callRight}>
        <Skeleton width={40} height={11} />
        <Skeleton width={32} height={32} radius={16} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function SkeletonContactRow() {
  return (
    <View style={sk.callRow}>
      <Skeleton width={44} height={44} radius={22} />
      <View style={sk.callInfo}>
        <Skeleton width="50%" height={14} />
        <Skeleton width="30%" height={11} style={{ marginTop: 6 }} />
      </View>
      <Skeleton width={34} height={34} radius={8} />
    </View>
  );
}

export function SkeletonProfileCard() {
  return (
    <View style={sk.profileCard}>
      <Skeleton width={52} height={52} radius={26} />
      <View style={sk.profileInfo}>
        <Skeleton width="50%" height={16} />
        <Skeleton width="70%" height={12} style={{ marginTop: 6 }} />
        <Skeleton width={80} height={20} radius={8} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function SkeletonQuickDial() {
  return (
    <View style={sk.quickDial}>
      {[1, 2, 3, 4].map(i => (
        <View key={i} style={sk.qdItem}>
          <Skeleton width={54} height={54} radius={27} />
          <Skeleton width={40} height={10} style={{ marginTop: 6 }} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonContactDetail() {
  return (
    <View style={sk.contactDetail}>
      <View style={sk.detailHeader}>
        <Skeleton width={96} height={96} radius={48} />
        <Skeleton width="50%" height={22} style={{ marginTop: 12 }} />
        <Skeleton width="30%" height={14} style={{ marginTop: 6 }} />
        <View style={sk.badgeRow}>
          <Skeleton width={60} height={24} radius={12} />
          <Skeleton width={60} height={24} radius={12} />
        </View>
      </View>
      <View style={sk.detailActions}>
        {[1, 2, 3, 4].map(i => (
          <View key={i} style={sk.actionItem}>
            <Skeleton width={52} height={52} radius={26} />
            <Skeleton width={40} height={10} style={{ marginTop: 6 }} />
          </View>
        ))}
      </View>
      {[1, 2, 3].map(i => (
        <View key={i} style={sk.infoRow}>
          <Skeleton width="30%" height={14} />
          <Skeleton width="40%" height={14} />
        </View>
      ))}
    </View>
  );
}

const sk = StyleSheet.create({
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
  },
  callInfo: { flex: 1, gap: 0 },
  callRight: { alignItems: 'flex-end' },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 14,
  },
  profileInfo: { flex: 1 },
  quickDial: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 20,
  },
  qdItem: { alignItems: 'center', width: 58 },
  contactDetail: { padding: 0 },
  detailHeader: { alignItems: 'center', padding: 24 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  detailActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  actionItem: { alignItems: 'center' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
});