import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, useThemeMode, ThemeMode } from '../constants/theme';
import { supabase, signOut } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const APP_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi — हिंदी' },
  { code: 'te', label: 'Telugu — తెలుగు' },
  { code: 'ta', label: 'Tamil — தமிழ்' },
  { code: 'kn', label: 'Kannada — ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam — മലയാളം' },
];

const CALL_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi — हिंदी' },
  { code: 'te', label: 'Telugu — తెలుగు' },
  { code: 'ta', label: 'Tamil — தமிழ்' },
  { code: 'kn', label: 'Kannada — ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam — മലയാളം' },
  { code: 'mr', label: 'Marathi — मराठी' },
  { code: 'gu', label: 'Gujarati — ગુજરાતી' },
];

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const { mode, setMode } = useThemeMode();

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [appLanguage, setAppLanguage] = useState('en');
  const [callLanguage, setCallLanguage] = useState('en');
  const [showAppLangModal, setShowAppLangModal] = useState(false);
  const [showCallLangModal, setShowCallLangModal] = useState(false);

  useEffect(() => { loadUserData(); loadSettings(); }, []);

  const loadUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUserName(user.user_metadata?.full_name || 'User');
      setUserEmail(user.email || '');
    }
  };

  const loadSettings = async () => {
    const al = await AsyncStorage.getItem('app_language');
    const cl = await AsyncStorage.getItem('call_language');
    if (al) setAppLanguage(al);
    if (cl) setCallLanguage(cl);
  };

  const handleAppLanguage = async (code: string) => {
    setAppLanguage(code);
    await AsyncStorage.setItem('app_language', code);
    setShowAppLangModal(false);
  };

  const handleCallLanguage = async (code: string) => {
    setCallLanguage(code);
    await AsyncStorage.setItem('call_language', code);
    setShowCallLangModal(false);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          await signOut();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  const initials = userName
    .split(' ').filter(Boolean)
    .map((w: string) => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  const getLangLabel = (code: string, list: typeof APP_LANGUAGES) =>
    list.find(l => l.code === code)?.label.split(' — ')[0] || 'English';

  const SettingRow = ({ icon, label, sub, onPress, danger, noArrow }: {
    icon: string; label: string; sub?: string;
    onPress?: () => void; danger?: boolean; noArrow?: boolean;
  }) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: T.divider }]}
      onPress={onPress}
      activeOpacity={0.7}
      hitSlop={HIT_SLOP}
    >
      <View style={[styles.rowIcon, {
        backgroundColor: danger ? T.endRed + '18' : T.answerGreen + '14',
      }]}>
        <Text style={styles.rowIconText}>{icon}</Text>
      </View>
      <View style={styles.rowContent}>
        <Text
          style={[styles.rowLabel, { color: danger ? T.endRed : T.textPrimary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {sub && (
          <Text style={[styles.rowSub, { color: T.textMuted }]} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
      {!noArrow && <Text style={[styles.rowArrow, { color: T.textMuted }]}>›</Text>}
    </TouchableOpacity>
  );

  const LangModal = ({ visible, onClose, title, languages, selected, onSelect }: {
    visible: boolean; onClose: () => void; title: string;
    languages: typeof APP_LANGUAGES; selected: string;
    onSelect: (code: string) => void;
  }) => (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <SafeAreaView
          edges={['bottom']}
          style={[styles.modalSheet, { backgroundColor: T.navBg }]}
        >
          <View style={[styles.modalHandle, { backgroundColor: T.divider }]} />
          <Text style={[styles.modalTitle, { color: T.textPrimary }]}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {languages.map(lang => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.langRow,
                  { borderBottomColor: T.divider },
                  selected === lang.code && { backgroundColor: T.answerGreen + '10' },
                ]}
                onPress={() => onSelect(lang.code)}
                activeOpacity={0.7}
              >
                <Text
                  style={[styles.langLabel, {
                    color: selected === lang.code ? T.answerGreen : T.textPrimary,
                  }]}
                  numberOfLines={1}
                >
                  {lang.label}
                </Text>
                {selected === lang.code && (
                  <Text style={[styles.checkmark, { color: T.answerGreen }]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Settings</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: T.navBg }]}>
          <View style={[styles.profileAvatar, { backgroundColor: '#4F5BD5' }]}>
            <Text style={styles.profileInitials}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: T.textPrimary }]} numberOfLines={1}>
              {userName}
            </Text>
            <Text style={[styles.profileEmail, { color: T.textSecondary }]} numberOfLines={1}>
              {userEmail}
            </Text>
            <View style={[styles.planBadge, { backgroundColor: T.blue + '18' }]}>
              <Text style={[styles.planBadgeText, { color: T.blue }]}>FREE PLAN</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: T.answerGreen + '14' }]}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
            hitSlop={HIT_SLOP}
          >
            <Text style={[styles.editBtnText, { color: T.answerGreen }]}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Account */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          <Text style={[styles.sectionHeader, { color: T.textMuted }]}>ACCOUNT</Text>
          <SettingRow
            icon="👤"
            label="Edit Profile"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <SettingRow
            icon="💳"
            label="Subscription"
            sub="Free Plan"
            onPress={() => navigation.navigate('Subscription')}
          />
        </View>

        <View style={[styles.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Preferences */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          <Text style={[styles.sectionHeader, { color: T.textMuted }]}>PREFERENCES</Text>

          <SettingRow
            icon="🔔"
            label="Ringtone"
            sub="Default"
            onPress={() => navigation.navigate('Ringtone')}
          />

          {/* Appearance */}
          <View style={[styles.row, { borderBottomColor: T.divider }]}>
            <View style={[styles.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Text style={styles.rowIconText}>🎨</Text>
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowLabel, { color: T.textPrimary }]}>Appearance</Text>
              <Text style={[styles.rowSub, { color: T.textMuted }]}>
                {mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System Default'}
              </Text>
            </View>
            <View style={styles.themeToggle}>
              {(['light', 'dark', 'system'] as ThemeMode[]).map(m => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: mode === m
                        ? T.answerGreen
                        : T.surface,
                    },
                  ]}
                  onPress={() => setMode(m)}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.themeBtnText,
                    { color: mode === m ? '#FFFFFF' : T.textSecondary },
                  ]}>
                    {m === 'system' ? 'Auto' : m === 'light' ? '☀️' : '🌙'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* App Language */}
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: T.divider }]}
            onPress={() => setShowAppLangModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Text style={styles.rowIconText}>🌐</Text>
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowLabel, { color: T.textPrimary }]}>App Language</Text>
              <Text style={[styles.rowSub, { color: T.textMuted }]}>
                {getLangLabel(appLanguage, APP_LANGUAGES)}
              </Text>
            </View>
            <Text style={[styles.rowArrow, { color: T.textMuted }]}>›</Text>
          </TouchableOpacity>

          {/* Call Language */}
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: T.divider }]}
            onPress={() => setShowCallLangModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.rowIcon, { backgroundColor: T.answerGreen + '14' }]}>
              <Text style={styles.rowIconText}>🗣️</Text>
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowLabel, { color: T.textPrimary }]}>Call Language</Text>
              <Text style={[styles.rowSub, { color: T.textMuted }]}>
                {getLangLabel(callLanguage, CALL_LANGUAGES)}
              </Text>
            </View>
            <Text style={[styles.rowArrow, { color: T.textMuted }]}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Legal */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          <Text style={[styles.sectionHeader, { color: T.textMuted }]}>LEGAL & SUPPORT</Text>
          <SettingRow
            icon="📄"
            label="Terms of Service"
            onPress={() => navigation.navigate('Terms')}
          />
          <SettingRow
            icon="🛡️"
            label="Privacy Policy"
            onPress={() => navigation.navigate('Privacy')}
          />
        </View>

        <View style={[styles.dividerBlock, { backgroundColor: T.bg }]} />

        {/* Sign Out */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          <SettingRow icon="🚪" label="Sign Out" onPress={handleSignOut} danger noArrow />
        </View>

        <SafeAreaView edges={['bottom']} style={styles.bottomPad} />
      </ScrollView>

      <LangModal
        visible={showAppLangModal}
        onClose={() => setShowAppLangModal(false)}
        title="App Language"
        languages={APP_LANGUAGES}
        selected={appLanguage}
        onSelect={handleAppLanguage}
      />
      <LangModal
        visible={showCallLangModal}
        onClose={() => setShowCallLangModal(false)}
        title="Call Language"
        languages={CALL_LANGUAGES}
        selected={callLanguage}
        onSelect={handleCallLanguage}
      />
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
  scrollContent: { flexGrow: 1 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  profileAvatar: {
    width: rw(52),
    height: rw(52),
    borderRadius: rw(26),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileInitials: { color: '#FFF', fontSize: FONT.xl, fontWeight: '700' },
  profileInfo: { flex: 1, gap: rs(3), minWidth: 0 },
  profileName: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  profileEmail: { fontSize: FONT.sm },
  planBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: rs(3),
    borderRadius: RADIUS.sm,
    marginTop: rs(2),
  },
  planBadgeText: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  editBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    flexShrink: 0,
  },
  editBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  dividerBlock: { height: SPACING.sm },
  section: { paddingBottom: rs(4) },
  sectionHeader: {
    fontSize: FONT.xs,
    fontWeight: '600',
    letterSpacing: 0.8,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: rs(6),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
    minHeight: TOUCH.md,
  },
  rowIcon: {
    width: rw(34),
    height: rw(34),
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowIconText: { fontSize: FONT.lg },
  rowContent: { flex: 1, minWidth: 0 },
  rowLabel: { fontSize: FONT.md },
  rowSub: { fontSize: FONT.sm, marginTop: rs(1) },
  rowArrow: { fontSize: FONT.xxl, flexShrink: 0 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
    maxHeight: '70%',
  },
  modalHandle: {
    width: rw(36),
    height: rs(4),
    borderRadius: rs(2),
    alignSelf: 'center',
    marginVertical: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT.xl,
    fontWeight: '600',
    marginBottom: SPACING.lg,
    letterSpacing: -0.2,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    minHeight: TOUCH.md,
  },
  themeToggle: {
    flexDirection: 'row',
    gap: rs(4),
  },
  themeBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: rs(6),
    borderRadius: RADIUS.sm,
    minWidth: rs(40),
    alignItems: 'center',
  },
  themeBtnText: {
    fontSize: FONT.xs,
    fontWeight: '600',
  },
  langLabel: { flex: 1, fontSize: FONT.md },
  checkmark: { fontSize: FONT.xl, fontWeight: '600' },
  bottomPad: { height: SPACING.xl },
});