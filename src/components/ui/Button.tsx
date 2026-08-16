import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { TYPE, SPACE, ROUND, SHADOW, SIZE, HIT, COLORS } from '../../constants/design';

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
  loading = false, disabled = false, icon, fullWidth = true,
  style, textStyle,
}: ButtonProps) {
  const T = useTheme();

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
        return {
          ...base,
          backgroundColor: T.answerGreen,
          ...SHADOW.md,
          shadowColor: T.answerGreen,
        };
      case 'secondary':
        return {
          ...base,
          backgroundColor: T.blue,
          ...SHADOW.md,
          shadowColor: T.blue,
        };
      case 'danger':
        return {
          ...base,
          backgroundColor: T.endRed,
          ...SHADOW.md,
          shadowColor: T.endRed,
        };
      case 'ghost':
        return {
          ...base,
          backgroundColor: 'transparent',
        };
      case 'outline':
        return {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: T.divider,
        };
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
    <TouchableOpacity
      style={[
        getContainerStyle(),
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={isDisabled}
      hitSlop={size === 'sm' ? HIT : undefined}
    >
      {loading ? (
        <ActivityIndicator color={getLabelColor()} size="small" />
      ) : (
        <>
          {icon && <Text style={[styles.icon, { fontSize: fontSizes[size] }]}>{icon}</Text>}
          <Text style={[
            styles.label,
            { color: getLabelColor(), fontSize: fontSizes[size] },
            textStyle,
          ]}>
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.55 },
  icon: { lineHeight: 22 },
  label: { fontWeight: '600', letterSpacing: 0.1 },
});