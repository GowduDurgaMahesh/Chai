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
import { signIn } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';
import { Button, Input, Icon, ICONS } from '../components/ui';
import { useStrings, Strings } from '../localization/LocalizationContext';
import { SPACING, FONT, RADIUS, HIT_SLOP, rs, rw } from '../constants/responsive';

type LoginNav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

function validate(email: string, password: string, t: Strings) {
  const errors: Record<string, string> = {};
  if (!email.trim()) errors.email = t.emailRequired;
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = t.enterValidEmail;
  if (!password) errors.password = t.passwordRequired;
  else if (password.length < 6) errors.password = t.passwordTooShort6;
  return errors;
}

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const route = useRoute<RouteProp<RootStackParamList, 'Login'>>();
  // Set when a recipient opens a Share Contact link and is not signed in yet.
  const pendingToken = route.params?.pendingToken;
  const T = useTheme();
  const t = useStrings();
  const passwordRef = useRef<RNTextInput>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleSignIn = async () => {
    setApiError('');
    const errs = validate(email, password, t);
    if (Object.keys(errs).length) { setErrors(errs); shake(); return; }
    setErrors({});
    setLoading(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
      if (pendingToken) navigation.replace('Connect', { token: pendingToken });
      else navigation.replace('Home');
    } catch (err: any) {
      const msg = err.message?.includes('Invalid')
        ? t.incorrectCredentials
        : err.message || t.signInFailedMsg;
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

  const clearError = (field: string) => {
    setErrors(p => { const n = { ...p }; delete n[field]; return n; });
    setApiError('');
  };

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={S.flex}>
        <ScrollView
          contentContainerStyle={S.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Logo */}
          <View style={S.logoSection}>
            <View style={[S.logoCircle, { backgroundColor: T.answerGreen }]}>
              <Text style={S.logoText}>chai</Text>
            </View>
            <Text style={[S.headline, { color: T.textPrimary }]}>{t.welcomeBack}</Text>
            <Text style={[S.subline, { color: T.textSecondary }]}>{t.signInToAccount}</Text>
          </View>

          {/* API Error Banner */}
          {apiError ? (
            <View style={[S.errorBanner, { backgroundColor: T.endRed + '15', borderColor: T.endRed + '40' }]}>
              <Icon name={ICONS.warning} size={16} color={T.endRed} />
              <Text style={[S.errorBannerText, { color: T.endRed }]}>{apiError}</Text>
            </View>
          ) : null}

          {/* Form */}
          <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>
            <Input
              value={email}
              onChangeText={v => { setEmail(v); clearError('email'); }}
              placeholder={t.emailPlaceholder}
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errors.email}
            />

            <Input
              value={password}
              onChangeText={v => { setPassword(v); clearError('password'); }}
              placeholder={t.passwordPlaceholder}
              secure
              returnKeyType="done"
              onSubmitEditing={handleSignIn}
              error={errors.password}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={S.forgotRow}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.forgotText, { color: T.blue }]}>{t.forgotPasswordLink}</Text>
            </TouchableOpacity>

            <Button
              label={t.signInBtn}
              onPress={handleSignIn}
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
              <View style={S.googleIconBox}>
                <Text style={S.googleG}>G</Text>
              </View>
              <Text style={[S.googleBtnText, { color: T.textPrimary }]}>
                {t.continueWithGoogle}
              </Text>
            </TouchableOpacity>

            {/* Sign Up */}
            <TouchableOpacity
              style={S.signUpRow}
              onPress={() => navigation.navigate('SignUp', pendingToken ? { pendingToken } : undefined)}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.signUpText, { color: T.textSecondary }]}>
                {t.noAccount}{'  '}
                <Text style={{ color: T.answerGreen, fontWeight: '700' }}>{t.createAccountLink}</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Terms */}
          <View style={S.terms}>
            <Text style={[S.termsText, { color: T.textMuted }]}>{t.bySigningIn} </Text>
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.xxl },
  logoSection: { alignItems: 'center', marginBottom: SPACING.xxl, marginTop: SPACING.lg, gap: SPACING.sm },
  logoCircle: {
    width: rw(64), height: rw(64), borderRadius: rs(18),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
    elevation: 8, shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12,
  },
  logoText: { color: '#FFF', fontSize: FONT.lg, fontWeight: '700', letterSpacing: -0.5 },
  headline: { fontSize: FONT.xxxl, fontWeight: '700', letterSpacing: -0.5 },
  subline: { fontSize: FONT.md },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md, marginBottom: SPACING.md,
  },
  errorBannerText: { fontSize: FONT.sm, fontWeight: '500', flex: 1 },
  form: { gap: SPACING.md },
  forgotRow: { alignSelf: 'flex-end', marginTop: -SPACING.xs },
  forgotText: { fontSize: FONT.sm, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginVertical: SPACING.xs },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: FONT.sm },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: rs(54), borderRadius: RADIUS.pill, borderWidth: 1.5, gap: SPACING.sm,
  },
  googleIconBox: {
    width: rw(20), height: rw(20), borderRadius: rw(10),
    alignItems: 'center', justifyContent: 'center',
  },
  googleG: { fontSize: FONT.md, fontWeight: '700', color: '#4285F4' },
  googleBtnText: { fontSize: FONT.md, fontWeight: '500' },
  disabled: { opacity: 0.65 },
  signUpRow: { alignItems: 'center', paddingVertical: SPACING.xs },
  signUpText: { fontSize: FONT.md, textAlign: 'center' },
  terms: { marginTop: 'auto', paddingTop: SPACING.xl, alignItems: 'center' },
  termsText: { fontSize: FONT.xs, lineHeight: rs(20) },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: FONT.xs, fontWeight: '600' },
});