import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const RINGTONES = [
  { id: '1', name: 'Default' },
  { id: '2', name: 'Classic Bell' },
  { id: '3', name: 'Digital Wave' },
  { id: '4', name: 'Soft Chime' },
  { id: '5', name: 'Morning Breeze' },
  { id: '6', name: 'Jazz Ring' },
  { id: '7', name: 'Nature Sounds' },
  { id: '8', name: 'Simple Tone' },
];

export default function RingtoneScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [selected, setSelected] = useState('Default');
  const [playing, setPlaying] = useState<string | null>(null);

  const handlePlay = (name: string) => {
    setPlaying(p => p === name ? null : name);
  };

  const renderItem = ({ item, index }: { item: typeof RINGTONES[0]; index: number }) => {
    const isSelected = selected === item.name;
    const isPlaying = playing === item.name;
    return (
      <TouchableOpacity
        style={[
          styles.row,
          { borderBottomColor: T.divider, backgroundColor: T.navBg },
          isSelected && { backgroundColor: T.answerGreen + '08' },
          index === RINGTONES.length - 1 && { borderBottomWidth: 0 },
        ]}
        onPress={() => setSelected(item.name)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconBox, { backgroundColor: T.answerGreen + '14' }]}>
          <Text style={styles.iconText}>🎵</Text>
        </View>

        <Text
          style={[
            styles.ringtoneName,
            { color: isSelected ? T.answerGreen : T.textPrimary },
            isSelected && { fontWeight: '600' },
          ]}
          numberOfLines={1}
        >
          {item.name}
        </Text>

        <TouchableOpacity
          style={[styles.playBtn, { backgroundColor: T.surface }]}
          onPress={() => handlePlay(item.name)}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
        >
          <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>

        {isSelected && (
          <View style={[styles.selectedDot, { backgroundColor: T.answerGreen }]} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Ringtone</Text>
        <View style={styles.headerRight} />
      </View>

      {/* List */}
      <FlatList
        data={RINGTONES}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />

      {/* Save Button */}
      <SafeAreaView
        edges={['bottom']}
        style={[styles.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: T.answerGreen }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>Save Selection</Text>
        </TouchableOpacity>
      </SafeAreaView>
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
  listContent: { flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
    minHeight: TOUCH.lg,
  },
  iconBox: {
    width: rw(36),
    height: rw(36),
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: { fontSize: FONT.lg },
  ringtoneName: { flex: 1, fontSize: FONT.md },
  playBtn: {
    width: TOUCH.sm,
    height: TOUCH.sm,
    borderRadius: rw(17),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  playIcon: { fontSize: FONT.sm },
  selectedDot: {
    width: rs(9),
    height: rs(9),
    borderRadius: rs(5),
    flexShrink: 0,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderTopWidth: 1,
  },
  saveBtn: {
    minHeight: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    paddingVertical: SPACING.md,
  },
  saveBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
});