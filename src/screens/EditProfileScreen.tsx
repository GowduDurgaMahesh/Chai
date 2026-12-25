import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, Animated, Image, Switch, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase } from '../services/supabase';
import {
  getMyProfile, updateMyProfile, uploadMyAvatar, removeMyAvatar,
  getAvatarPublicUrl, requestAboutMeDraft, MyProfile,
} from '../services/profile';
import { getMyVoice, voiceState, VoiceState } from '../services/voice';
import { useStrings } from '../localization/LocalizationContext';
import { useProfileStrings } from '../localization/profileStrings';
import { useShareStrings } from '../localization/shareStrings';
import { Button, Input, Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, rw, rs } from '../constants/responsive';
import { SHADOW } from '../constants/design';

const MAX_NAME = 60;
const MAX_ABOUT_ME = 1000;
const MAX_ABOUT_CHARACTER = 300;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export default function EditProfileScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const p = useProfileStrings();
  const sh = useShareStrings();

  const [email, setEmail] = useState('');
  const [contactId, setContactId] = useState('');

  const [name, setName] = useState('');
  const [aboutMe, setAboutMe] = useState('');
  const [aboutCharacter, setAboutCharacter] = useState('');
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  // AI About Me expansion (opt-in, never auto-publishes)
  const [aiOptIn, setAiOptIn] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDraft, setAiDraft] = useState<string | null>(null);
  const [draftApplied, setDraftApplied] = useState(false);

  const [voiceStateValue, setVoiceStateValue] = useState<VoiceState>('none');

  const toastAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const applyProfile = (profile: MyProfile) => {
    setName(profile.full_name || '');
    setAboutMe(profile.about_me || '');
    setAboutCharacter(profile.about_character || '');
    setAvatarPath(profile.avatar_path || null);
    setAvatarUrl(getAvatarPublicUrl(profile.avatar_path));
    setContactId(profile.contact_id || '');
  };

  const loadProfile = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setEmail(user?.email || '');
      if (!user) return;

      const profile = await getMyProfile();
      if (!profile) {
        // The app role cannot insert profiles. The signup trigger creates the
        // row; if it is missing, show an error instead of a broken form.
        throw new Error(p.profileLoadFailed);
      }
      applyProfile(profile);

      try {
        const voice = await getMyVoice();
        setVoiceStateValue(voiceState(voice));
      } catch {
        setVoiceStateValue('none');
      }
    } catch (err: any) {
      Alert.alert(t.error || 'Error', err?.message || p.profileLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [t.error, p.profileLoadFailed]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  useEffect(() => {
    setDraftApplied(false);
  }, [aboutMe]);

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const showToast = (message: string) => {
    setToast(message);
    toastAnim.setValue(0);
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setToast(''));
  };

  // ── Profile photo ───────────────────────────────────────────────────────────
  const pickPhoto = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: PHOTO_MIME,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      if (asset.size && asset.size > MAX_PHOTO_BYTES) {
        Alert.alert(p.profilePhoto, p.photoTooLarge);
        return;
      }
      const mime = asset.mimeType && PHOTO_MIME.includes(asset.mimeType)
        ? asset.mimeType
        : 'image/jpeg';

      setPhotoBusy(true);
      const { path, publicUrl } = await uploadMyAvatar(asset.uri, mime);
      setAvatarPath(path);
      setAvatarUrl(publicUrl);
      showToast(p.photoUpdated);
    } catch {
      Alert.alert(p.profilePhoto, p.photoUploadFailed);
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = () => {
    if (!avatarPath) return;
    Alert.alert(p.removePhoto, p.profilePhotoHint, [
      { text: t.cancel, style: 'cancel' },
      {
        text: p.removePhoto,
        style: 'destructive',
        onPress: async () => {
          setPhotoBusy(true);
          try {
            await removeMyAvatar();
            setAvatarPath(null);
            setAvatarUrl(null);
            showToast(p.photoRemoved);
          } catch {
            Alert.alert(p.profilePhoto, p.photoUploadFailed);
          } finally {
            setPhotoBusy(false);
          }
        },
      },
    ]);
  };

  // ── AI About Me draft ───────────────────────────────────────────────────────
  const handleWriteDraft = async () => {
    if (name.trim().length < 2) {
      setErrors(prev => ({ ...prev, name: p.aiRequiresName }));
      shake();
      return;
    }
    setAiLoading(true);
    setAiDraft(null);
    setDraftApplied(false);
    try {
      const draft = await requestAboutMeDraft();
      setAiDraft(draft);
    } catch {
      Alert.alert(p.aiDraftTitle, p.aiDraftFailed);
    } finally {
      setAiLoading(false);
    }
  };

  const handleUseDraft = () => {
    if (!aiDraft) return;
    setAboutMe(aiDraft.slice(0, MAX_ABOUT_ME));
    setAiDraft(null);
    setDraftApplied(true);
  };

  // ── Save profile ────────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {};
    const trimmed = name.trim();
    if (trimmed.length < 2) e.name = p.nameRequired;
    else if (trimmed.length > MAX_NAME) e.name = p.nameTooLong;
    if (aboutMe.length > MAX_ABOUT_ME) e.aboutMe = p.aboutMeHint;
    if (aboutCharacter.length > MAX_ABOUT_CHARACTER) e.aboutCharacter = p.aboutCharacterHint;
    return e;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      shake();
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await updateMyProfile({
        full_name: name.trim(),
        about_me: aboutMe.trim() ? aboutMe.trim() : null,
        about_character: aboutCharacter.trim() ? aboutCharacter.trim() : null,
      });
      // The AI draft is published only here, after the user pressed Save.
      setAiDraft(null);
      setDraftApplied(false);
      showToast(p.profileSaved);
    } catch (err: any) {
      setErrors({ name: err?.message || p.voiceActionFailed });
      shake();
    } finally {
      setSaving(false);
    }
  };

  const initials = name
    .split(' ').filter(Boolean)
    .map(w => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';
  const avatarColor = getAvatarColor(name || 'U');

  const voiceStatusLabel =
    voiceStateValue === 'active' ? p.voiceStatusActive
      : voiceStateValue === 'disabled' ? p.voiceStatusDisabled
        : voiceStateValue === 'processing' ? p.voiceStatusProcessing
          : voiceStateValue === 'deleted' ? p.voiceStatusDeleted
            : voiceStateValue === 'failed' ? p.voiceStatusFailed
              : p.voiceStatusNone;

  const voiceStatusColor =
    voiceStateValue === 'active' ? T.answerGreen
      : voiceStateValue === 'disabled' ? T.textSecondary
        : voiceStateValue === 'deleted' || voiceStateValue === 'failed' ? T.endRed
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
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{p.myProfile}</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={S.headerBtnRight}
          disabled={saving}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Save profile"
        >
          <Text style={[S.saveText, { color: saving ? T.textMuted : T.answerGreen }]}>
            {saving ? p.savingVoice : t.save}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={S.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={S.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile picture */}
          <View style={S.avatarSection}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={[S.avatarPhoto, { borderColor: T.divider }]} />
            ) : (
              <View style={[S.avatar, { backgroundColor: avatarColor, ...SHADOW.colored(avatarColor) }]}>
                <Text style={S.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={S.photoBtnRow}>
              <TouchableOpacity
                onPress={pickPhoto}
                disabled={photoBusy}
                hitSlop={HIT_SLOP}
                accessibilityLabel={p.changePhoto}
              >
                <Text style={[S.photoBtnText, { color: photoBusy ? T.textMuted : T.blue }]}>
                  {photoBusy ? p.savingVoice : p.changePhoto}
                </Text>
              </TouchableOpacity>
              {avatarPath ? (
                <TouchableOpacity
                  onPress={handleRemovePhoto}
                  disabled={photoBusy}
                  hitSlop={HIT_SLOP}
                  accessibilityLabel={p.removePhoto}
                >
                  <Text style={[S.photoBtnText, { color: T.endRed }]}>{p.removePhoto}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Text style={[S.hint, { color: T.textMuted }]}>{p.profilePhotoHint}</Text>
          </View>

          <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>
            {/* Name */}
            <Input
              label={p.nameLabel}
              value={name}
              onChangeText={v => {
                setName(v);
                setErrors(prev => ({ ...prev, name: '' }));
              }}
              placeholder={p.namePlaceholder}
              autoCapitalize="words"
              maxLength={MAX_NAME}
              returnKeyType="next"
              error={errors.name}
            />

            {/* ContactID (display only, locked) */}
            <View>
              <Text style={[S.fieldLabel, { color: T.textSecondary }]}>{p.contactIdLabel}</Text>
              <View style={[S.lockedBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
                <Text style={[S.lockedValue, { color: T.textPrimary }]}>{contactId || '—'}</Text>
                <Icon name={ICONS.lock} size={16} color={T.textMuted} />
              </View>
              <Text style={[S.hint, { color: T.textMuted }]}>{p.contactIdHint}</Text>
              <Text style={[S.hint, { color: T.textMuted }]}>{p.contactIdLocked}</Text>
            </View>

            {/* Email (from login, read only) */}
            <Input
              label={p.emailLabel}
              value={email}
              onChangeText={() => {}}
              placeholder="Email"
              editable={false}
            />

            {/* About Me */}
            <View>
              <Input
                label={p.aboutMeLabel}
                value={aboutMe}
                onChangeText={v => {
                  setAboutMe(v.slice(0, MAX_ABOUT_ME));
                  setErrors(prev => ({ ...prev, aboutMe: '' }));
                }}
                placeholder={p.aboutMePlaceholder}
                multiline
                numberOfLines={4}
                maxLength={MAX_ABOUT_ME}
                autoCapitalize="sentences"
                returnKeyType="done"
                error={errors.aboutMe}
              />
              <Text style={[S.hint, { color: T.textMuted }]}>{p.aboutMeHint}</Text>
            </View>

            {/* AI About Me expansion */}
            <View style={[S.aiCard, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <Text style={[S.aiTitle, { color: T.textSecondary }]}>{p.aiSectionTitle}</Text>
              <View style={S.aiToggleRow}>
                <Text style={[S.aiToggleText, { color: T.textPrimary }]}>{p.aiToggleLabel}</Text>
                <Switch
                  value={aiOptIn}
                  onValueChange={v => {
                    setAiOptIn(v);
                    if (!v) {
                      setAiDraft(null);
                      setDraftApplied(false);
                    }
                  }}
                  trackColor={{ false: T.divider, true: T.answerGreen + '66' }}
                  thumbColor={aiOptIn ? T.answerGreen : T.surfaceElevated}
                  accessibilityLabel={p.aiToggleLabel}
                />
              </View>

              {aiOptIn ? (
                <View style={S.aiBody}>
                  <Text style={[S.aiExplain, { color: T.textSecondary }]}>{p.aiExplain}</Text>

                  {!aiDraft ? (
                    <TouchableOpacity
                      style={[S.aiBtn, { backgroundColor: T.answerGreen + '14', borderColor: T.answerGreen + '44' }]}
                      onPress={handleWriteDraft}
                      disabled={aiLoading}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                    >
                      {aiLoading ? (
                        <ActivityIndicator size="small" color={T.answerGreen} />
                      ) : (
                        <Icon name={ICONS.edit} size={16} color={T.answerGreen} />
                      )}
                      <Text style={[S.aiBtnText, { color: T.answerGreen }]}>
                        {aiLoading ? p.aiWriting : p.aiWriteBtn}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={[S.draftBox, { backgroundColor: T.surface, borderColor: T.answerGreen + '55' }]}>
                      <Text style={[S.draftTitle, { color: T.textSecondary }]}>{p.aiDraftTitle}</Text>
                      <Text style={[S.draftText, { color: T.textPrimary }]}>{aiDraft}</Text>
                      <Text style={[S.hint, { color: T.textMuted }]}>{p.aiDraftNote}</Text>
                      <View style={S.draftBtnRow}>
                        <TouchableOpacity
                          style={[S.draftBtn, { backgroundColor: T.answerGreen }]}
                          onPress={handleUseDraft}
                          activeOpacity={0.85}
                        >
                          <Text style={S.draftBtnTextPrimary}>{p.aiUseDraft}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[S.draftBtn, { borderColor: T.divider, borderWidth: 1.5, backgroundColor: 'transparent' }]}
                          onPress={() => setAiDraft(null)}
                          activeOpacity={0.8}
                        >
                          <Text style={[S.draftBtnText, { color: T.textSecondary }]}>{p.aiDiscardDraft}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {draftApplied ? (
                    <Text style={[S.hint, { color: T.textMuted }]}>{p.aiDraftNote}</Text>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* About Character */}
            <View>
              <Input
                label={p.aboutCharacterLabel}
                value={aboutCharacter}
                onChangeText={v => {
                  setAboutCharacter(v.slice(0, MAX_ABOUT_CHARACTER));
                  setErrors(prev => ({ ...prev, aboutCharacter: '' }));
                }}
                placeholder={p.aboutCharacterPlaceholder}
                multiline
                numberOfLines={3}
                maxLength={MAX_ABOUT_CHARACTER}
                autoCapitalize="sentences"
                returnKeyType="done"
                error={errors.aboutCharacter}
              />
              <Text style={[S.hint, { color: T.textMuted }]}>{p.aboutCharacterHint}</Text>
            </View>

            {/* My Voice entry */}
            <TouchableOpacity
              style={[S.voiceRow, { backgroundColor: T.navBg, borderColor: T.divider }]}
              onPress={() => navigation.navigate('MyVoice')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={p.myVoice}
            >
              <View style={[S.voiceIconBox, { backgroundColor: T.answerGreen + '14' }]}>
                <Icon name={ICONS.voice} size={18} color={T.answerGreen} />
              </View>
              <View style={S.voiceRowInfo}>
                <Text style={[S.voiceRowTitle, { color: T.textPrimary }]}>{p.myVoice}</Text>
                <Text style={[S.voiceRowSub, { color: voiceStatusColor }]}>{voiceStatusLabel}</Text>
              </View>
              <Icon name={ICONS.forward} size={18} color={T.textMuted} />
            </TouchableOpacity>

            {/* Share Contact entry (no public user search) */}
            <TouchableOpacity
              style={[S.voiceRow, { backgroundColor: T.navBg, borderColor: T.divider }]}
              onPress={() => navigation.navigate('ShareContact')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={sh.shareContactTitle}
            >
              <View style={[S.voiceIconBox, { backgroundColor: T.answerGreen + '14' }]}>
                <Icon name={ICONS.share} size={18} color={T.answerGreen} />
              </View>
              <View style={S.voiceRowInfo}>
                <Text style={[S.voiceRowTitle, { color: T.textPrimary }]}>{sh.shareContactTitle}</Text>
                <Text style={[S.voiceRowSub, { color: T.textMuted }]}>{sh.shareContactRowSub}</Text>
              </View>
              <Icon name={ICONS.forward} size={18} color={T.textMuted} />
            </TouchableOpacity>

            <Button
              label={t.save}
              onPress={handleSave}
              loading={saving}
              disabled={saving}
            />

            <TouchableOpacity
              style={S.changePasswordBtn}
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.changePasswordText, { color: T.blue }]}>{t.changePasswordLink}</Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={{ height: SPACING.xxxl }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Toast */}
      {toast ? (
        <Animated.View style={[
          S.toast,
          { backgroundColor: T.answerGreen },
          {
            opacity: toastAnim,
            transform: [{
              translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }),
            }],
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
  flex: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerBtn: { width: 64, alignItems: 'flex-start', justifyContent: 'center' },
  headerBtnRight: { width: 64, alignItems: 'flex-end', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  saveText: { fontSize: FONT.md, fontWeight: '600' },
  scroll: { padding: SPACING.xl, paddingBottom: SPACING.xxxl },
  avatarSection: { alignItems: 'center', marginBottom: SPACING.xl, gap: SPACING.sm },
  avatar: {
    width: rw(96), height: rw(96), borderRadius: rw(48),
    alignItems: 'center', justifyContent: 'center',
  },
  avatarPhoto: {
    width: rw(96), height: rw(96), borderRadius: rw(48), borderWidth: 1,
  },
  avatarText: { color: '#FFF', fontSize: FONT.xxxl, fontWeight: '700' },
  photoBtnRow: { flexDirection: 'row', gap: SPACING.lg, alignItems: 'center' },
  photoBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  hint: { fontSize: FONT.xs, marginTop: rs(2), lineHeight: rs(16) },
  form: { gap: SPACING.md },
  fieldLabel: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2, marginBottom: SPACING.xs },
  lockedBox: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: RADIUS.md, borderWidth: 1.5, paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  lockedValue: { fontSize: FONT.md, fontWeight: '600', letterSpacing: 0.5 },
  aiCard: {
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md, gap: SPACING.sm,
  },
  aiTitle: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2 },
  aiToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.md },
  aiToggleText: { fontSize: FONT.md, fontWeight: '500', flex: 1 },
  aiBody: { gap: SPACING.sm, marginTop: rs(2) },
  aiExplain: { fontSize: FONT.sm, lineHeight: rs(19) },
  aiBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderWidth: 1.5, borderRadius: RADIUS.pill,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg, minHeight: 44,
  },
  aiBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  draftBox: { borderRadius: RADIUS.md, borderWidth: 1.5, padding: SPACING.md, gap: SPACING.sm },
  draftTitle: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1 },
  draftText: { fontSize: FONT.md, lineHeight: rs(21) },
  draftBtnRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: rs(2) },
  draftBtn: {
    flex: 1, borderRadius: RADIUS.pill, paddingVertical: SPACING.sm,
    alignItems: 'center', justifyContent: 'center', minHeight: 42,
  },
  draftBtnTextPrimary: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },
  draftBtnText: { fontSize: FONT.sm, fontWeight: '500' },
  voiceRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
  },
  voiceIconBox: {
    width: rw(38), height: rw(38), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  voiceRowInfo: { flex: 1, minWidth: 0 },
  voiceRowTitle: { fontSize: FONT.md, fontWeight: '600' },
  voiceRowSub: { fontSize: FONT.sm, marginTop: rs(1) },
  changePasswordBtn: { paddingVertical: SPACING.xs, alignItems: 'center' },
  changePasswordText: { fontSize: FONT.sm, fontWeight: '500' },
  toast: {
    position: 'absolute', bottom: SPACING.xxxl, left: SPACING.xl, right: SPACING.xl,
    borderRadius: RADIUS.md, paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, elevation: 8,
  },
  toastText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600', flex: 1 },
});
