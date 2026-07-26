import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';

const RINGTONES = [
  'Default',
  'Classic Bell',
  'Digital Wave',
  'Soft Chime',
  'Morning Breeze',
  'Jazz Ring',
  'Nature Sounds',
  'Simple Tone',
];

export default function RingtoneScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [selected, setSelected] = useState('Default');
  const [playing, setPlaying] = useState<string | null>(null);

  const handlePlay = (name: string) => {
    setPlaying(p => p === name ? null : name);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Ringtone</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Ringtone List */}
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.listCard, { backgroundColor: T.navBg }]}>
          {RINGTONES.map((name, index) => {
            const isSelected = selected === name;
            const isPlaying = playing === name;
            return (
              <TouchableOpacity
                key={name}
                style={[
                  styles.row,
                  { borderBottomColor: T.divider },
                  index === RINGTONES.length - 1 && { borderBottomWidth: 0 },
                  isSelected && { backgroundColor: T.answerGreen + '08' },
                ]}
                onPress={() => setSelected(name)}
                activeOpacity={0.7}
              >
                {/* Music icon */}
                <View style={[styles.iconBox, { backgroundColor: T.answerGreen + '14' }]}>
                  <Text style={styles.iconText}>🎵</Text>
                </View>

                {/* Name */}
                <Text style={[
                  styles.ringtoneName,
                  { color: isSelected ? T.answerGreen : T.textPrimary },
                  isSelected && { fontWeight: '600' },
                ]}>
                  {name}
                </Text>

                {/* Play/Pause button */}
                <TouchableOpacity
                  style={[styles.playBtn, { backgroundColor: T.surface }]}
                  onPress={() => handlePlay(name)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
                </TouchableOpacity>

                {/* Selected dot */}
                {isSelected && (
                  <View style={[styles.selectedDot, { backgroundColor: T.answerGreen }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Save Button */}
      <View style={[styles.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: T.answerGreen }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>Save Selection</Text>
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
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  scroll: { flex: 1 },
  listCard: { marginTop: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 14,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: { fontSize: 17 },
  ringtoneName: { flex: 1, fontSize: 15 },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { fontSize: 13 },
  selectedDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    flexShrink: 0,
  },
  bottomBar: {
    padding: 20,
    paddingBottom: 28,
    borderTopWidth: 1,
  },
  saveBtn: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});