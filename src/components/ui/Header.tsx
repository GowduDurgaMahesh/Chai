import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ViewStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../constants/theme';
import { TYPE, SPACE, SIZE, HIT } from '../../constants/design';

interface HeaderProps {
  title: string;
  leftAction?: {
    label?: string;
    icon?: string;
    onPress?: () => void;
  };
  rightAction?: {
    label: string;
    onPress: () => void;
    color?: string;
    loading?: boolean;
  };
  border?: boolean;
  style?: ViewStyle;
}

export default function Header({
  title,
  leftAction,
  rightAction,
  border = true,
  style,
}: HeaderProps) {
  const T = useTheme();
  const navigation = useNavigation();

  const handleLeft = leftAction?.onPress || (() => navigation.goBack());

  return (
    <View style={[
      styles.header,
      {
        backgroundColor: T.navBg,
        borderBottomColor: T.divider,
        borderBottomWidth: border ? 1 : 0,
      },
      style,
    ]}>
      {/* Left */}
      <TouchableOpacity
        style={styles.sideSlot}
        onPress={handleLeft}
        hitSlop={HIT}
        activeOpacity={0.7}
      >
        {leftAction?.icon ? (
          <Text style={[styles.iconBtn, { color: T.textPrimary }]}>
            {leftAction.icon}
          </Text>
        ) : leftAction?.label ? (
          <Text style={[styles.textBtn, { color: T.blue }]}>
            {leftAction.label}
          </Text>
        ) : (
          <Text style={[styles.backArrow, { color: T.textPrimary }]}>←</Text>
        )}
      </TouchableOpacity>

      {/* Title */}
      <Text
        style={[styles.title, { color: T.textPrimary }]}
        numberOfLines={1}
      >
        {title}
      </Text>

      {/* Right */}
      <View style={styles.sideSlot}>
        {rightAction && (
          <TouchableOpacity
            onPress={rightAction.onPress}
            hitSlop={HIT}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.textBtn,
              { color: rightAction.color || T.answerGreen },
            ]}>
              {rightAction.label}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// Minimal header for modals/sheets
export function ModalHeader({
  title, onClose,
}: { title: string; onClose: () => void }) {
  const T = useTheme();
  return (
    <View style={styles.modalHeader}>
      <View style={[styles.modalHandle, { backgroundColor: T.divider }]} />
      <Text style={[styles.modalTitle, { color: T.textPrimary }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACE[5],
    paddingVertical: SPACE[3],
    minHeight: SIZE.touchLg,
  },
  sideSlot: {
    width: SIZE.touchMd,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: TYPE.size.lg,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  backArrow: {
    fontSize: TYPE.size['2xl'],
    lineHeight: TYPE.size['2xl'] * 1.2,
  },
  iconBtn: {
    fontSize: TYPE.size.lg,
  },
  textBtn: {
    fontSize: TYPE.size.base,
    fontWeight: '600',
  },
  modalHeader: {
    alignItems: 'center',
    paddingTop: SPACE[3],
    paddingBottom: SPACE[4],
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: SPACE[4],
  },
  modalTitle: {
    fontSize: TYPE.size.lg,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});