import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';

const KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#'];

export default function DialPadScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [num, setNum] = useState('');

  const handleKey = (k: string) => setNum(n => n + k);
  const handleDelete = () => setNum(n => n.slice(0, -1));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Keypad</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Number Display */}
      <View style={styles.numDisplay}>
        <Text style={[styles.numText, { color: T.textPrimary }]}>
          {num || ' '}
        </Text>
      </View>

      {/* Dial Pad Grid */}
      <View style={[styles.grid, { backgroundColor: T.divider }]}>
        {KEYS.map(k => (
          <TouchableOpacity
            key={k}
            style={[styles.key, { backgroundColor: T.navBg }]}
            onPress={() => handleKey(k)}
            activeOpacity={0.7}
          >
            <Text style={[styles.keyText, { color: T.textPrimary }]}>{k}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bottom Row */}
      <View style={styles.bottomRow}>
        {/* Empty left slot */}
        <View style={{ width: 56 }} />

        {/* Call Button */}
        <TouchableOpacity
          style={[
            styles.callBtn,
            { backgroundColor: T.answerGreen, shadowColor: T.answerGreen },
            !num && { opacity: 0.4 },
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
        <TouchableOpacity
          style={[styles.deleteBtn, { backgroundColor: T.surface }]}
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Text style={[styles.deleteBtnIcon, { color: T.textSecondary }]}>⌫</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40 },
  backIcon: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  numDisplay: {
    paddingHorizontal: 32,
    paddingVertical: 24,
    alignItems: 'center',
  },
  numText: {
    fontSize: 34,
    fontWeight: '300',
    letterSpacing: 5,
    minHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    gap: 1,
    maxHeight: 300,
  },
  key: {
    width: '33.333%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 26, fontWeight: '300' },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 48,
    paddingVertical: 24,
    paddingHorizontal: 32,
  },
  callBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  callBtnIcon: { fontSize: 28 },
  deleteBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnIcon: { fontSize: 22 },
});