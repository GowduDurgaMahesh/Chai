import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { useStrings } from '../localization/LocalizationContext';
import { Icon, ICONS, Skeleton, ErrorState } from '../components/ui';
import {
  RINGTONES, RingtoneOption,
  getContactRingtone, saveContactRingtone, clearContactRingtone,
  getSavedRingtone, playRingtone, stopCurrentRingtone,
} from '../services/ringtone';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { RootStackParamList } from '../navigation/AppNavigator';

type ContactRingtoneRoute = RouteProp<RootStackParamList, 'ContactRingtone'>;

const USE_GLOBAL = '__global__';

// Build the list: "Use global" row + real ringtones
interface ListItem extends Partial<RingtoneOption> {
  id: string;
  name: string;
  uri: string;
  isGlobal?: boolean;
}

export default function ContactRingtoneScreen() {
  const navigation = useNavigation<any>();
  const route      = useRoute<ContactRingtoneRoute>();
  const { connectionId, contactName } = route.params;
  const T = useTheme();
  const t = useStrings();

  const [selectedId,        setSelectedId]        = useState<string>(USE_GLOBAL);
  const [savedId,           setSavedId]           = useState<string>(USE_GLOBAL);
  const [globalName,        setGlobalName]        = useState(t.defaultRingtone);
  const [playingId,         setPlayingId]         = useState<string | null>(null);
  const [loadingId,        setLoadingId]        = useState<string | null>(null);
  const [errorIds,          setErrorIds]          = useState<Set<string>>(new Set());
  const [loading,           setLoading]           = useState(true);
  const [loadError,         setLoadError]         = useState(false);
  const [saving,            setSaving]            = useState(false);
  const soundRef = useRef<import('expo-av').Audio.Sound | null>(null);

  useEffect(() => {
    loadCurrentSetting();
    return () => { stopCurrentRingtone(); };
  }, []);

  const loadCurrentSetting = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [contactRingtone, globalRingtone] = await Promise.all([
        getContactRingtone(connectionId),
        getSavedRingtone(),
      ]);
      setGlobalName(globalRingtone.name);
      if (contactRingtone) {
        setSelectedId(contactRingtone.id);
        setSavedId(contactRingtone.id);
      } else {
        setSelectedId(USE_GLOBAL);
        setSavedId(USE_GLOBAL);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const listData: ListItem[] = [
    { id: USE_GLOBAL, name: t.defaultWithGlobal(globalName), uri: '', isGlobal: true },
    ...RINGTONES,
  ];

  // ── Preview ─────────────────────────────────────────────────────────────────
  const handlePreview = useCallback(async (item: ListItem) => {
    if (item.isGlobal || !item.uri) return;

    if (playingId === item.id) {
      await stopCurrentRingtone();
      setPlayingId(null);
      soundRef.current = null;
      return;
    }

    await stopCurrentRingtone();
    soundRef.current = null;
    setPlayingId(null);
    setErrorIds(prev => { const s = new Set(prev); s.delete(item.id); return s; });
    setLoadingId(item.id);

    const sound = await playRingtone(item.uri, { loop: false, volume: 1.0 });
    setLoadingId(null);

    if (!sound) {
      setErrorIds(prev => new Set(prev).add(item.id));
      return;
    }

    soundRef.current = sound;
    setPlayingId(item.id);

    sound.setOnPlaybackStatusUpdate(status => {
      if (status.isLoaded) {
        if (status.didJustFinish) {
          setPlayingId(null);
          soundRef.current = null;
        }
      } else if (status.error) {
        setPlayingId(null);
        soundRef.current = null;
        setErrorIds(prev => new Set(prev).add(item.id));
      }
    });
  }, [playingId]);

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  const hasChanges = selectedId !== savedId;

  const handleSave = useCallback(async () => {
    if (saving) return;
    await stopCurrentRingtone();
    setPlayingId(null);
    soundRef.current = null;
    if (!hasChanges) {
      navigation.goBack();
      return;
    }
    setSaving(true);
    try {
      if (selectedId === USE_GLOBAL) {
        await clearContactRingtone(connectionId);
      } else {
        await saveContactRingtone(connectionId, selectedId);
      }
      navigation.goBack();
    } catch {
      setSaving(false);
      Alert.alert(t.error, t.unexpectedError);
    }
  }, [selectedId, connectionId, navigation, hasChanges, saving, t]);

  // ── Render ───────────────────────────────────────────────────────────────────
  const renderItem = ({ item, index }: { item: ListItem; index: number }) => {
    const isSelected = selectedId === item.id;
    const isSaved    = savedId    === item.id;
    const isPlaying  = playingId  === item.id;
    const isLoading  = loadingId  === item.id;
    const hasError   = errorIds.has(item.id);
    const isGlobal   = !!item.isGlobal;
    const isLast     = index === listData.length - 1;

    return (
      <TouchableOpacity
        style={[
          S.row,
          !isLast && S.rowBorder,
          { borderBottomColor: T.divider },
          isSelected && { backgroundColor: T.answerGreen + '08' },
          index === 1 && { marginTop: SPACING.sm },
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
            name={isGlobal ? ICONS.settings : ICONS.ringtone}
            size={18}
            color={isSelected ? T.answerGreen : T.textSecondary}
          />
        </View>

        {/* Name */}
        <View style={S.rowInfo}>
          <Text
            style={[
              S.ringtoneName,
              {
                color:      isSelected ? T.answerGreen : T.textPrimary,
                fontWeight: isSelected ? '600' : '400',
              },
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          {isSaved && !isSelected && (
            <Text style={[S.subLabel, { color: T.textMuted }]}>{t.current}</Text>
          )}
          {hasError && (
            <Text style={[S.subLabel, { color: T.endRed }]}>{t.unavailableLabel}</Text>
          )}
        </View>

        {/* Selected mark */}
        {isSelected && (
          <Icon name={ICONS.checkmark} size={18} color={T.answerGreen} />
        )}

        {/* Preview — only real ringtones */}
        {!isGlobal && (
          <TouchableOpacity
            style={[
              S.previewBtn,
              {
                backgroundColor: isPlaying
                  ? T.answerGreen + '18'
                  : hasError ? T.endRed + '12' : T.surface,
                borderColor: isPlaying
                  ? T.answerGreen + '45'
                  : hasError ? T.endRed + '35' : T.divider,
              },
            ]}
            onPress={() => handlePreview(item)}
            activeOpacity={0.7}
            hitSlop={HIT_SLOP}
            disabled={isLoading}
            accessibilityLabel={isPlaying ? t.stopNamed(item.name) : t.previewNamed(item.name)}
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
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <View style={S.headerCenter}>
          <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.ringtoneTitle}</Text>
          <Text style={[S.headerSub, { color: T.textMuted }]} numberOfLines={1}>
            {contactName}
          </Text>
        </View>
        <View style={S.headerSide} />
      </View>

      {/* Info */}
      <View style={[S.infoBanner, { backgroundColor: T.surface, borderBottomColor: T.divider }]}>
        <Icon name={ICONS.info} size={14} color={T.textMuted} />
        <Text style={[S.infoText, { color: T.textMuted }]}>
          {t.contactRingtoneHint(contactName)}
        </Text>
      </View>

      {/* List */}
      {loading ? (
        <View style={[S.skeletonWrap, { backgroundColor: T.navBg }]}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <View
              key={i}
              style={[
                S.row,
                i < 6 && { borderBottomWidth: 1, borderBottomColor: T.divider },
              ]}
            >
              <Skeleton width={rw(36)} height={rw(36)} radius={RADIUS.sm} />
              <View style={S.rowInfo}>
                <Skeleton width="55%" height={14} />
              </View>
            </View>
          ))}
        </View>
      ) : loadError ? (
        <ErrorState
          title={t.error}
          message={t.unexpectedError}
          onRetry={() => { loadCurrentSetting(); }}
          style={{ flex: 1 }}
        />
      ) : (
        <FlatList
          data={listData}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          style={{ backgroundColor: T.navBg }}
          contentContainerStyle={S.listContent}
        />
      )}

      {/* Save */}
      {hasChanges && (
        <SafeAreaView
          edges={['bottom']}
          style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
        >
          <TouchableOpacity
            style={[S.saveBtn, { backgroundColor: T.answerGreen }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving }}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={[S.saveBtnText, { color: '#FFF' }]}>
                {t.saveSelection}
              </Text>
            )}
          </TouchableOpacity>
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderBottomWidth: 1, minHeight: TOUCH.lg,
  },
  headerSide: { width: TOUCH.md, alignItems: 'flex-start', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  headerSub: { fontSize: FONT.xs, marginTop: rs(2) },
  infoBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1,
  },
  infoText: { fontSize: FONT.xs, flex: 1, lineHeight: rs(18) },
  listContent: { flexGrow: 1 },
  skeletonWrap: { flex: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    gap: SPACING.md, minHeight: TOUCH.lg,
  },
  rowBorder: { borderBottomWidth: 1 },
  iconBox: {
    width: rw(36), height: rw(36), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: rs(2) },
  ringtoneName: { fontSize: FONT.md, fontWeight: '500' },
  subLabel:     { fontSize: FONT.xs },
  previewBtn: {
    width: rw(38), height: rw(38), borderRadius: rw(19),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, borderWidth: 1,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.md,
    paddingBottom: SPACING.md, borderTopWidth: 1,
  },
  saveBtn: {
    minHeight: TOUCH.md, borderRadius: RADIUS.pill,
    alignItems: 'center', justifyContent: 'center',
  },
  saveBtnText: { fontSize: FONT.md, fontWeight: '600' },
});