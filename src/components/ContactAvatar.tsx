import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { COLORS, getAvatarColor } from '../constants/theme';

interface ContactAvatarProps {
  name: string;
  size?: number;
  isSpeaking?: boolean;
}

export default function ContactAvatar({ name, size = 96, isSpeaking = false }: ContactAvatarProps) {
  const initial = name.charAt(0).toUpperCase();
  const bgColor = getAvatarColor(name);
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const speakingScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isSpeaking) {
      const createRipple = (anim: Animated.Value, delay: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(anim, { toValue: 1, duration: 1800, useNativeDriver: true }),
            Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
          ])
        );
      const r1 = createRipple(ring1, 0);
      const r2 = createRipple(ring2, 500);
      const r3 = createRipple(ring3, 1000);
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(speakingScale, { toValue: 1.05, duration: 600, useNativeDriver: true }),
          Animated.timing(speakingScale, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      r1.start(); r2.start(); r3.start(); pulse.start();
      return () => {
        r1.stop(); r2.stop(); r3.stop(); pulse.stop();
        ring1.setValue(0); ring2.setValue(0); ring3.setValue(0);
        speakingScale.setValue(1);
      };
    }
  }, [isSpeaking]);

  const ringStyle = (anim: Animated.Value, baseSize: number) => ({
    position: 'absolute' as const,
    width: baseSize, height: baseSize, borderRadius: baseSize / 2,
    backgroundColor: COLORS.pulseRing1,
    opacity: anim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.6, 0] }),
    transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
  });

  return (
    <View style={[styles.container, { width: size * 2.5, height: size * 2.5 }]}>
      {isSpeaking && (
        <>
          <Animated.View style={ringStyle(ring3, size)} />
          <Animated.View style={ringStyle(ring2, size)} />
          <Animated.View style={ringStyle(ring1, size)} />
        </>
      )}
      <Animated.View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bgColor, transform: [{ scale: speakingScale }] }]}>
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 12, elevation: 10 },
  initial: { color: '#FFFFFF', fontWeight: '300', letterSpacing: 1 },
});