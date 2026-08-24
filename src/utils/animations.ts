import { useRef, useCallback } from 'react';
import { Animated, Easing } from 'react-native';

// ─── DURATIONS ────────────────────────────────────────────────────────────────
export const DUR = {
  instant: 100,
  fast:    150,
  normal:  220,
  slow:    350,
} as const;

// ─── EASINGS ──────────────────────────────────────────────────────────────────
export const EASE = {
  out:    Easing.out(Easing.cubic),
  in:     Easing.in(Easing.cubic),
  inOut:  Easing.inOut(Easing.cubic),
  spring: Easing.out(Easing.back(1.5)),
  bounce: Easing.bounce,
} as const;

// ─── FADE IN ──────────────────────────────────────────────────────────────────
export function useFadeIn(duration = DUR.normal, delay = 0) {
  const opacity = useRef(new Animated.Value(0)).current;

  const play = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration,
      delay,
      easing: EASE.out,
      useNativeDriver: true,
    }).start();
  }, []);

  return { opacity, play };
}

// ─── SLIDE UP ─────────────────────────────────────────────────────────────────
export function useSlideUp(distance = 24, duration = DUR.normal, delay = 0) {
  const translateY = useRef(new Animated.Value(distance)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const play = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: EASE.out,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: EASE.out,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return { translateY, opacity, play };
}

// ─── STAGGERED CHILDREN ───────────────────────────────────────────────────────
export function useStaggeredFade(count: number, stagger = 60) {
  const anims = useRef(
    Array.from({ length: count }, () => new Animated.Value(0))
  ).current;

  const play = useCallback(() => {
    Animated.stagger(
      stagger,
      anims.map(anim =>
        Animated.timing(anim, {
          toValue: 1,
          duration: DUR.normal,
          easing: EASE.out,
          useNativeDriver: true,
        })
      )
    ).start();
  }, []);

  return { anims, play };
}

// ─── PRESS SCALE ──────────────────────────────────────────────────────────────
export function usePressScale(scale = 0.96) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: scale,
      duration: DUR.instant,
      easing: EASE.inOut,
      useNativeDriver: true,
    }).start();
  }, []);

  const onPressOut = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: DUR.fast,
      easing: EASE.spring,
      useNativeDriver: true,
    }).start();
  }, []);

  return { scaleAnim, onPressIn, onPressOut };
}

// ─── FAB MOUNT ────────────────────────────────────────────────────────────────
export function useFabMount(delay = 300) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const play = useCallback(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 6,
        delay,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: DUR.fast,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return { scale, opacity, play };
}

// ─── SHAKE (for validation errors) ───────────────────────────────────────────
export function useShake() {
  const translateX = useRef(new Animated.Value(0)).current;

  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(translateX, { toValue: 8,  duration: 55, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: 6,  duration: 55, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: -6, duration: 55, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: 3,  duration: 55, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: 0,  duration: 55, useNativeDriver: true }),
    ]).start();
  }, []);

  return { translateX, shake };
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
export function useToast() {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  const show = useCallback((callback?: () => void) => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: DUR.fast,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: DUR.fast,
        easing: EASE.out,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: DUR.fast,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 16,
          duration: DUR.fast,
          useNativeDriver: true,
        }),
      ]).start(() => {
        callback?.();
        translateY.setValue(16);
      });
    }, 2200);
  }, []);

  return { opacity, translateY, show };
}

// ─── BOTTOM SHEET SLIDE ───────────────────────────────────────────────────────
export function useBottomSheet(height = 400) {
  const translateY = useRef(new Animated.Value(height)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const open = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: DUR.normal,
        easing: EASE.out,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: DUR.normal,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const close = useCallback((callback?: () => void) => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: height,
        duration: DUR.fast,
        easing: EASE.in,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: DUR.fast,
        useNativeDriver: true,
      }),
    ]).start(() => callback?.());
  }, []);

  return { translateY, backdropOpacity, open, close };
}

// ─── MODAL SCALE ─────────────────────────────────────────────────────────────
export function useModalScale() {
  const scale = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const open = useCallback(() => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: DUR.normal,
        easing: EASE.spring,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: DUR.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return { scale, opacity, open };
}