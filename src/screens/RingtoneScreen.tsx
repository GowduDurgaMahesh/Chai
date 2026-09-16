import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Audio } from 'expo-av';
import { useTheme } from '../constants/theme';
import { useStrings } from '../localization/LocalizationContext';
import { Icon, ICONS } from '../components/ui';
import {
  RINGTONES, RingtoneOption,
  getSavedRingtone, saveRingtone,
  playRingtone, stopCurrentRingtone,
} from '../services/ringtone';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

export default function RingtoneScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();

  const [selectedId, setSelectedId] = useState('default');
  const [savedId, setSavedId] = useState('default');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Load saved ringtone on mount
  useEffect(() => {
    getSavedRingtone().then(r => {
      setSelectedId(r.id);
      setSavedId(r.id);
    });
    // Stop audio when leaving screen
    return () => {
      stopCurrentRingtone();
    };
  }, []);

  const handlePreview = useCallback(async (item: RingtoneOption) => {
    // If already playing this one — stop it
    if (playingId === item.id) {
      await stopCurrentRingtone();
      setPlayingId(null);
      soundRef.current = null;
      return;
    }

    // Stop whatever is playing
    await stopCurrentRingtone();
    setPlayingId(null);
    setErrorId(null);
    setLoadingId(item.id);

    try {
      const sound = await playRingtone(item.uri, { loop: false, volume: 1.0 });

      if (!sound) {
        setErrorId(item.id);
        setLoadingId(null);
        return;
      }

      soundRef.current = sound;
      setPlayingId(item.id);
      setLoadingId(null);

      // Auto-clear playing state when audio finishes
      sound.setOnPlaybackStatusUpdate(status => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
          soundRef.current = null;
        }
      });
    } catch {
      setErrorId(item.id);
      setLoadingId(null);
    }
  }, [playingId]);

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    setErrorId(null);
  }, []);

  const handleSave = useCallback(async () => {
    await stopCurrentRingtone();
    setPlayingId(null);
    await saveRingtone(selectedId);
    setSavedId(selectedId);
    navigation.goBack();
  }, [selectedId, navigation]);

  // Determine button state for each row
  const getPreviewIcon = (item: RingtoneOption) => {
    if (loadingId === item.id) return null; // show spinner
    if (playingId === item.id) return ICONS.pause;
    return ICONS.play;
  };

  const renderItem = ({ item, index }: { item: RingtoneOption; index: number }) => {
    const isSelected = selectedId === item.id;
    const isSaved = savedId === item.id;
    const isPlaying = playingId === item.id;
    const isLoading = loadingId === item.id;
    const hasError = errorId === item.id;
    const isLast = index === RINGTONES.length - 1;

    return (
      <TouchableOpacity
        style={[
          S.row,
          {
            borderBottomColor: T.divider,
            backgroundColor: isSelected ? T.answerGreen + '08' : T.navBg,
          },
          !isLast && S.rowBorder,
        ]}
        onPress={() => handleSelect(item.id)}
        activeOpacity={0.7}
        accessibilityRole="radio"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={item.name}
      >
        {/* Left icon */}
        <View style={[S.iconBox, {
          backgroundColor: isSelected ? T.answerGreen + '18' : T.surface,
        }]}>
          <Icon
            name={ICONS.ringtone}
            size={18}
            color={isSelected ? T.answerGreen : T.textSecondary}
          />
        </View>

        {/* Name + status */}
        <View style={S.rowInfo}>
          <Text style={[
            S.ringtoneName,
            {
              color: isSelected ? T.answerGreen : T.textPrimary,
              fontWeight: isSelected ? '600' : '400',
            },
          ]} numberOfLines={1}>
            {item.name}
          </Text>
          {hasError && (
            <Text style={[S.errorText, { color: T.endRed }]}>
              Playback unavailable
            </Text>
          )}
          {isSaved && !isSelected && (
            <Text style={[S.savedLabel, { color: T.textMuted }]}>
              Current
            </Text>
          )}
        </View>

        {/* Selected checkmark */}
        {isSelected && (
          <View style={[S.selectedDot, { backgroundColor: T.answerGreen }]} />
        )}

        {/* Preview button */}
        <TouchableOpacity
          style={[
            S.previewBtn,
            {
              backgroundColor: isPlaying
                ? T.answerGreen + '18'
                : hasError
                  ? T.endRed + '12'
                  : T.surface,
              borderColor: isPlaying
                ? T.answerGreen + '40'
                : hasError
                  ? T.endRed + '30'
                  : T.divider,
            },
          ]}
          onPress={() => handlePreview(item)}
          activeOpacity={0.7}
          hitSlop={HIT_SLOP}
          accessibilityLabel={isPlaying ? `Stop ${item.name}` : `Preview ${item.name}`}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={T.answerGreen} />
          ) : hasError ? (
            <Icon name={ICONS.warning} size={14} color={T.endRed} />
          ) : (
            <Icon
              name={getPreviewIcon(item) ?? ICONS.play}
              size={14}
              color={isPlaying ? T.answerGreen : T.textSecondary}
            />
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const hasChanges = selectedId !== savedId;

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
          onPress={async () => {
            await stopCurrentRingtone();
            navigation.goBack();
          }}
          style={S.backBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.ringtoneTitle}</Text>
        <View style={S.backBtn} />
      </View>

      {/* Info banner */}
      <View style={[S.infoBanner, { backgroundColor: T.surface, borderBottomColor: T.divider }]}>
        <Icon name={ICONS.info} size={14} color={T.textMuted} />
        <Text style={[S.infoText, { color: T.textMuted }]}>
          Tap a ringtone to select. Tap the play button to preview.
        </Text>
      </View>

      {/* List */}
      <FlatList
        data={RINGTONES}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[S.listContent, { backgroundColor: T.navBg }]}
      />

      {/* Save Button */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <TouchableOpacity
          style={[
            S.saveBtn,
            {
              backgroundColor: hasChanges ? T.answerGreen : T.surface,
              borderWidth: hasChanges ? 0 : 1,
              borderColor: T.divider,
            },
          ]}
          onPress={handleSave}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={t.saveSelection}
        >
          <Text style={[
            S.saveBtnText,
            { color: hasChanges ? '#FFF' : T.textMuted },
          ]}>
            {hasChanges ? t.saveSelection : 'No changes'}
          </Text>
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
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  infoText: { fontSize: FONT.xs, flex: 1, lineHeight: rs(18) },
  listContent: { flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
    minHeight: TOUCH.lg,
  },
  rowBorder: { borderBottomWidth: 1 },
  iconBox: {
    width: rw(36), height: rw(36), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: rs(2) },
  ringtoneName: { fontSize: FONT.md },
  errorText: { fontSize: FONT.xs },
  savedLabel: { fontSize: FONT.xs },
  selectedDot: {
    width: rs(8), height: rs(8), borderRadius: rs(4), flexShrink: 0,
  },
  previewBtn: {
    width: rw(34), height: rw(34), borderRadius: rw(17),
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, borderWidth: 1,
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
  saveBtnText: { fontSize: FONT.md, fontWeight: '600' },
});