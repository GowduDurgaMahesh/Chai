import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, SCREEN_W, rw, rs } from '../constants/responsive';

// ─── Key definitions ──────────────────────────────────────────────────────────
const ROWS = [
  [
    { digit: '1', sub: '' },
    { digit: '2', sub: 'ABC' },
    { digit: '3', sub: 'DEF' },
  ],
  [
    { digit: '4', sub: 'GHI' },
    { digit: '5', sub: 'JKL' },
    { digit: '6', sub: 'MNO' },
  ],
  [
    { digit: '7', sub: 'PQRS' },
    { digit: '8', sub: 'TUV' },
    { digit: '9', sub: 'WXYZ' },
  ],
  [
    { digit: '*', sub: '' },
    { digit: '0', sub: '+' },
    { digit: '#', sub: '' },
  ],
];

// ─── Key button ───────────────────────────────────────────────────────────────
interface KeyBtnProps {
  digit: string;
  sub: string;
  size: number;
  onPress: (d: string) => void;
  onLongPress?: (d: string) => void;
  textColor: string;
  subColor: string;
  bgColor: string;
}

function KeyBtn({ digit, sub, size, onPress, onLongPress, textColor, subColor, bgColor }: KeyBtnProps) {
  const isSymbol = digit === '*' || digit === '#';
  return (
    <TouchableOpacity
      style={[
        KB.btn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColor,
        },
      ]}
      onPress={() => { Vibration.vibrate(10); onPress(digit); }}
      onLongPress={() => onLongPress?.(digit)}
      delayLongPress={400}
      activeOpacity={0.55}
      accessibilityLabel={digit}
      accessibilityRole="button"
    >
      <Text style={[
        KB.digit,
        {
          color: textColor,
          fontSize: isSymbol ? FONT.xl : FONT.xxl,
          fontWeight: isSymbol ? '400' : '300',
        },
      ]}>
        {digit}
      </Text>
      {sub ? (
        <Text style={[KB.sub, { color: subColor }]}>{sub}</Text>
      ) : null}
    </TouchableOpacity>
  );
}

const KB = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(1),
  },
  digit: { letterSpacing: 0.5 },
  sub: { fontSize: rs(9), fontWeight: '600', letterSpacing: 1.2, marginTop: rs(-2) },
});

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function DialPadScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [num, setNum] = useState('');
  const deleteTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleKey = useCallback((k: string) => {
    setNum(n => (n + k).slice(0, 15));
  }, []);

  const handleLongPress0 = useCallback(() => {
    // Long press 0 → insert +
    setNum(n => (n + '+').slice(0, 15));
    Vibration.vibrate(20);
  }, []);

  const handleDelete = useCallback(() => {
    setNum(n => n.slice(0, -1));
    Vibration.vibrate(10);
  }, []);

  const handleLongPressDelete = useCallback(() => {
    // Long press delete → clear all
    setNum('');
    Vibration.vibrate(40);
  }, []);

  const handleCall = useCallback(() => {
    if (!num) return;
    navigation.navigate('Setup');
  }, [num, navigation]);

  // Key button size — responsive, fit 3 per row with gap
  const GAP = SPACING.md;
  const H_PAD = SPACING.xl * 2;
  const KEY_SIZE = Math.min(
    Math.floor((SCREEN_W - H_PAD - GAP * 2) / 3),
    rw(76)
  );

  // Call button size
  const CALL_SIZE = Math.min(rw(68), SCREEN_W * 0.18);

  // Format display number with spaces for readability
  const displayNum = num.replace(/(\d{3})(?=\d)/g, '$1 ').trim();

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* ── Header ── */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Keypad</Text>
        <View style={S.headerSide} />
      </View>

      {/* ── Number display ── */}
      <View style={S.displayRow}>
        <Text
          style={[
            S.displayText,
            { color: num ? T.textPrimary : T.textMuted },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          accessibilityLabel={num ? `Dialing: ${num}` : 'Enter a number'}
        >
          {displayNum || 'Enter number'}
        </Text>

        {/* Backspace — only when there is a number */}
        {num.length > 0 ? (
          <TouchableOpacity
            style={[S.backspaceBtn, { backgroundColor: T.surface }]}
            onPress={handleDelete}
            onLongPress={handleLongPressDelete}
            delayLongPress={500}
            hitSlop={HIT_SLOP}
            activeOpacity={0.6}
            accessibilityLabel="Delete last digit"
            accessibilityRole="button"
          >
            <Icon name={ICONS.backspace} size={20} color={T.textSecondary} />
          </TouchableOpacity>
        ) : (
          <View style={S.backspaceBtn} />
        )}
      </View>

      {/* ── Dial grid ── */}
      <View style={S.gridWrapper}>
        {ROWS.map((row, ri) => (
          <View key={ri} style={[S.gridRow, { gap: GAP }]}>
            {row.map(({ digit, sub }) => (
              <KeyBtn
                key={digit}
                digit={digit}
                sub={digit === '0' ? '+' : sub}
                size={KEY_SIZE}
                onPress={handleKey}
                onLongPress={digit === '0' ? handleLongPress0 : undefined}
                textColor={T.textPrimary}
                subColor={T.textMuted}
                bgColor={T.surface}
              />
            ))}
          </View>
        ))}
      </View>

      {/* ── Bottom — call button ── */}
      <View style={S.bottomRow}>
        {/* Left slot — empty, keeps call centred */}
        <View style={{ width: CALL_SIZE }} />

        {/* Call button */}
        <TouchableOpacity
          style={[
            S.callBtn,
            {
              width: CALL_SIZE,
              height: CALL_SIZE,
              borderRadius: CALL_SIZE / 2,
              backgroundColor: num ? T.answerGreen : T.surface,
              elevation: num ? 6 : 0,
              shadowColor: T.answerGreen,
              shadowOpacity: num ? 0.4 : 0,
              shadowOffset: { width: 0, height: 4 },
              shadowRadius: 12,
            },
          ]}
          onPress={handleCall}
          activeOpacity={0.85}
          disabled={!num}
          accessibilityLabel={num ? 'Start call' : 'Enter a number to call'}
          accessibilityRole="button"
        >
          <Icon
            name={ICONS.call}
            size={rs(26)}
            color={num ? '#FFF' : T.textMuted}
          />
        </TouchableOpacity>

        {/* Right slot — contacts shortcut */}
        <TouchableOpacity
          style={[
            S.contactsBtn,
            { width: CALL_SIZE, backgroundColor: T.surface },
          ]}
          onPress={() => navigation.navigate('Contacts')}
          activeOpacity={0.7}
          accessibilityLabel="Open contacts"
          accessibilityRole="button"
        >
          <Icon name={ICONS.contacts} size={rs(22)} color={T.textSecondary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerSide: {
    width: TOUCH.sm,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: FONT.lg,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },

  // Number display
  displayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
    minHeight: rw(64),
  },
  displayText: {
    flex: 1,
    fontSize: FONT.xxxl,
    fontWeight: '300',
    letterSpacing: rs(3),
    textAlign: 'center',
  },
  backspaceBtn: {
    width: TOUCH.sm,
    height: TOUCH.sm,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Grid
  gridWrapper: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  // Bottom
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  callBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactsBtn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
});