import React, { useRef, useCallback } from 'react';
import {
  Animated, TouchableWithoutFeedback,
  View, StyleSheet, ViewStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { ROUND, SHADOW, SPACE } from '../../constants/design';
import { DUR, EASE } from '../../utils/animations';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  padding?: number;
  shadow?: keyof typeof SHADOW;
  radius?: number;
  border?: boolean;
  pressScale?: number;
}

export default function Card({
  children, onPress, style,
  padding = SPACE[4],
  shadow = 'sm',
  radius = ROUND.lg,
  border = false,
  pressScale = 0.975,
}: CardProps) {
  const T = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shadowAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: pressScale,
        duration: DUR.instant,
        easing: EASE.inOut,
        useNativeDriver: true,
      }),
      Animated.timing(shadowAnim, {
        toValue: 0.5,
        duration: DUR.instant,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onPressOut = useCallback(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 120,
        friction: 7,
      }),
      Animated.timing(shadowAnim, {
        toValue: 1,
        duration: DUR.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const containerStyle: ViewStyle = {
    backgroundColor: T.navBg,
    borderRadius: radius,
    padding,
    ...(shadow !== 'none' ? (SHADOW[shadow] as ViewStyle) : {}),
    ...(border ? { borderWidth: 1, borderColor: T.divider } : {}),
  };

  if (onPress) {
    return (
      <TouchableWithoutFeedback
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <Animated.View style={[
          styles.base,
          containerStyle,
          { transform: [{ scale: scaleAnim }] },
          style,
        ]}>
          {children}
        </Animated.View>
      </TouchableWithoutFeedback>
    );
  }

  return (
    <View style={[styles.base, containerStyle, style]}>
      {children}
    </View>
  );
}

// ─── Section card (no elevation, flat) ────────────────────────────────────────
export function SectionCard({
  children, style,
}: { children: React.ReactNode; style?: ViewStyle }) {
  const T = useTheme();
  return (
    <View style={[{ backgroundColor: T.navBg }, style]}>
      {children}
    </View>
  );
}

// ─── Info row inside a section ────────────────────────────────────────────────
export function InfoRow({
  children, last = false, style, onPress,
}: {
  children: React.ReactNode;
  last?: boolean;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const T = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    if (!onPress) return;
    Animated.timing(scaleAnim, {
      toValue: 0.985,
      duration: DUR.instant,
      useNativeDriver: true,
    }).start();
  }, [onPress]);

  const onPressOut = useCallback(() => {
    if (!onPress) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 140,
      friction: 7,
    }).start();
  }, [onPress]);

  const inner = (
    <Animated.View style={[
      styles.infoRow,
      { borderBottomColor: T.divider },
      !last && styles.infoRowBorder,
      { transform: [{ scale: scaleAnim }] },
      style,
    ]}>
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <TouchableWithoutFeedback
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        {inner}
      </TouchableWithoutFeedback>
    );
  }

  return inner;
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