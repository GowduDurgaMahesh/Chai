import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, TextInput,
  ActivityIndicator, Animated, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase, updateUserProfile } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

export default function EditProfileScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const toastAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setName(user.user_metadata?.full_name || '');
      setEmail(user.email || '');
      setAge(user.user_metadata?.age || '');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await updateUserProfile({ full_name: name.trim(), age });
      setLoading(false);
      setShowToast(true);
      Animated.sequence([
        Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start(() => setShowToast(false));
    } catch {
      setLoading(false);
    }
  };

  const initials = name
    .split(' ').filter(Boolean)
    .map(w => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  const avatarColor = getAvatarColor(name || 'U');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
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
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Edit Profile</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={styles.saveBtn}
          disabled={loading}
          hitSlop={HIT_SLOP}
        >
          {loading ? (
            <ActivityIndicator size="small" color={T.answerGreen} />
          ) : (
            <Text style={[styles.saveBtnText, { color: T.answerGreen }]}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <View style={[styles.avatar, { backgroundColor: avatarColor, shadowColor: avatarColor }]}>
              <Text style={styles.avatarText}>{initials}</Text>
              <View style={[styles.cameraBadge, { backgroundColor: T.answerGreen, borderColor: T.bg }]}>
                <Text style={styles.cameraIcon}>📷</Text>
              </View>
            </View>
            <TouchableOpacity hitSlop={HIT_SLOP}>
              <Text style={[styles.changePhotoText, { color: T.blue }]}>Change photo</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Name */}
            <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
              <Text style={[styles.inputLabel, { color: T.textMuted }]}>Full name</Text>
              <TextInput
                style={[styles.input, { color: T.textPrimary }]}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={T.textMuted}
                returnKeyType="next"
              />
            </View>

            {/* Age */}
            <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
              <Text style={[styles.inputLabel, { color: T.textMuted }]}>Age</Text>
              <TextInput
                style={[styles.input, { color: T.textPrimary }]}
                value={age}
                onChangeText={v => {
                  if (/^\d{0,3}$/.test(v)) setAge(v);
                }}
                placeholder="Your age"
                placeholderTextColor={T.textMuted}
                keyboardType="number-pad"
                maxLength={3}
                returnKeyType="done"
              />
            </View>

            {/* Email (read-only) */}
            <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider, opacity: 0.7 }]}>
              <Text style={[styles.inputLabel, { color: T.textMuted }]}>Email address</Text>
              <Text style={[styles.input, { color: T.textMuted }]} numberOfLines={1}>
                {email}
              </Text>
            </View>
            <Text style={[styles.helperText, { color: T.textMuted }]}>
              Email address cannot be changed
            </Text>

            {/* Change password link */}
            <TouchableOpacity
              style={styles.changePasswordBtn}
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.changePasswordText, { color: T.blue }]}>
                Change password →
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Toast */}
      {showToast && (
        <Animated.View style={[
          styles.toast,
          {
            backgroundColor: T.textPrimary,
            opacity: toastAnim,
            transform: [{
              translateY: toastAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            }],
          },
        ]}>
          <Text style={[styles.toastText, { color: T.bg }]}>
            Profile updated successfully ✅
          </Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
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
  saveBtn: { width: TOUCH.sm, alignItems: 'flex-end', justifyContent: 'center' },
  saveBtnText: { fontSize: FONT.md, fontWeight: '600' },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.xxxl,
    gap: SPACING.md,
  },
  avatar: {
    width: rw(96),
    height: rw(96),
    borderRadius: rw(48),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  avatarText: { color: '#FFF', fontSize: FONT.xxxl, fontWeight: '700' },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: rw(30),
    height: rw(30),
    borderRadius: rw(15),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
  },
  cameraIcon: { fontSize: FONT.sm },
  changePhotoText: { fontSize: FONT.sm, fontWeight: '500' },
  form: { gap: SPACING.md },
  inputBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    minHeight: TOUCH.lg,
    justifyContent: 'center',
  },
  inputLabel: { fontSize: FONT.xs, fontWeight: '500', marginBottom: rs(2) },
  input: { fontSize: FONT.md, paddingVertical: rs(4) },
  helperText: { fontSize: FONT.xs, marginTop: -SPACING.xs, marginLeft: rs(2) },
  changePasswordBtn: { paddingVertical: SPACING.sm },
  changePasswordText: { fontSize: FONT.md, fontWeight: '500' },
  toast: {
    position: 'absolute',
    bottom: SPACING.xxxl,
    left: SPACING.xl,
    right: SPACING.xl,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    elevation: 6,
  },
  toastText: { fontSize: FONT.sm, fontWeight: '500' },
});