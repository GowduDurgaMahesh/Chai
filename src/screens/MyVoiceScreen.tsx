import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, StatusBar,
  ActivityIndicator, Alert, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../constants/theme';
import {
  getMyVoice, voiceState, setVoiceEnabled, cloneOrReplaceMyVoice,
  deleteMyVoice, previewMyVoice, mimeForUri, VOICE_MIME_TYPES, MyVoice, VoiceState,
} from '../services/voice';
import { useProfileStrings } from '../localization/profileStrings';
import { useStrings } from '../localization/LocalizationContext';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const MAX_SAMPLE_BYTES = 10 * 1024 * 1024;
const MIN_SECONDS = 5;

interface LocalSample {
  uri: string;
  mimeType: string;
  durationSeconds: number | null;
  label: string;
}

export default function MyVoiceScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const p = useProfileStrings();
  const t = useStrings();

  const [loading, setLoading] = useState(true);
  const [voice, setVoice] = useState<MyVoice | null>(null);
  const [sample, setSample] = useState<LocalSample | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  // Recording
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  // Playback
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState<'local' | 'clone' | 'sample' | null>(null);

  const toastAnim = useRef(new Animated.Value(0)).current;

  const state: VoiceState = voiceState(voice);

  const loadVoice = useCallback(async () => {
    try {
      const v = await getMyVoice();
      setVoice(v);
    } catch {
      setVoice(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVoice();
    }, [loadVoice])
  );

  useEffect(() => {
    return () => {
      stopSound();
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const id = setInterval(() => setRecSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  const showToast = (message: string) => {
    setToast(message);
    toastAnim.setValue(0);
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setToast(''));
  };

  const stopSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch { /* ignore */ }
      soundRef.current = null;
    }
    setPlaying(null);
  };

  // ── Recording (own voice only) ──────────────────────────────────────────────
  const startRecording = async () => {
    if (busy) return;
    await stopSound();
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(p.stopRecording, p.micDenied);
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setRecSeconds(0);
      setIsRecording(true);
    } catch {
      Alert.alert(p.stopRecording, p.recordingFailed);
    }
  };

  const stopRecording = async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    setIsRecording(false);
    try {
      const status = await rec.getStatusAsync();
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const seconds = (status.durationMillis ?? 0) / 1000;
      if (!uri) {
        Alert.alert(p.stopRecording, p.recordingFailed);
        return;
      }
      if (seconds < MIN_SECONDS) {
        Alert.alert(p.recordingTooShort, p.recordingHint);
        return;
      }
      setSample({
        uri,
        mimeType: mimeForUri(uri),
        durationSeconds: seconds,
        label: p.recordingLabel(Math.round(seconds)),
      });
    } catch {
      recordingRef.current = null;
      Alert.alert(p.stopRecording, p.recordingFailed);
    }
  };

  // ── Upload own audio file ───────────────────────────────────────────────────
  const pickSampleFile = async () => {
    if (busy) return;
    await stopSound();
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      if (asset.size && asset.size > MAX_SAMPLE_BYTES) {
        Alert.alert(p.sampleFileHint, p.fileTooLarge);
        return;
      }
      const mime = asset.mimeType && VOICE_MIME_TYPES.includes(asset.mimeType)
        ? asset.mimeType
        : mimeForUri(asset.name || asset.uri);
      if (!VOICE_MIME_TYPES.includes(mime)) {
        Alert.alert(p.sampleFileHint, p.voiceNotAvailable);
        return;
      }
      setSample({
        uri: asset.uri,
        mimeType: mime,
        durationSeconds: null,
        label: asset.name || p.audioFileFallback,
      });
    } catch {
      Alert.alert(p.uploadSample, p.voiceNotAvailable);
    }
  };

  // ── Preview ─────────────────────────────────────────────────────────────────
  const playUri = async (uri: string, which: 'local' | 'clone' | 'sample') => {
    await stopSound();
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      soundRef.current = sound;
      setPlaying(which);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
          setPlaying(null);
        }
      });
    } catch {
      Alert.alert(p.previewFailed);
    }
  };

  const handlePreviewLocal = async () => {
    if (!sample) return;
    if (playing === 'local') {
      await stopSound();
      return;
    }
    await playUri(sample.uri, 'local');
  };

  const handlePreviewSaved = async (kind: 'clone' | 'sample') => {
    if (playing === kind) {
      await stopSound();
      return;
    }
    setBusy('preview');
    try {
      const { audio, mimeType } = await previewMyVoice(kind);
      await playUri(`data:${mimeType};base64,${audio}`, kind);
    } catch {
      Alert.alert(p.previewFailed);
    } finally {
      setBusy(null);
    }
  };

  // ── Save / replace own voice ────────────────────────────────────────────────
  const hasLiveVoice = state === 'active' || state === 'disabled';

  const runSave = async (replace: boolean) => {
    if (!sample) return;
    if (!consent) {
      Alert.alert(p.consentRequired);
      return;
    }
    setBusy('save');
    try {
      const saved = await cloneOrReplaceMyVoice({
        uri: sample.uri,
        mimeType: sample.mimeType,
        consent: true,
        replace,
        durationSeconds: sample.durationSeconds,
      });
      setVoice(saved);
      setSample(null);
      setConsent(false);
      showToast(p.voiceSaved);
    } catch (err: any) {
      Alert.alert(p.voiceActionFailed, err?.message || p.voiceActionFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleSaveVoice = () => {
    if (!sample) return;
    if (!consent) {
      Alert.alert(p.consentRequired);
      return;
    }
    if (hasLiveVoice) {
      Alert.alert(p.replaceVoiceTitle, p.replaceVoiceMsg, [
        { text: t.cancel, style: 'cancel' },
        { text: p.replaceVoiceConfirm, style: 'destructive', onPress: () => runSave(true) },
      ]);
      return;
    }
    runSave(false);
  };

  // ── Disable / re-enable / delete ────────────────────────────────────────────
  const applyEnabled = async (enabled: boolean) => {
    setBusy('toggle');
    try {
      const saved = await setVoiceEnabled(enabled);
      setVoice(saved);
      showToast(enabled ? p.voiceEnabled : p.voiceDisabled);
    } catch (err: any) {
      Alert.alert(p.voiceActionFailed, err?.message || p.voiceActionFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleDisable = () => {
    Alert.alert(p.disableConfirmTitle, p.disableConfirmMsg, [
      { text: t.cancel, style: 'cancel' },
      { text: p.disableVoice, style: 'destructive', onPress: () => applyEnabled(false) },
    ]);
  };

  const handleDelete = () => {
    Alert.alert(p.deleteVoiceTitle, p.deleteVoiceMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: p.deleteVoiceConfirm,
        style: 'destructive',
        onPress: async () => {
          await stopSound();
          setBusy('delete');
          try {
            const saved = await deleteMyVoice();
            setVoice(saved);
            setSample(null);
            setConsent(false);
            showToast(p.voiceDeleted);
          } catch (err: any) {
            Alert.alert(p.voiceActionFailed, err?.message || p.voiceActionFailed);
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  };

  // ── Status display ──────────────────────────────────────────────────────────
  const statusLabel =
    state === 'active' ? p.voiceStatusActive
      : state === 'disabled' ? p.voiceStatusDisabled
        : state === 'processing' ? p.voiceStatusProcessing
          : state === 'deleted' ? p.voiceStatusDeleted
            : state === 'failed' ? p.voiceStatusFailed
              : p.voiceStatusNone;

  const statusHint =
    state === 'active' ? p.voiceStatusActiveHint
      : state === 'disabled' ? p.voiceStatusDisabledHint
        : state === 'processing' ? p.voiceStatusProcessingHint
          : state === 'deleted' ? p.voiceStatusDeletedHint
            : state === 'failed' ? p.voiceStatusFailedHint
              : p.voiceStatusNoneHint;

  const statusColor =
    state === 'active' ? T.answerGreen
      : state === 'disabled' ? T.textSecondary
        : state === 'deleted' || state === 'failed' ? T.endRed
          : state === 'processing' ? T.blue
            : T.textMuted;

  if (loading) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        <ActivityIndicator size="large" color={T.answerGreen} style={S.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{p.myVoice}</Text>
        <View style={S.headerBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scroll}>
        {/* Status card (owner only) */}
        <View style={[S.statusCard, { backgroundColor: T.navBg, borderColor: T.divider }]}>
          <Text style={[S.cardLabel, { color: T.textMuted }]}>{p.voiceStatusTitle}</Text>
          <View style={S.statusRow}>
            <View style={[S.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[S.statusValue, { color: statusColor }]}>{statusLabel}</Text>
          </View>
          <Text style={[S.statusHint, { color: T.textSecondary }]}>{statusHint}</Text>
          <View style={[S.divider, { backgroundColor: T.divider }]} />
          <Text style={[S.peerHint, { color: T.textMuted }]}>{p.voicePeersHint}</Text>
        </View>

        <Text style={[S.intro, { color: T.textSecondary }]}>{p.voiceIntro}</Text>
        <View style={[S.ruleBox, { backgroundColor: T.answerGreen + '10', borderColor: T.answerGreen + '44' }]}>
          <Icon name={ICONS.shield} size={16} color={T.answerGreen} />
          <Text style={[S.ruleText, { color: T.answerGreen }]}>{p.voiceOwnRule}</Text>
        </View>

        {/* Saved voice actions */}
        {hasLiveVoice ? (
          <View style={S.section}>
            <Text style={[S.sectionLabel, { color: T.textMuted }]}>{p.previewSection}</Text>
            <View style={S.rowBtns}>
              <TouchableOpacity
                style={[S.actionBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
                onPress={() => handlePreviewSaved('clone')}
                disabled={busy === 'preview'}
                activeOpacity={0.8}
              >
                <Icon
                  name={playing === 'clone' ? ICONS.pause : ICONS.play}
                  size={16}
                  color={T.textPrimary}
                />
                <Text style={[S.actionBtnText, { color: T.textPrimary }]}>
                  {playing === 'clone' ? p.stopPreview : p.previewClonedVoice}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.actionBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
                onPress={() => handlePreviewSaved('sample')}
                disabled={busy === 'preview'}
                activeOpacity={0.8}
              >
                <Icon
                  name={playing === 'sample' ? ICONS.pause : ICONS.play}
                  size={16}
                  color={T.textPrimary}
                />
                <Text style={[S.actionBtnText, { color: T.textPrimary }]}>
                  {playing === 'sample' ? p.stopPreview : p.previewSample}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[S.sectionLabel, { color: T.textMuted }]}>{p.voiceStatusTitle}</Text>
            <View style={S.rowBtns}>
              {state === 'active' ? (
                <TouchableOpacity
                  style={[S.actionBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
                  onPress={handleDisable}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  <Icon name={ICONS.micOff} size={16} color={T.textSecondary} />
                  <Text style={[S.actionBtnText, { color: T.textSecondary }]}>{p.disableVoice}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[S.actionBtn, { backgroundColor: T.answerGreen + '14', borderColor: T.answerGreen + '55' }]}
                  onPress={() => applyEnabled(true)}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  <Icon name={ICONS.mic} size={16} color={T.answerGreen} />
                  <Text style={[S.actionBtnText, { color: T.answerGreen }]}>{p.enableVoice}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : null}

        {/* Choose a new sample (record or upload) */}
        {!sample && !isRecording ? (
          <View style={S.section}>
            <Text style={[S.sectionLabel, { color: T.textMuted }]}>
              {hasLiveVoice ? p.replaceVoice.toUpperCase() : p.saveVoice.toUpperCase()}
            </Text>
            <Text style={[S.hint, { color: T.textSecondary }]}>{p.recordingHint}</Text>
            <TouchableOpacity
              style={[S.chooseBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={startRecording}
              disabled={busy !== null}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <View style={[S.chooseIcon, { backgroundColor: T.answerGreen + '16' }]}>
                <Icon name={ICONS.mic2} size={20} color={T.answerGreen} />
              </View>
              <Text style={[S.chooseText, { color: T.textPrimary }]}>{p.recordSample}</Text>
              <Icon name={ICONS.forward} size={18} color={T.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[S.chooseBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={pickSampleFile}
              disabled={busy !== null}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <View style={[S.chooseIcon, { backgroundColor: T.blue + '16' }]}>
                <Icon name={ICONS.upload} size={20} color={T.blue} />
              </View>
              <View style={S.chooseInfo}>
                <Text style={[S.chooseText, { color: T.textPrimary }]}>{p.uploadSample}</Text>
                <Text style={[S.chooseSub, { color: T.textMuted }]}>{p.sampleFileHint}</Text>
              </View>
              <Icon name={ICONS.forward} size={18} color={T.textMuted} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Recording in progress */}
        {isRecording ? (
          <View style={[S.sampleCard, { backgroundColor: T.navBg, borderColor: T.answerGreen }]}>
            <View style={S.statusRow}>
              <View style={[S.statusDot, { backgroundColor: T.endRed }]} />
              <Text style={[S.sampleTitle, { color: T.textPrimary }]}>
                {String(Math.floor(recSeconds / 60)).padStart(2, '0')}:{String(recSeconds % 60).padStart(2, '0')}
              </Text>
            </View>
            <Text style={[S.hint, { color: T.textSecondary }]}>{p.recordingHint}</Text>
            <TouchableOpacity style={[S.primaryBtn, { backgroundColor: T.endRed }]} onPress={stopRecording} activeOpacity={0.85}>
              <Icon name={ICONS.micOff} size={18} color="#FFF" />
              <Text style={S.primaryBtnText}>{p.stopRecording}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Local sample ready to preview + save */}
        {sample && !isRecording ? (
          <View style={[S.sampleCard, { backgroundColor: T.navBg, borderColor: T.answerGreen + '66' }]}>
            <Text style={[S.cardLabel, { color: T.textMuted }]}>{p.sampleReady}</Text>
            <Text style={[S.sampleTitle, { color: T.textPrimary }]} numberOfLines={2}>
              {sample.label}
            </Text>

            <View style={S.rowBtns}>
              <TouchableOpacity
                style={[S.actionBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
                onPress={handlePreviewLocal}
                activeOpacity={0.8}
              >
                <Icon
                  name={playing === 'local' ? ICONS.pause : ICONS.play}
                  size={16}
                  color={T.textPrimary}
                />
                <Text style={[S.actionBtnText, { color: T.textPrimary }]}>
                  {playing === 'local' ? p.stopPreview : p.previewSample}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.actionBtn, { backgroundColor: 'transparent', borderColor: T.divider }]}
                onPress={() => {
                  stopSound();
                  setSample(null);
                }}
                disabled={busy === 'save'}
                activeOpacity={0.8}
              >
                <Text style={[S.actionBtnText, { color: T.textSecondary }]}>{p.changeSample}</Text>
              </TouchableOpacity>
            </View>

            {/* Explicit consent */}
            <TouchableOpacity
              style={S.consentRow}
              onPress={() => setConsent(v => !v)}
              activeOpacity={0.8}
              disabled={busy === 'save'}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              accessibilityLabel={p.consentLabel}
            >
              <View style={[
                S.checkbox,
                { borderColor: consent ? T.answerGreen : T.divider, backgroundColor: consent ? T.answerGreen : 'transparent' },
              ]}>
                {consent ? <Icon name={ICONS.checkmark} size={13} color="#FFF" /> : null}
              </View>
              <Text style={[S.consentText, { color: T.textSecondary }]}>{p.consentLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[S.primaryBtn, { backgroundColor: consent ? T.answerGreen : T.textMuted, opacity: busy === 'save' ? 0.7 : 1 }]}
              onPress={handleSaveVoice}
              disabled={busy === 'save'}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              {busy === 'save' ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Icon name={ICONS.voice} size={18} color="#FFF" />
              )}
              <Text style={S.primaryBtnText}>
                {busy === 'save' ? p.savingVoice : hasLiveVoice ? p.replaceVoice : p.saveVoice}
              </Text>
            </TouchableOpacity>
            {busy === 'save' ? (
              <Text style={[S.hint, { color: T.textMuted, textAlign: 'center' }]}>{p.processingNote}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Delete saved voice */}
        {voice && !voice.is_deleted ? (
          <TouchableOpacity
            style={[S.deleteBtn, { borderColor: T.endRed + '66', backgroundColor: T.endRed + '10' }]}
            onPress={handleDelete}
            disabled={busy !== null}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            {busy === 'delete' ? (
              <ActivityIndicator size="small" color={T.endRed} />
            ) : (
              <Icon name={ICONS.delete} size={16} color={T.endRed} />
            )}
            <Text style={[S.deleteText, { color: T.endRed }]}>
              {busy === 'delete' ? p.savingVoice : p.deleteVoice}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={{ height: SPACING.xxxl }} />
      </ScrollView>

      {busy === 'toggle' || busy === 'preview' ? (
        <View style={[S.busyOverlay, { backgroundColor: T.bg + 'CC' }]}>
          <ActivityIndicator size="large" color={T.answerGreen} />
        </View>
      ) : null}

      {toast ? (
        <Animated.View style={[
          S.toast,
          { backgroundColor: T.answerGreen },
          {
            opacity: toastAnim,
            transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          },
        ]}>
          <Icon name={ICONS.check} size={18} color="#FFF" />
          <Text style={S.toastText}>{toast}</Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerBtn: { width: 52, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  scroll: { padding: SPACING.xl, gap: SPACING.md },
  statusCard: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.sm },
  cardLabel: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusValue: { fontSize: FONT.xl, fontWeight: '700' },
  statusHint: { fontSize: FONT.sm, lineHeight: rs(19) },
  divider: { height: 1, marginVertical: rs(2) },
  peerHint: { fontSize: FONT.xs, lineHeight: rs(16) },
  intro: { fontSize: FONT.sm, lineHeight: rs(19) },
  ruleBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
  },
  ruleText: { fontSize: FONT.sm, fontWeight: '600', flex: 1, lineHeight: rs(18) },
  section: { gap: SPACING.sm, marginTop: SPACING.xs },
  sectionLabel: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2 },
  hint: { fontSize: FONT.xs, lineHeight: rs(16) },
  chooseBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 1.5,
    padding: SPACING.md, minHeight: TOUCH.lg,
  },
  chooseIcon: {
    width: rw(40), height: rw(40), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  chooseInfo: { flex: 1, minWidth: 0 },
  chooseText: { fontSize: FONT.md, fontWeight: '500', flex: 1 },
  chooseSub: { fontSize: FONT.xs, marginTop: rs(2) },
  sampleCard: { borderRadius: RADIUS.lg, borderWidth: 1.5, padding: SPACING.lg, gap: SPACING.sm },
  sampleTitle: { fontSize: FONT.lg, fontWeight: '600' },
  rowBtns: { flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: rs(6), borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    minHeight: TOUCH.sm, flexGrow: 1,
  },
  actionBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginTop: rs(2) },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center', marginTop: rs(2),
  },
  consentText: { fontSize: FONT.sm, flex: 1, lineHeight: rs(19) },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderRadius: RADIUS.pill,
    paddingVertical: SPACING.md, minHeight: TOUCH.lg, marginTop: rs(2),
  },
  primaryBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingVertical: SPACING.md, minHeight: TOUCH.lg, marginTop: SPACING.sm,
  },
  deleteText: { fontSize: FONT.md, fontWeight: '600' },
  busyOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
  },
  toast: {
    position: 'absolute', bottom: SPACING.xxxl, left: SPACING.xl, right: SPACING.xl,
    borderRadius: RADIUS.md, paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, elevation: 8,
  },
  toastText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600', flex: 1 },
});
