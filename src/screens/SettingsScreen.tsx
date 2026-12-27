import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert, Modal, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { supabase, signOut } from '../services/supabase';
import { getMyProfile } from '../services/profile';
import { getSummaryRetention, setSummaryRetention } from '../services/connections';
import { useStrings, useLang, LANGUAGE_NAMES, LangCode } from '../localization/LocalizationContext';
import { useProfileStrings } from '../localization/profileStrings';
import { useSafetyStrings } from '../localization/safetyStrings';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const CALL_LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
];

const APP_LANGUAGE_CODES: LangCode[] = [
  'en', 'hi', 'te', 'ta', 'kn', 'ml', 'zh', 'ko', 'ja', 'fr', 'es', 'de',
];

const RETENTION_OPTIONS: { value: 30 | 60 | null; label: string }[] = [
  { value: 30, label: '30 days' },
  { value: 60, label: '60 days' },
  { value: null, label: 'Keep until deleted' },
];

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const p = useProfileStrings();
  const s = useSafetyStrings();
  const { lang, setLang } = useLang();

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [callLanguage, setCallLanguage] = useState('en');
  const [showAppLangModal, setShowAppLangModal] = useState(false);
  const [showCallLangModal, setShowCallLangModal] = useState(false);
  const [summaryRetention, setSummaryRetentionState] = useState<30 | 60 | null>(30);
  const [showRetentionModal, setShowRetentionModal] = useState(false);

  useEffect(() => { loadUserData(); }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || '');
      }
      // The profile name is the source of truth. The login metadata keeps the
      // signup name and does not change when the user edits the profile.
      const profile = await getMyProfile();
      if (profile?.full_name) {
        setUserName(profile.full_name);
      } else if (user) {
        setUserName(user.user_metadata?.full_name || t.fullName);
      }
      try {
        const r = await getSummaryRetention();
        setSummaryRetentionState(r);
      } catch { /* non-fatal */ }
    } catch { /* non-fatal */ }
  };

  const handleSignOut = () => {
    Alert.alert(t.signOutTitle, t.signOutMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.signOut, style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          } catch { /* ignore */ }
        },
      },
    ]);
  };

  const initials = userName
    .split(' ').filter(Boolean)
    .map((w: string) => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  // ── Language modal ────────────────────────────────────────────────────────────
  const AppLangModal = () => (
    <Modal
      visible={showAppLangModal}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setShowAppLangModal(false)}
    >
      <TouchableOpacity
        style={[S.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
        activeOpacity={1}
        onPress={() => setShowAppLangModal(false)}
      >
        <SafeAreaView
          edges={['bottom']}
          style={[S.sheet, { backgroundColor: T.navBg }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
          <Text style={[S.sheetTitle, { color: T.textPrimary }]}>{t.appLanguage}</Text>
          <FlatList
            data={APP_LANGUAGE_CODES}
            keyExtractor={item => item}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSelected = item === lang;
              return (
                <TouchableOpacity
                  style={[
                    S.langRow,
                    { borderBottomColor: T.divider },
                    isSelected && { backgroundColor: T.answerGreen + '10' },
                  ]}
                  onPress={() => {
                    setLang(item);
                    setShowAppLangModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    S.langLabel,
                    { color: isSelected ? T.answerGreen : T.textPrimary },
                  ]} numberOfLines={1}>
                    {LANGUAGE_NAMES[item]}
                  </Text>
                  {isSelected && (
                    <Icon name={ICONS.checkmark} size={18} color={T.answerGreen} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </TouchableOpacity>
    </Modal>
  );

  const CallLangModal = () => (
    <Modal
      visible={showCallLangModal}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setShowCallLangModal(false)}
    >
      <TouchableOpacity
        style={[S.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
        activeOpacity={1}
        onPress={() => setShowCallLangModal(false)}
      >
        <SafeAreaView
          edges={['bottom']}
          style={[S.sheet, { backgroundColor: T.navBg }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
          <Text style={[S.sheetTitle, { color: T.textPrimary }]}>{t.callLanguage}</Text>
          <FlatList
            data={CALL_LANGUAGES}
            keyExtractor={item => item.code}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSelected = item.code === callLanguage;
              return (
                <TouchableOpacity
                  style={[
                    S.langRow,
                    { borderBottomColor: T.divider },
                    isSelected && { backgroundColor: T.answerGreen + '10' },
                  ]}
                  onPress={() => {
                    setCallLanguage(item.code);
                    setShowCallLangModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    S.langLabel,
                    { color: isSelected ? T.answerGreen : T.textPrimary },
                  ]} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {isSelected && (
                    <Icon name={ICONS.checkmark} size={18} color={T.answerGreen} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </TouchableOpacity>
    </Modal>
  );

  // ── Summary retention modal ──────────────────────────────────────────────────
  const chooseRetention = async (value: 30 | 60 | null) => {
    setShowRetentionModal(false);
    const previous = summaryRetention;
    setSummaryRetentionState(value);
    try {
      await setSummaryRetention(value);
    } catch {
      setSummaryRetentionState(previous);
      Alert.alert('Could not save', 'The summary retention setting was not saved. Try again.');
    }
  };

  const RetentionModal = () => (
    <Modal
      visible={showRetentionModal}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setShowRetentionModal(false)}
    >
      <TouchableOpacity
        style={[S.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
        activeOpacity={1}
        onPress={() => setShowRetentionModal(false)}
      >
        <SafeAreaView
          edges={['bottom']}
          style={[S.sheet, { backgroundColor: T.navBg }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
          <Text style={[S.sheetTitle, { color: T.textPrimary }]}>Summary retention</Text>
          <Text style={[S.rowSub, { color: T.textMuted, marginBottom: SPACING.md }]}>
            New call summaries are deleted after this time. Each person chooses their own setting.
          </Text>
          {RETENTION_OPTIONS.map(option => {
            const isSelected = option.value === summaryRetention;
            return (
              <TouchableOpacity
                key={String(option.value)}
                style={[
                  S.langRow,
                  { borderBottomColor: T.divider },
                  isSelected && { backgroundColor: T.answerGreen + '10' },
                ]}
                onPress={() => chooseRetention(option.value)}
                activeOpacity={0.7}
              >
                <Text style={[
                  S.langLabel,
                  { color: isSelected ? T.answerGreen : T.textPrimary },
                ]} numberOfLines={1}>
                  {option.label}
                </Text>
                {isSelected && (
                  <Icon name={ICONS.checkmark} size={18} color={T.answerGreen} />
                )}
              </TouchableOpacity>
            );
          })}
        </SafeAreaView>
      </TouchableOpacity>
    </Modal>
  );

  // ── Setting row ───────────────────────────────────────────────────────────────
  const SettingRow = ({
    icon, label, sub, onPress, danger, noArrow,
  }: {
    icon: any; label: string; sub?: string;
    onPress?: () => void; danger?: boolean; noArrow?: boolean;
  }) => (
    <TouchableOpacity
      style={[S.row, { borderBottomColor: T.divider }]}
      onPress={onPress}
      activeOpacity={0.7}
      hitSlop={HIT_SLOP}
    >
      <View style={[S.rowIcon, {
        backgroundColor: danger ? T.endRed + '18' : T.answerGreen + '14',
      }]}>
        <Icon name={icon} size={18} color={danger ? T.endRed : T.answerGreen} />
      </View>
      <View style={S.rowContent}>
        <Text
          style={[S.rowLabel, { color: danger ? T.endRed : T.textPrimary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {sub ? (
          <Text style={[S.rowSub, { color: T.textMuted }]} numberOfLines={1}>{sub}</Text>
        ) : null}
      </View>
      {!noArrow && <Icon name={ICONS.forward} size={18} color={T.textMuted} />}
    </TouchableOpacity>
  );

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
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.settings}</Text>
        <View style={S.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {/* Profile card */}
        <View style={[S.profileCard, { backgroundColor: T.navBg }]}>
          <View style={[S.profileAvatar, { backgroundColor: '#4F5BD5' }]}>
            <Text style={S.profileInitials}>{initials}</Text>
          </View>
          <View style={S.profileInfo}>
            <Text style={[S.profileName, { color: T.textPrimary }]} numberOfLines={1}>
              {userName}
            </Text>
            <Text style={[S.profileEmail, { color: T.textSecondary }]} numberOfLines={1}>
              {userEmail}
            </Text>
            <View style={[S.planBadge, { backgroundColor: T.blue + '18' }]}>
              <Text style={[S.planBadgeText, { color: T.blue }]}>{t.freePlan}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[S.editBtn, { backgroundColor: T.answerGreen + '14' }]}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
            hitSlop={HIT_SLOP}
          >
            <Text style={[S.editBtnText, { color: T.answerGreen }]}>{t.edit}</Text>
          </TouchableOpacity>
        </View>

        <View style={[S.divBlock, { backgroundColor: T.bg }]} />

        {/* Account */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionLabel, { color: T.textMuted }]}>{t.accountSection}</Text>
          <SettingRow
            icon={ICONS.profile}
            label={t.editProfile}
            onPress={() => navigation.navigate('EditProfile')}
          />
          <SettingRow
            icon={ICONS.voice}
            label={p.myVoice}
            onPress={() => navigation.navigate('MyVoice')}
          />
          <SettingRow
            icon={ICONS.subscription}
            label={t.subscription}
            sub={t.freePlan}
            onPress={() => navigation.navigate('Subscription')}
          />
        </View>

        <View style={[S.divBlock, { backgroundColor: T.bg }]} />

        {/* Preferences */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionLabel, { color: T.textMuted }]}>{t.preferencesSection}</Text>

          <SettingRow
            icon={ICONS.ringtone}
            label={t.ringtoneTitle}
            onPress={() => navigation.navigate('Ringtone')}
          />

          {/* App Language */}
          <TouchableOpacity
            style={[S.row, { borderBottomColor: T.divider }]}
            onPress={() => setShowAppLangModal(true)}
            activeOpacity={0.7}
          >
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.language} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>{t.appLanguage}</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]} numberOfLines={1}>
                {LANGUAGE_NAMES[lang]}
              </Text>
            </View>
            <Icon name={ICONS.forward} size={18} color={T.textMuted} />
          </TouchableOpacity>

          {/* Call Language */}
          <TouchableOpacity
            style={[S.row, { borderBottomColor: T.divider }]}
            onPress={() => setShowCallLangModal(true)}
            activeOpacity={0.7}
          >
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.call} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>{t.callLanguage}</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]} numberOfLines={1}>
                {CALL_LANGUAGES.find(l => l.code === callLanguage)?.label || 'English'}
              </Text>
            </View>
            <Icon name={ICONS.forward} size={18} color={T.textMuted} />
          </TouchableOpacity>

          {/* Summary retention */}
          <TouchableOpacity
            style={[S.row, { borderBottomColor: T.divider }]}
            onPress={() => setShowRetentionModal(true)}
            activeOpacity={0.7}
          >
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.document} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>Summary retention</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]} numberOfLines={1}>
                {summaryRetention === null ? 'Keep until deleted' : `${summaryRetention} days`}
              </Text>
            </View>
            <Icon name={ICONS.forward} size={18} color={T.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={[S.divBlock, { backgroundColor: T.bg }]} />

        {/* Legal */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionLabel, { color: T.textMuted }]}>{t.legalSection}</Text>
          <SettingRow
            icon={ICONS.shield}
            label={s.safetyAlertsTitle}
            sub={s.settingsSub}
            onPress={() => navigation.navigate('SafetyAlerts')}
          />
          <SettingRow
            icon={ICONS.document}
            label={t.termsOfService}
            onPress={() => navigation.navigate('Terms')}
          />
          <SettingRow
            icon={ICONS.shield}
            label={t.privacyPolicy}
            onPress={() => navigation.navigate('Privacy')}
          />
        </View>

        <View style={[S.divBlock, { backgroundColor: T.bg }]} />

        {/* Sign Out */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <SettingRow
            icon={ICONS.signOut}
            label={t.signOut}
            onPress={handleSignOut}
            danger
            noArrow
          />
        </View>

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>

      <AppLangModal />
      <CallLangModal />
      <RetentionModal />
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
  scrollContent: { flexGrow: 1 },
  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: SPACING.xl, gap: SPACING.md,
  },
  profileAvatar: {
    width: rw(52), height: rw(52), borderRadius: rw(26),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  profileInitials: { color: '#FFF', fontSize: FONT.xl, fontWeight: '700' },
  profileInfo: { flex: 1, gap: rs(3), minWidth: 0 },
  profileName: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  profileEmail: { fontSize: FONT.sm },
  planBadge: {
    alignSelf: 'flex-start', paddingHorizontal: SPACING.sm,
    paddingVertical: rs(3), borderRadius: RADIUS.sm, marginTop: rs(2),
  },
  planBadgeText: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  editBtn: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.pill, flexShrink: 0 },
  editBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  divBlock: { height: SPACING.sm },
  section: { paddingBottom: rs(4) },
  sectionLabel: {
    fontSize: FONT.xs, fontWeight: '600', letterSpacing: 0.8,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: rs(6),
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.md, minHeight: TOUCH.md,
  },
  rowIcon: {
    width: rw(34), height: rw(34), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  rowContent: { flex: 1, minWidth: 0 },
  rowLabel: { fontSize: FONT.md },
  rowSub: { fontSize: FONT.sm, marginTop: rs(1) },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xl, maxHeight: '75%',
  },
  sheetHandle: {
    width: rw(36), height: rs(4), borderRadius: rs(2),
    alignSelf: 'center', marginVertical: SPACING.md,
  },
  sheetTitle: {
    fontSize: FONT.xl, fontWeight: '600',
    marginBottom: SPACING.lg, letterSpacing: -0.2,
  },
  langRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: SPACING.lg, borderBottomWidth: 1, minHeight: TOUCH.md,
    gap: SPACING.md,
  },
  langLabel: { flex: 1, fontSize: FONT.md },
  bottomPad: { height: SPACING.xl },
});
