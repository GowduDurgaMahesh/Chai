import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

interface WaveformBarProps {
  isActive: boolean;
  barCount?: number;
  color?: string;
  height?: number;
}

export default function WaveformBar({ isActive, barCount = 5, color = COLORS.blueLight, height = 32 }: WaveformBarProps) {
  const bars = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.2))
  ).current;

  useEffect(() => {
    if (isActive) {
      const animations = bars.map((bar, i) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(i * 80),
            Animated.timing(bar, { toValue: 1, duration: 300 + Math.random() * 200, useNativeDriver: true }),
            Animated.timing(bar, { toValue: 0.2, duration: 300 + Math.random() * 200, useNativeDriver: true }),
          ])
        )
      );
      animations.forEach((a) => a.start());
      return () => {
        animations.forEach((a) => a.stop());
        bars.forEach((b) => b.setValue(0.2));
      };
    } else {
      bars.forEach((b) => {
        Animated.timing(b, { toValue: 0.2, duration: 200, useNativeDriver: true }).start();
      });
    }
  }, [isActive]);

  return (
    <View style={[styles.container, { height }]}>
      {bars.map((bar, i) => (
        <Animated.View
          key={i}
          style={[styles.bar, { backgroundColor: color, height, transform: [{ scaleY: bar }] }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: { width: 4, borderRadius: 2 },
});