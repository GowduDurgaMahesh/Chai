import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Audio } from 'expo-av';
import { useTheme } from '../constants/theme';
import { useStrings } from '../localization/LocalizationContext';
import { Icon, ICONS } from '../components/ui';
import {
  RINGTONES, RingtoneOption,
  getContactRingtone, saveContactRingtone, clearContactRingtone,
  getSavedRingtone, playRingtone, stopCurrentRingtone,
} from '../services/ringtone';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { RootStackParamList } from '../navigation/AppNavigator';

type ContactRingtoneRoute = RouteProp<RootStackParamList, 'ContactRingtone'>;

const USE_GLOBAL = '__global__';

export default function ContactRingtoneScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<ContactRingtoneRoute>();
  const { contactId, contactName } = route.params;
  const T = useTheme();
  const t = useStrings();

  // '__global__' means "use global setting"
  const [selectedId, setSelectedId] = useState<string>(USE_GLOBAL);
  const [savedId, setSavedId] = useState<string>(USE_GLOBAL);
  const [globalRingtoneName, setGlobalRingtoneName] = useState('Default');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  useEffect(() => {
    loadCurrentSetting();
    return () => { stopCurrentRingtone(); };
  }, []);

  const loadCurrentSetting = async () => {
    // Load contact-specific ringtone
    const contactRingtone = await getContactRingtone(contactId);
    // Load global ringtone name for display
    const globalRingtone = await getSavedRingtone();
    setGlobalRingtoneName(globalRingtone.name);

    if (contactRingtone) {
      setSelectedId(contactRingtone.id);
      setSavedId(contactRingtone.id);
    } else {
      setSelectedId(USE_GLOBAL);
      setSavedId(USE_GLOBAL);
    }
  };

  const handlePreview = useCallback(async (item: RingtoneOption) => {
    if (playingId === item.id) {
      await stopCurrentRingtone();
      setPlayingId(null);
      return;
    }
    await stopCurrentRingtone();
    setPlayingId(null);
    setErrorId(null);
    setLoadingId(item.id);
    try {
      const sound = await playRingtone(item.uri, { loop: false, volume: 1.0 });
      if (!sound) { setErrorId(item.id); setLoadingId(null); return; }
      setPlayingId(item.id);
      setLoadingId(null);
      sound.setOnPlaybackStatusUpdate(status => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingId(null);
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
    if (selectedId === USE_GLOBAL) {
      await clearContactRingtone(contactId);
    } else {
      await saveContactRingtone(contactId, selectedId);
    }
    navigation.goBack();
  }, [selectedId, contactId, navigation]);

  const hasChanges = selectedId !== savedId;

  // Build list: "Use global" option + all ringtones
  const listData = [
    { id: USE_GLOBAL, name: `Default (${globalRingtoneName})`, uri: '' },
    ...RINGTONES,
  ];

  const renderItem = ({ item, index }: { item: typeof listData[0]; index: number }) => {
    const isSelected = selectedId === item.id;
    const isGlobalOption = item.id === USE_GLOBAL;
    const isPlaying = playingId === item.id;
    const isLoading = loadingId === item.id;
    const hasError = errorId === item.id;
    const isLast = index === listData.length - 1;
    const isSaved = savedId === item.id;

    return (
      <TouchableOpacity
        style={[
          S.row,
          {
            borderBottomColor: T.divider,
            backgroundColor: isSelected ? T.answerGreen + '08' : T.navBg,
          },
          !isLast && S.rowBorder,
          index === 1 && S.firstRealRow,
        ]}
        onPress={() => handleSelect(item.id)}
        activeOpacity={0.7}
        accessibilityRole="radio"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={item.name}
      >
        {/* Icon */}
        <View style={[S.iconBox, {
          backgroundColor: isSelected ? T.answerGreen + '18' : T.surface,
        }]}>
          <Icon
            name={isGlobalOption ? ICONS.settings : ICONS.ringtone}
            size={18}
            color={isSelected ? T.answerGreen : T.textSecondary}
          />
        </View>

        {/* Name */}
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
          {isSaved && !isSelected && (
            <Text style={[S.savedLabel, { color: T.textMuted }]}>Current</Text>
          )}
          {hasError && (
            <Text style={[S.errorText, { color: T.endRed }]}>Playback unavailable</Text>
          )}
        </View>

        {/* Selected indicator */}
        {isSelected && (
          <View style={[S.selectedDot, { backgroundColor: T.answerGreen }]} />
        )}

        {/* Preview button — only for real ringtones */}
        {!isGlobalOption && (
          <TouchableOpacity
            style={[
              S.previewBtn,
              {
                backgroundColor: isPlaying ? T.answerGreen + '18' : hasError ? T.endRed + '12' : T.surface,
                borderColor: isPlaying ? T.answerGreen + '40' : hasError ? T.endRed + '30' : T.divider,
              },
            ]}
            onPress={() => handlePreview(item as RingtoneOption)}
            activeOpacity={0.7}
            hitSlop={HIT_SLOP}
            disabled={isLoading}
            accessibilityLabel={isPlaying ? `Stop ${item.name}` : `Preview ${item.name}`}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={T.answerGreen} />
            ) : hasError ? (
              <Icon name={ICONS.warning} size={14} color={T.endRed} />
            ) : (
              <Icon
                name={isPlaying ? ICONS.pause : ICONS.play}
                size={14}
                color={isPlaying ? T.answerGreen : T.textSecondary}
              />
            )}
          </TouchableOpacity>
        )}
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
          onPress={async () => { await stopCurrentRingtone(); navigation.goBack(); }}
          style={S.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <View style={S.headerCenter}>
          <Text style={[S.headerTitle, { color: T.textPrimary }]}>Ringtone</Text>
          <Text style={[S.headerSub, { color: T.textMuted }]} numberOfLines={1}>
            {contactName}
          </Text>
        </View>
        <View style={S.backBtn} />
      </View>

      {/* Info */}
      <View style={[S.infoBanner, { backgroundColor: T.surface, borderBottomColor: T.divider }]}>
        <Icon name={ICONS.info} size={14} color={T.textMuted} />
        <Text style={[S.infoText, { color: T.textMuted }]}>
          Choose a ringtone for {contactName}. The default uses your global ringtone setting.
        </Text>
      </View>

      {/* List */}
      <FlatList
        data={listData}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[S.listContent, { backgroundColor: T.navBg }]}
      />

      {/* Save */}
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
        >
          <Text style={[S.saveBtnText, { color: hasChanges ? '#FFF' : T.textMuted }]}>
            {hasChanges ? 'Save Ringtone' : 'No changes'}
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
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  headerSub: { fontSize: FONT.xs, marginTop: rs(2) },
  infoBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1,
  },
  infoText: { fontSize: FONT.xs, flex: 1, lineHeight: rs(18) },
  listContent: { flexGrow: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    gap: SPACING.md, minHeight: TOUCH.lg,
  },
  rowBorder: { borderBottomWidth: 1 },
  firstRealRow: { marginTop: SPACING.sm },
  iconBox: {
    width: rw(36), height: rw(36), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: rs(2) },
  ringtoneName: { fontSize: FONT.md },
  savedLabel: { fontSize: FONT.xs },
  errorText: { fontSize: FONT.xs },
  selectedDot: { width: rs(8), height: rs(8), borderRadius: rs(4), flexShrink: 0 },
  previewBtn: {
    width: rw(34), height: rw(34), borderRadius: rw(17),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderWidth: 1,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg, borderTopWidth: 1,
  },
  saveBtn: {
    minHeight: TOUCH.lg, borderRadius: RADIUS.pill,
    alignItems: 'center', justifyContent: 'center',
    elevation: 4, paddingVertical: SPACING.md,
  },
  saveBtnText: { fontSize: FONT.md, fontWeight: '600' },
});