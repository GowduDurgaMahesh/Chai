import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, Alert, Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../constants/theme';
import { supabase, signOut } from '../services/supabase';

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
  { code: 'ml', label: 'Malayalam — മലయാളం' },
  { code: 'mr', label: 'Marathi — मराठी' },
  { code: 'gu', label: 'Gujarati — ગુજરાતી' },
];

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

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
    >
      <View style={[styles.rowIcon, {
        backgroundColor: danger ? T.endRed + '18' : T.answerGreen + '14',
      }]}>
        <Text style={styles.rowIconText}>{icon}</Text>
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: danger ? T.endRed : T.textPrimary }]}>
          {label}
        </Text>
        {sub && <Text style={[styles.rowSub, { color: T.textMuted }]}>{sub}</Text>}
      </View>
      {!noArrow && <Text style={[styles.rowArrow, { color: T.textMuted }]}>›</Text>}
    </TouchableOpacity>
  );

  const LangModal = ({ visible, onClose, title, languages, selected, onSelect }: {
    visible: boolean; onClose: () => void; title: string;
    languages: typeof APP_LANGUAGES; selected: string;
    onSelect: (code: string) => void;
  }) => (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.modalSheet, { backgroundColor: T.navBg }]}>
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
                <Text style={[styles.langLabel, {
                  color: selected === lang.code ? T.answerGreen : T.textPrimary,
                }]}>
                  {lang.label}
                </Text>
                {selected === lang.code && (
                  <Text style={[styles.checkmark, { color: T.answerGreen }]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: T.navBg }]}>
          <View style={[styles.profileAvatar, { backgroundColor: '#4F5BD5' }]}>
            <Text style={styles.profileInitials}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: T.textPrimary }]}>{userName}</Text>
            <Text style={[styles.profileEmail, { color: T.textSecondary }]}>{userEmail}</Text>
            <View style={[styles.planBadge, { backgroundColor: T.blue + '18' }]}>
              <Text style={[styles.planBadgeText, { color: T.blue }]}>FREE PLAN</Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: T.answerGreen + '14' }]}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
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
        <View style={[styles.section, { backgroundColor: T.navBg, marginBottom: 24 }]}>
          <SettingRow icon="🚪" label="Sign Out" onPress={handleSignOut} danger noArrow />
        </View>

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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  backBtn: { width: 40 },
  backIcon: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 14 },
  profileAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  profileInitials: { color: '#FFF', fontSize: 20, fontWeight: '700' },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  profileEmail: { fontSize: 13 },
  planBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, marginTop: 2 },
  planBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  editBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 },
  editBtnText: { fontSize: 14, fontWeight: '600' },
  dividerBlock: { height: 8 },
  section: { paddingBottom: 4 },
  sectionHeader: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, gap: 14 },
  rowIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowIconText: { fontSize: 17 },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15 },
  rowSub: { fontSize: 13, marginTop: 1 },
  rowArrow: { fontSize: 22 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 40, maxHeight: '70%' },
  modalHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginVertical: 12 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16, letterSpacing: -0.2 },
  langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1 },
  langLabel: { flex: 1, fontSize: 15 },
  checkmark: { fontSize: 18, fontWeight: '600' },
});