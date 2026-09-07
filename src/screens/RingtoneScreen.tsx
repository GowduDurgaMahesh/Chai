import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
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
          S.row,
          { borderBottomColor: T.divider, backgroundColor: T.navBg },
          isSelected && { backgroundColor: T.answerGreen + '08' },
          index === RINGTONES.length - 1 && { borderBottomWidth: 0 },
        ]}
        onPress={() => setSelected(item.name)}
        activeOpacity={0.7}
        accessibilityLabel={item.name}
        accessibilityRole="radio"
        accessibilityState={{ selected: isSelected }}
      >
        {/* Music icon */}
        <View style={[S.iconBox, {
          backgroundColor: isSelected ? T.answerGreen + '18' : T.surface,
        }]}>
          <Icon
            name={ICONS.ringtone}
            size={18}
            color={isSelected ? T.answerGreen : T.textSecondary}
          />
        </View>

        {/* Name */}
        <Text
          style={[
            S.ringtoneName,
            {
              color: isSelected ? T.answerGreen : T.textPrimary,
              fontWeight: isSelected ? '600' : '400',
            },
          ]}
          numberOfLines={1}
        >
          {item.name}
        </Text>

        {/* Selected dot */}
        {isSelected && (
          <View style={[S.selectedDot, { backgroundColor: T.answerGreen }]} />
        )}

        {/* Play button */}
        <TouchableOpacity
          style={[S.playBtn, { backgroundColor: T.surface }]}
          onPress={() => handlePlay(item.name)}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
          accessibilityLabel={isPlaying ? `Stop ${item.name}` : `Play ${item.name}`}
        >
          <Icon
            name={isPlaying ? ICONS.pause : ICONS.play}
            size={14}
            color={T.textSecondary}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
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
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Ringtone</Text>
        <View style={S.backBtn} />
      </View>

      {/* List */}
      <FlatList
        data={RINGTONES}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.listContent}
      />

      {/* Save Button */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <TouchableOpacity
          style={[S.saveBtn, { backgroundColor: T.answerGreen }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
          accessibilityLabel="Save selection"
          accessibilityRole="button"
        >
          <Text style={S.saveBtnText}>Save Selection</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  backBtn: { width: TOUCH.sm, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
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
    width: rw(36), height: rw(36), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  ringtoneName: { flex: 1, fontSize: FONT.md },
  selectedDot: { width: rs(8), height: rs(8), borderRadius: rs(4), flexShrink: 0 },
  playBtn: {
    width: TOUCH.sm, height: TOUCH.sm, borderRadius: rw(17),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderTopWidth: 1,
  },
  saveBtn: {
    minHeight: TOUCH.lg, borderRadius: RADIUS.pill,
    alignItems: 'center', justifyContent: 'center',
    elevation: 4, paddingVertical: SPACING.md,
  },
  saveBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
});