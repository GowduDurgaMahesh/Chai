import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase, updateUserProfile } from '../services/supabase';
import { Button, Input } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, rw, rs } from '../constants/responsive';
import { SHADOW } from '../constants/design';

export default function EditProfileScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const toastAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setName(user.user_metadata?.full_name || '');
      setEmail(user.email || '');
      setAge(String(user.user_metadata?.age || ''));
    }
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const showToast = () => {
    setSaved(true);
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setSaved(false));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2)
      e.name = 'Name must be at least 2 characters';
    if (age && (isNaN(Number(age)) || Number(age) < 1 || Number(age) > 120))
      e.age = 'Enter a valid age (1–120)';
    return e;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); shake(); return; }
    setErrors({});
    setLoading(true);
    try {
      await updateUserProfile({ full_name: name.trim(), age: age || undefined });
      showToast();
    } catch (err: any) {
      setErrors({ name: err.message || 'Failed to update profile' });
      shake();
    } finally {
      setLoading(false);
    }
  };

  const initials = name
    .split(' ').filter(Boolean)
    .map(w => w[0]).join('')
    .toUpperCase().slice(0, 2) || 'U';

  const avatarColor = getAvatarColor(name || 'U');

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={S.headerBtn} hitSlop={HIT_SLOP}>
          <Text style={[S.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Edit Profile</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={S.headerBtn}
          disabled={loading}
          hitSlop={HIT_SLOP}
        >
          <Text style={[S.saveText, { color: loading ? T.textMuted : T.answerGreen }]}>
            {loading ? 'Saving…' : 'Save'}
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
          {/* Avatar */}
          <View style={S.avatarSection}>
            <View style={[S.avatar, { backgroundColor: avatarColor, ...SHADOW.colored(avatarColor) }]}>
              <Text style={S.avatarText}>{initials}</Text>
              <View style={[S.cameraBadge, { backgroundColor: T.answerGreen, borderColor: T.bg }]}>
                <Text style={S.cameraIcon}>📷</Text>
              </View>
            </View>
            <TouchableOpacity hitSlop={HIT_SLOP}>
              <Text style={[S.changePhotoText, { color: T.blue }]}>Change photo</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>
            <Input
              label="FULL NAME"
              value={name}
              onChangeText={v => { setName(v); setErrors(p => ({ ...p, name: '' })); }}
              placeholder="Your full name"
              autoCapitalize="words"
              returnKeyType="next"
              error={errors.name}
            />

            <Input
              label="AGE"
              value={age}
              onChangeText={v => {
                if (/^\d{0,3}$/.test(v)) {
                  setAge(v);
                  setErrors(p => ({ ...p, age: '' }));
                }
              }}
              placeholder="Your age"
              keyboardType="number-pad"
              maxLength={3}
              returnKeyType="done"
              error={errors.age}
            />

            <Input
              label="EMAIL ADDRESS"
              value={email}
              onChangeText={() => {}}
              placeholder="Email"
              editable={false}
            />
            <Text style={[S.helperText, { color: T.textMuted }]}>
              Email address cannot be changed
            </Text>

            <TouchableOpacity
              style={S.changePasswordBtn}
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.changePasswordText, { color: T.blue }]}>
                Change password →
              </Text>
            </TouchableOpacity>

            <Button
              label="Save Changes"
              onPress={handleSave}
              loading={loading}
              disabled={loading}
            />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Toast */}
      {saved && (
        <Animated.View style={[
          S.toast,
          { backgroundColor: T.answerGreen },
          {
            opacity: toastAnim,
            transform: [{
              translateY: toastAnim.interpolate({
                inputRange: [0, 1], outputRange: [20, 0],
              }),
            }],
          },
        ]}>
          <Text style={S.toastIcon}>✅</Text>
          <Text style={S.toastText}>Profile updated successfully</Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerBtn: { width: 52, alignItems: 'flex-start', justifyContent: 'center' },
  backIcon: { fontSize: FONT.xxl },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  saveText: { fontSize: FONT.md, fontWeight: '600' },
  scroll: { padding: SPACING.xl, paddingBottom: SPACING.xxxl },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  avatar: {
    width: rw(96),
    height: rw(96),
    borderRadius: rw(48),
    alignItems: 'center',
    justifyContent: 'center',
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
  helperText: {
    fontSize: FONT.xs,
    marginTop: -SPACING.sm,
    marginLeft: rs(2),
  },
  changePasswordBtn: { paddingVertical: SPACING.xs },
  changePasswordText: { fontSize: FONT.md, fontWeight: '500' },
  toast: {
    position: 'absolute',
    bottom: SPACING.xxxl,
    left: SPACING.xl,
    right: SPACING.xl,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    elevation: 8,
  },
  toastIcon: { fontSize: FONT.lg },
  toastText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600', flex: 1 },
});