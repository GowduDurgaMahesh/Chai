import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

export default function DialPadScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [num, setNum] = useState('');

  const handleKey = (k: string) => setNum(n => (n + k).slice(0, 15));
  const handleDelete = () => setNum(n => n.slice(0, -1));

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Keypad</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Number Display */}
      <View style={styles.numDisplay}>
        <Text
          style={[styles.numText, { color: T.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {num || ' '}
        </Text>
      </View>

      {/* Dial Pad Grid */}
      <View style={styles.gridWrapper}>
        {KEYS.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map(k => (
              <TouchableOpacity
                key={k}
                style={[styles.key, { backgroundColor: T.navBg }]}
                onPress={() => handleKey(k)}
                activeOpacity={0.6}
              >
                <Text style={[styles.keyText, { color: T.textPrimary }]}>{k}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Action Row */}
      <View style={styles.actionRow}>
        {/* Empty left slot */}
        <View style={styles.actionSlot} />

        {/* Call Button */}
        <TouchableOpacity
          style={[
            styles.callBtn,
            { backgroundColor: T.answerGreen, shadowColor: T.answerGreen },
            !num && styles.disabled,
          ]}
          onPress={() => {
            if (!num) return;
            navigation.navigate('Setup');
          }}
          activeOpacity={0.85}
          disabled={!num}
        >
          <Text style={styles.callBtnIcon}>📞</Text>
        </TouchableOpacity>

        {/* Backspace */}
        <View style={styles.actionSlot}>
          {num.length > 0 && (
            <TouchableOpacity
              style={[styles.deleteBtn, { backgroundColor: T.surface }]}
              onPress={handleDelete}
              activeOpacity={0.7}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.deleteBtnIcon, { color: T.textSecondary }]}>⌫</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  backBtn: { width: TOUCH.sm, alignItems: 'flex-start' },
  backIcon: { fontSize: FONT.xxl },
  headerTitle: {
    flex: 1,
    fontSize: FONT.lg,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  headerRight: { width: TOUCH.sm },
  numDisplay: {
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.xl,
    alignItems: 'center',
    minHeight: rw(72),
    justifyContent: 'center',
  },
  numText: {
    fontSize: FONT.display,
    fontWeight: '300',
    letterSpacing: rs(4),
  },
  gridWrapper: {
    paddingHorizontal: SPACING.xl,
    gap: rs(2),
    flex: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: rs(2),
  },
  key: {
    flex: 1,
    aspectRatio: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  keyText: { fontSize: FONT.xxl, fontWeight: '300' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.xl,
    paddingBottom: SPACING.xxl,
  },
  actionSlot: {
    width: rw(56),
    height: rw(56),
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    width: rw(68),
    height: rw(68),
    borderRadius: rw(34),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  callBtnIcon: { fontSize: FONT.xxl },
  deleteBtn: {
    width: rw(48),
    height: rw(48),
    borderRadius: rw(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnIcon: { fontSize: FONT.xl },
  disabled: { opacity: 0.4 },
});