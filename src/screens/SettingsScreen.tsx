import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert, Modal, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, useThemeMode, ThemeMode } from '../constants/theme';
import { supabase, signOut } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { useBottomSheet } from '../utils/animations';
import { Icon, ICONS } from '../components/ui';
import { useStrings, useLang } from '../localization/LocalizationContext';
import { LangCode, LANGUAGE_NAMES } from '../localization/strings';

const APP_LANGUAGES = Object.entries(LANGUAGE_NAMES).map(([code, label]) => ({
  code: code as LangCode,
  label,
}));

const CALL_LANGUAGES: { code: LangCode; label: string }[] = [
  { code: 'en', label: LANGUAGE_NAMES.en },
  { code: 'hi', label: LANGUAGE_NAMES.hi },
  { code: 'te', label: LANGUAGE_NAMES.te },
  { code: 'ta', label: LANGUAGE_NAMES.ta },
  { code: 'kn', label: LANGUAGE_NAMES.kn },
  { code: 'ml', label: LANGUAGE_NAMES.ml },
];

type SheetType = ReturnType<typeof useBottomSheet>;

interface LangModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  languages: { code: LangCode; label: string }[];
  selected: string;
  onSelect: (code: LangCode) => void;
  sheet: SheetType;
}

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const { mode, setMode } = useThemeMode();
  const t = useStrings();
  const { lang, setLang } = useLang();

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [callLanguage, setCallLanguage] = useState('en');
  const [showAppLangModal, setShowAppLangModal] = useState(false);
  const [showCallLangModal, setShowCallLangModal] = useState(false);

  const appLangSheet = useBottomSheet(520);
  const callLangSheet = useBottomSheet(420);

  useEffect(() => { loadUserData(); loadCallLang(); }, []);

  const loadUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUserName(user.user_metadata?.full_name || 'User');
      setUserEmail(user.email || '');
    }
  };

  const loadCallLang = async () => {
    const cl = await AsyncStorage.getItem('call_language');
    if (cl) setCallLanguage(cl);
  };

  const openAppLang = () => {
    setShowAppLangModal(true);
    setTimeout(() => appLangSheet.open(), 30);
  };

  const openCallLang = () => {
    setShowCallLangModal(true);
    setTimeout(() => callLangSheet.open(), 30);
  };

  const handleAppLanguage = (code: LangCode) => {
    setLang(code);
    appLangSheet.close(() => setShowAppLangModal(false));
  };

  const handleCallLanguage = async (code: LangCode) => {
    setCallLanguage(code);
    await AsyncStorage.setItem('call_language', code);
    callLangSheet.close(() => setShowCallLangModal(false));
  };

  const handleSignOut = () => {
    Alert.alert(
      t.signOutConfirmTitle,
      t.signOutConfirmMsg,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.signOut, style: 'destructive',
          onPress: async () => {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          },
        },
      ]
    );
  };

  const initials = userName
    .split(' ').filter(Boolean)
    .map((w: string) => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  const getLangLabel = (code: string) =>
    LANGUAGE_NAMES[code as LangCode]?.split(' — ')[0] || 'English';

  const LangModal = ({
    visible, onClose, title, languages, selected, onSelect, sheet,
  }: LangModalProps) => (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View
        style={[S.modalOverlay, { opacity: sheet.backdropOpacity }]}
        pointerEvents="none"
      />
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={() => sheet.close(onClose)}
      />
      <Animated.View style={[
        S.modalSheet,
        { backgroundColor: T.navBg },
        { transform: [{ translateY: sheet.translateY }] },
      ]}>
        <SafeAreaView edges={['bottom']}>
          <View style={S.handleWrapper}>
            <View style={[S.handle, { backgroundColor: T.divider }]} />
          </View>
          <Text style={[S.modalTitle, { color: T.textPrimary }]}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            {languages.map((item, index) => {
              const isSelected = selected === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[
                    S.langRow,
                    {
                      borderBottomColor: T.divider,
                      borderBottomWidth: index === languages.length - 1 ? 0 : 1,
                    },
                    isSelected && { backgroundColor: T.answerGreen + '10' },
                  ]}
                  onPress={() => onSelect(item.code)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    S.langLabel,
                    { color: isSelected ? T.answerGreen : T.textPrimary },
                    isSelected && { fontWeight: '600' },
                  ]} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {isSelected && (
                    <Icon name={ICONS.save} size={18} color={T.answerGreen} />
                  )}
                </TouchableOpacity>
              );
            })}
            <View style={{ height: SPACING.xl }} />
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );

  const SettingRow = ({
    iconName, label, sub, onPress, danger, noArrow,
  }: {
    iconName: any; label: string; sub?: string;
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
        <Icon name={iconName} size={18} color={danger ? T.endRed : T.answerGreen} />
      </View>
      <View style={S.rowContent}>
        <Text style={[S.rowLabel, { color: danger ? T.endRed : T.textPrimary }]} numberOfLines={1}>
          {label}
        </Text>
        {sub && (
          <Text style={[S.rowSub, { color: T.textMuted }]} numberOfLines={1}>{sub}</Text>
        )}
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scrollContent}>

        {/* Profile Card */}
        <View style={[S.profileCard, { backgroundColor: T.navBg }]}>
          <View style={[S.profileAvatar, { backgroundColor: T.blue }]}>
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
              <Text style={[S.planBadgeText, { color: T.blue }]}>{t.freePlan.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View style={[S.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Account */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionHeader, { color: T.textMuted }]}>{t.account.toUpperCase()}</Text>
          <SettingRow
            iconName={ICONS.person}
            label={t.editProfile}
            onPress={() => navigation.navigate('EditProfile')}
          />
          <SettingRow
            iconName={ICONS.subscription}
            label={t.subscription}
            sub={t.freePlan}
            onPress={() => navigation.navigate('Subscription')}
          />
        </View>

        <View style={[S.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Preferences */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionHeader, { color: T.textMuted }]}>{t.preferences.toUpperCase()}</Text>

          <SettingRow
            iconName={ICONS.ringtone}
            label={t.ringtone}
            sub={t.defaultRingtone}
            onPress={() => navigation.navigate('Ringtone')}
          />

          {/* Appearance */}
          <View style={[S.row, { borderBottomColor: T.divider }]}>
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.appearance} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>{t.appearance}</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]}>
                {mode === 'light' ? t.light : mode === 'dark' ? t.dark : t.systemDefault}
              </Text>
            </View>
            <View style={S.themeToggle}>
              {([
                { key: 'light',  iconName: 'sunny-outline',    label: t.light },
                { key: 'dark',   iconName: 'moon-outline',     label: t.dark },
                { key: 'system', iconName: 'contrast-outline', label: 'Auto' },
              ] as { key: ThemeMode; iconName: any; label: string }[]).map(m => (
                <TouchableOpacity
                  key={m.key}
                  style={[
                    S.themeBtn,
                    { backgroundColor: mode === m.key ? T.answerGreen : T.surface },
                  ]}
                  onPress={() => setMode(m.key)}
                  activeOpacity={0.8}
                  accessibilityLabel={m.label}
                >
                  <Icon
                    name={m.iconName}
                    size={15}
                    color={mode === m.key ? '#FFFFFF' : T.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* App Language */}
          <TouchableOpacity
            style={[S.row, { borderBottomColor: T.divider }]}
            onPress={openAppLang}
            activeOpacity={0.7}
          >
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.language} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>{t.appLanguage}</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]}>{getLangLabel(lang)}</Text>
            </View>
            <Icon name={ICONS.forward} size={18} color={T.textMuted} />
          </TouchableOpacity>

          {/* Call Language */}
          <TouchableOpacity
            style={[S.row, { borderBottomColor: T.divider }]}
            onPress={openCallLang}
            activeOpacity={0.7}
          >
            <View style={[S.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Icon name={ICONS.callLang} size={18} color={T.answerGreen} />
            </View>
            <View style={S.rowContent}>
              <Text style={[S.rowLabel, { color: T.textPrimary }]}>{t.callLanguage}</Text>
              <Text style={[S.rowSub, { color: T.textMuted }]}>{getLangLabel(callLanguage)}</Text>
            </View>
            <Icon name={ICONS.forward} size={18} color={T.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={[S.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Legal */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <Text style={[S.sectionHeader, { color: T.textMuted }]}>{t.legalAndSupport.toUpperCase()}</Text>
          <SettingRow
            iconName={ICONS.terms}
            label={t.termsOfService}
            onPress={() => navigation.navigate('Terms')}
          />
          <SettingRow
            iconName={ICONS.privacy}
            label={t.privacyPolicy}
            onPress={() => navigation.navigate('Privacy')}
          />
        </View>

        <View style={[S.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Sign Out */}
        <View style={[S.section, { backgroundColor: T.navBg }]}>
          <SettingRow
            iconName={ICONS.signOut}
            label={t.signOut}
            onPress={handleSignOut}
            danger
            noArrow
          />
        </View>

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>

      <LangModal
        visible={showAppLangModal}
        onClose={() => setShowAppLangModal(false)}
        title={t.appLanguage}
        languages={APP_LANGUAGES}
        selected={lang}
        onSelect={handleAppLanguage}
        sheet={appLangSheet}
      />
      <LangModal
        visible={showCallLangModal}
        onClose={() => setShowCallLangModal(false)}
        title={t.callLanguage}
        languages={CALL_LANGUAGES}
        selected={callLanguage}
        onSelect={handleCallLanguage}
        sheet={callLangSheet}
      />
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
  scrollContent: { flexGrow: 1 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: SPACING.xl, gap: SPACING.md },
  profileAvatar: { width: rw(52), height: rw(52), borderRadius: rw(26), alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  profileInitials: { color: '#FFF', fontSize: FONT.xl, fontWeight: '700' },
  profileInfo: { flex: 1, gap: rs(3), minWidth: 0 },
  profileName: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  profileEmail: { fontSize: FONT.sm },
  planBadge: { alignSelf: 'flex-start', paddingHorizontal: SPACING.sm, paddingVertical: rs(3), borderRadius: RADIUS.sm, marginTop: rs(2) },
  planBadgeText: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  dividerBlock: { height: SPACING.sm },
  section: { paddingBottom: rs(4) },
  sectionHeader: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 0.8, paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: rs(6) },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1, gap: SPACING.md, minHeight: TOUCH.md },
  rowIcon: { width: rw(34), height: rw(34), borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowContent: { flex: 1, minWidth: 0 },
  rowLabel: { fontSize: FONT.md },
  rowSub: { fontSize: FONT.sm, marginTop: rs(1) },
  themeToggle: { flexDirection: 'row', gap: rs(4) },
  themeBtn: { width: rs(34), height: rs(34), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xl, maxHeight: '80%',
    elevation: 20, shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.15, shadowRadius: 20,
  },
  handleWrapper: { alignItems: 'center', paddingVertical: SPACING.md },
  handle: { width: rw(36), height: rs(4), borderRadius: rs(2) },
  modalTitle: { fontSize: FONT.xl, fontWeight: '700', marginBottom: SPACING.lg, letterSpacing: -0.3 },
  langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.lg, minHeight: TOUCH.md },
  langLabel: { flex: 1, fontSize: FONT.md },
  bottomPad: { height: SPACING.xl },
});