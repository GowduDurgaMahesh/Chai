import React, { useRef, useCallback } from 'react';
import {
  Animated, TouchableWithoutFeedback, Text,
  ActivityIndicator, StyleSheet, ViewStyle, TextStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { TYPE, SPACE, ROUND, SHADOW, SIZE, HIT, COLORS } from '../../constants/design';
import { DUR, EASE } from '../../utils/animations';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type BtnSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: BtnSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  label, onPress, variant = 'primary', size = 'lg',
  loading = false, disabled = false, icon,
  fullWidth = true, style, textStyle,
}: ButtonProps) {
  const T = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = useCallback(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.965,
        duration: DUR.instant,
        easing: EASE.inOut,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.88,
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
        friction: 6,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: DUR.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const heights: Record<BtnSize, number> = {
    sm: SIZE.touchSm,
    md: SIZE.touchMd,
    lg: SIZE.touchLg,
  };

  const fontSizes: Record<BtnSize, number> = {
    sm: TYPE.size.sm,
    md: TYPE.size.base,
    lg: TYPE.size.base,
  };

  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {
      height: heights[size],
      borderRadius: ROUND.full,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACE[2],
      paddingHorizontal: SPACE[6],
      ...(fullWidth ? {} : { alignSelf: 'flex-start' as const }),
    };

    switch (variant) {
      case 'primary':
        return { ...base, backgroundColor: T.answerGreen, ...SHADOW.md, shadowColor: T.answerGreen };
      case 'secondary':
        return { ...base, backgroundColor: T.blue, ...SHADOW.md, shadowColor: T.blue };
      case 'danger':
        return { ...base, backgroundColor: T.endRed, ...SHADOW.md, shadowColor: T.endRed };
      case 'ghost':
        return { ...base, backgroundColor: 'transparent' };
      case 'outline':
        return { ...base, backgroundColor: 'transparent', borderWidth: 1.5, borderColor: T.divider };
    }
  };

  const getLabelColor = (): string => {
    switch (variant) {
      case 'primary':
      case 'secondary':
      case 'danger':
        return '#FFFFFF';
      case 'ghost':
        return T.answerGreen;
      case 'outline':
        return T.textSecondary;
    }
  };

  const isDisabled = disabled || loading;

  return (
    <TouchableWithoutFeedback
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={isDisabled}
      hitSlop={size === 'sm' ? HIT : undefined}
    >
      <Animated.View style={[
        getContainerStyle(),
        isDisabled && styles.disabled,
        {
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
        style,
      ]}>
        {loading ? (
          <ActivityIndicator color={getLabelColor()} size="small" />
        ) : (
          <>
            {icon && (
              <Text style={[styles.icon, { fontSize: fontSizes[size], color: getLabelColor() }]}>
                {icon}
              </Text>
            )}
            <Text style={[
              styles.label,
              { color: getLabelColor(), fontSize: fontSizes[size] },
              textStyle,
            ]}>
              {label}
            </Text>
          </>
        )}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.55 },
  icon: { lineHeight: 22 },
  label: { fontWeight: '600', letterSpacing: 0.1 },
});