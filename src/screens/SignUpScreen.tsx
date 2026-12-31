import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, TextInput as RNTextInput, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { signUp } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';
import { Button, Input, Icon, ICONS } from '../components/ui';
import { useStrings, Strings } from '../localization/LocalizationContext';
import { SPACING, FONT, RADIUS, HIT_SLOP, rs, rw } from '../constants/responsive';

type SignUpNav = NativeStackNavigationProp<RootStackParamList, 'SignUp'>;

function validate(name: string, email: string, password: string, confirm: string, t: Strings) {
  const e: Record<string, string> = {};
  if (!name.trim() || name.trim().length < 2)
    e.name = t.nameTooShort;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    e.email = t.invalidEmail;
  if (!password || password.length < 8)
    e.password = t.passwordTooShort;
  if (password && !/(?=.*[A-Za-z])(?=.*\d)/.test(password))
    e.password = t.passwordLettersNumbers;
  if (confirm !== password)
    e.confirm = t.passwordsNoMatch;
  return e;
}

function PasswordStrength({ password }: { password: string }) {
  const T = useTheme();
  const t = useStrings();
  if (!password) return null;
  const hasLength  = password.length >= 8;
  const hasLetter  = /[A-Za-z]/.test(password);
  const hasNumber  = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasLength, hasLetter, hasNumber, hasSpecial].filter(Boolean).length;
  const colors = ['#EF4444','#F97316','#EAB308','#22C55E'];
  const labels = [t.passwordWeak, t.passwordFair, t.passwordGood, t.passwordStrong];
  const color = colors[score - 1] || T.divider;
  const label = labels[score - 1] || '';
  return (
    <View style={ps.wrapper}>
      <View style={ps.bars}>
        {[1,2,3,4].map(i => (
          <View key={i} style={[ps.bar, { backgroundColor: i <= score ? color : T.divider }]} />
        ))}
      </View>
      {label ? <Text style={[ps.label, { color }]}>{label}</Text> : null}
    </View>
  );
}
const ps = StyleSheet.create({
  wrapper: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  bars: { flexDirection: 'row', gap: 4, flex: 1 },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  label: { fontSize: 11, fontWeight: '600', minWidth: 40 },
});

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpNav>();
  const route = useRoute<RouteProp<RootStackParamList, 'SignUp'>>();
  // Set when a recipient opens a Share Contact link and is not signed in yet.
  const pendingToken = route.params?.pendingToken;
  const T = useTheme();
  const t = useStrings();

  const emailRef    = useRef<RNTextInput>(null);
  const passwordRef = useRef<RNTextInput>(null);
  const confirmRef  = useRef<RNTextInput>(null);

  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const clearError = (field: string) => {
    setErrors(p => { const n = { ...p }; delete n[field]; return n; });
    setApiError('');
  };

  const handleSignUp = async () => {
    setApiError('');
    const errs = validate(name, email, password, confirm, t);
    if (Object.keys(errs).length) { setErrors(errs); shake(); return; }
    setErrors({});
    setLoading(true);
    try {
      await signUp(email.trim().toLowerCase(), password, name.trim());
      navigation.navigate('Login', pendingToken ? { pendingToken } : undefined);
    } catch (err: any) {
      const msg = err.message?.includes('already')
        ? t.accountAlreadyExists
        : err.message || t.signUpFailed;
      setApiError(msg);
      shake();
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setApiError('');
    setGoogleLoading(true);
    try {
      const success = await performGoogleSignIn();
      if (success) {
        if (pendingToken) navigation.replace('Connect', { token: pendingToken });
        else navigation.replace('Home');
      }
    } catch (err: any) {
      setApiError(err.message || t.googleFailed);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={S.backBtn} hitSlop={HIT_SLOP}>
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.createAccountTitle}</Text>
        <View style={S.backBtn} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={S.flex}>
        <ScrollView
          contentContainerStyle={S.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* API Error Banner */}
          {apiError ? (
            <View style={[S.errorBanner, { backgroundColor: T.endRed + '15', borderColor: T.endRed + '40' }]}>
              <Icon name={ICONS.warning} size={16} color={T.endRed} />
              <Text style={[S.errorBannerText, { color: T.endRed }]}>{apiError}</Text>
            </View>
          ) : null}

          <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>
            <Input
              value={name}
              onChangeText={v => { setName(v); clearError('name'); }}
              placeholder={t.fullNamePlaceholder}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.name}
            />
            <Input
              value={email}
              onChangeText={v => { setEmail(v); clearError('email'); }}
              placeholder={t.emailPlaceholder}
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errors.email}
            />
            <View>
              <Input
                value={password}
                onChangeText={v => { setPassword(v); clearError('password'); }}
                placeholder={t.passwordPlaceholder}
                secure
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
                error={errors.password}
              />
              <PasswordStrength password={password} />
            </View>
            <Input
              value={confirm}
              onChangeText={v => { setConfirm(v); clearError('confirm'); }}
              placeholder={t.confirmPasswordPlaceholder}
              secure
              returnKeyType="done"
              onSubmitEditing={handleSignUp}
              error={errors.confirm}
            />

            <Button
              label={t.createAccountTitle}
              onPress={handleSignUp}
              loading={loading}
              disabled={loading || googleLoading}
            />

            {/* Divider */}
            <View style={S.divider}>
              <View style={[S.dividerLine, { backgroundColor: T.divider }]} />
              <Text style={[S.dividerText, { color: T.textMuted }]}>{t.orLabel}</Text>
              <View style={[S.dividerLine, { backgroundColor: T.divider }]} />
            </View>

            {/* Google */}
            <TouchableOpacity
              style={[S.googleBtn, { backgroundColor: T.surface, borderColor: T.divider },
                (loading || googleLoading) && S.disabled]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.85}
              disabled={loading || googleLoading}
              accessibilityLabel={t.continueWithGoogle}
              accessibilityRole="button"
            >
              <Text style={S.googleG}>G</Text>
              <Text style={[S.googleBtnText, { color: T.textPrimary }]}>{t.continueWithGoogle}</Text>
            </TouchableOpacity>

            {/* Sign In */}
            <TouchableOpacity
              style={S.signInRow}
              onPress={() => navigation.navigate('Login', pendingToken ? { pendingToken } : undefined)}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.signInText, { color: T.textSecondary }]}>
                {t.alreadyHaveAccount}{'  '}
                <Text style={{ color: T.answerGreen, fontWeight: '700' }}>{t.signInLink}</Text>
              </Text>
            </TouchableOpacity>

            {/* Terms */}
            <View style={S.terms}>
              <Text style={[S.termsText, { color: T.textMuted }]}>
                {t.byCreating}{' '}
              </Text>
              <View style={S.termsLinks}>
                <TouchableOpacity onPress={() => navigation.navigate('Terms')} hitSlop={HIT_SLOP}>
                  <Text style={[S.termsLink, { color: T.blue }]}>{t.termsShort}</Text>
                </TouchableOpacity>
                <Text style={[S.termsText, { color: T.textMuted }]}> {t.andWord} </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Privacy')} hitSlop={HIT_SLOP}>
                  <Text style={[S.termsLink, { color: T.blue }]}>{t.privacyTitle}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  backBtn: { width: 40, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  scroll: { flexGrow: 1, padding: SPACING.xxl, gap: SPACING.md },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
  },
  errorBannerText: { fontSize: FONT.sm, fontWeight: '500', flex: 1 },
  form: { gap: SPACING.md },
  divider: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: FONT.sm },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: rs(54), borderRadius: RADIUS.pill, borderWidth: 1.5, gap: SPACING.sm,
  },
  googleG: { fontSize: FONT.md, fontWeight: '700', color: '#4285F4' },
  googleBtnText: { fontSize: FONT.md, fontWeight: '500' },
  disabled: { opacity: 0.65 },
  signInRow: { alignItems: 'center', paddingVertical: SPACING.xs },
  signInText: { fontSize: FONT.md, textAlign: 'center' },
  terms: { alignItems: 'center', paddingTop: SPACING.sm },
  termsText: { fontSize: FONT.xs, lineHeight: rs(20), textAlign: 'center' },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: FONT.xs, fontWeight: '600' },
});