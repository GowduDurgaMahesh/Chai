import React, { useState, useCallback } from 'react';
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

  const handleKey = useCallback((k: string) => {
    setNum(n => (n + k).slice(0, 15));
  }, []);

  const handleDelete = useCallback(() => {
    setNum(n => n.slice(0, -1));
  }, []);

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.backBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={[S.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Keypad</Text>
        <View style={S.backBtn} />
      </View>

      {/* Number display */}
      <View style={S.numDisplay}>
        <Text
          style={[S.numText, { color: T.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          accessibilityLabel={num ? `Entered: ${num}` : 'No number entered'}
        >
          {num || ' '}
        </Text>
      </View>

      {/* Grid */}
      <View style={S.gridWrapper}>
        {KEYS.map((row, rowIndex) => (
          <View key={rowIndex} style={S.row}>
            {row.map(k => (
              <TouchableOpacity
                key={k}
                style={[S.key, { backgroundColor: T.surface }]}
                onPress={() => handleKey(k)}
                activeOpacity={0.55}
                accessibilityLabel={k}
                accessibilityRole="button"
              >
                <Text style={[S.keyText, { color: T.textPrimary }]}>{k}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Action row */}
      <View style={S.actionRow}>
        <View style={S.actionSlot} />

        <TouchableOpacity
          style={[
            S.callBtn,
            { backgroundColor: T.answerGreen },
            !num && S.disabled,
          ]}
          onPress={() => { if (num) navigation.navigate('Setup'); }}
          activeOpacity={0.85}
          disabled={!num}
          accessibilityLabel="Start call"
          accessibilityRole="button"
        >
          <Text style={S.callBtnIcon}>📞</Text>
        </TouchableOpacity>

        <View style={S.actionSlot}>
          {num.length > 0 && (
            <TouchableOpacity
              style={[S.deleteBtn, { backgroundColor: T.surface }]}
              onPress={handleDelete}
              activeOpacity={0.7}
              hitSlop={HIT_SLOP}
              accessibilityLabel="Delete last digit"
              accessibilityRole="button"
            >
              <Text style={[S.deleteBtnIcon, { color: T.textSecondary }]}>⌫</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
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
    textAlign: 'center',
  },
  gridWrapper: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
    gap: rs(2),
  },
  row: {
    flexDirection: 'row',
    gap: rs(2),
  },
  key: {
    flex: 1,
    height: rw(68),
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
    shadowColor: '#00C853',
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