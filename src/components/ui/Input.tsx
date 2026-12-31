import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ViewStyle, KeyboardTypeOptions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../constants/theme';
import { TYPE, SPACE, ROUND, SIZE, HIT } from '../../constants/design';

interface InputProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  secure?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  returnKeyType?: 'done' | 'next' | 'search' | 'go';
  onSubmitEditing?: () => void;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  editable?: boolean;
  autoFocus?: boolean;
  style?: ViewStyle;
  rightElement?: React.ReactNode;
}

export default function Input({
  value, onChangeText, placeholder, label, error,
  secure = false, keyboardType = 'default',
  autoCapitalize = 'none', returnKeyType = 'next',
  onSubmitEditing, multiline = false, numberOfLines,
  maxLength, editable = true, autoFocus = false,
  style, rightElement,
}: InputProps) {
  const T = useTheme();
  const [focused, setFocused] = useState(false);
  const [showSecure, setShowSecure] = useState(false);

  const borderColor = error
    ? T.endRed
    : focused
      ? T.blue
      : T.divider;

  return (
    <View style={[styles.wrapper, style]}>
      {label && (
        <Text style={[styles.label, { color: focused ? T.blue : T.textMuted }]}>
          {label}
        </Text>
      )}

      <View style={[
        styles.inputBox,
        {
          backgroundColor: editable ? T.surface : T.divider,
          borderColor,
          borderWidth: focused ? 2 : 1.5,
        },
        multiline && styles.multiline,
      ]}>
        <TextInput
          style={[
            styles.input,
            { color: editable ? T.textPrimary : T.textMuted },
            multiline && styles.multilineInput,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={T.textMuted}
          secureTextEntry={secure && !showSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          editable={editable}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
        />

        {secure && (
          <TouchableOpacity
            onPress={() => setShowSecure(!showSecure)}
            style={styles.rightBtn}
            hitSlop={HIT}
          >
            <Ionicons
              name={showSecure ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={T.textMuted}
            />
          </TouchableOpacity>
        )}

        {!secure && rightElement && (
          <View style={styles.rightBtn}>{rightElement}</View>
        )}
      </View>

      {error && (
        <Text style={[styles.errorText, { color: T.endRed }]}>{error}</Text>
      )}

      {multiline && maxLength && (
        <Text style={[styles.charCount, { color: T.textMuted }]}>
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: SPACE[1] },
  label: {
    fontSize: TYPE.size.xs,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: SPACE[1],
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: ROUND.md,
    paddingHorizontal: SPACE[4],
    minHeight: SIZE.inputHeight,
    overflow: 'hidden',
  },
  multiline: {
    alignItems: 'flex-start',
    paddingVertical: SPACE[3],
    minHeight: 90,
  },
  input: {
    flex: 1,
    fontSize: TYPE.size.base,
    paddingVertical: SPACE[3],
  },
  multilineInput: {
    paddingTop: SPACE[1],
    textAlignVertical: 'top',
  },
  rightBtn: {
    padding: SPACE[1],
    marginLeft: SPACE[2],
  },
  errorText: {
    fontSize: TYPE.size.xs,
    marginTop: SPACE[1],
    marginLeft: SPACE[1],
  },
  charCount: {
    fontSize: TYPE.size.xs,
    textAlign: 'right',
    marginTop: SPACE[1],
  },
});