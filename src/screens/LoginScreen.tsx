import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { signIn } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP } from '../constants/responsive';

type LoginNav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const T = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    return e;
  };

  const handleSignIn = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      navigation.replace('Home');
    } catch (err: any) {
      Alert.alert('Sign In Failed', err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const success = await performGoogleSignIn();
      if (success) navigation.replace('Home');
    } catch (err: any) {
      Alert.alert('Google Sign-In Failed', err.message || 'Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={T.bg}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={[styles.logoCircle, { backgroundColor: T.answerGreen }]}>
              <Text style={styles.logoEmoji}>☕</Text>
            </View>
            <Text style={[styles.appName, { color: T.textPrimary }]}>Welcome back</Text>
            <Text style={[styles.tagline, { color: T.textSecondary }]}>
              Sign in to your Chai account
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Email */}
            <View>
              <View style={[
                styles.inputBox,
                { backgroundColor: T.surface, borderColor: errors.email ? T.endRed : T.divider },
              ]}>
                <TextInput
                  style={[styles.input, { color: T.textPrimary }]}
                  placeholder="Email address"
                  placeholderTextColor={T.textMuted}
                  value={email}
                  onChangeText={v => { setEmail(v); setErrors(p => ({ ...p, email: '' })); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
              {errors.email ? (
                <Text style={[styles.errorText, { color: T.endRed }]}>{errors.email}</Text>
              ) : null}
            </View>

            {/* Password */}
            <View>
              <View style={[
                styles.inputBox,
                { backgroundColor: T.surface, borderColor: errors.password ? T.endRed : T.divider },
              ]}>
                <TextInput
                  style={[styles.inputFlex, { color: T.textPrimary }]}
                  placeholder="Password"
                  placeholderTextColor={T.textMuted}
                  value={password}
                  onChangeText={v => { setPassword(v); setErrors(p => ({ ...p, password: '' })); }}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleSignIn}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                  hitSlop={HIT_SLOP}
                >
                  <Text style={styles.eyeIcon}>
                    {showPassword ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>
              {errors.password ? (
                <Text style={[styles.errorText, { color: T.endRed }]}>{errors.password}</Text>
              ) : null}
            </View>

            {/* Forgot */}
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={HIT_SLOP}
              style={styles.forgotBtn}
            >
              <Text style={[styles.forgotText, { color: T.blue }]}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Sign In */}
            <TouchableOpacity
              style={[styles.authBtn, { backgroundColor: T.answerGreen }, loading && styles.disabled]}
              onPress={handleSignIn}
              activeOpacity={0.85}
              disabled={loading || googleLoading}
            >
              {loading
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.authBtnText}>Sign In</Text>}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
              <Text style={[styles.dividerText, { color: T.textMuted }]}>or</Text>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
            </View>

            {/* Google */}
            <TouchableOpacity
              style={[styles.googleBtn, { backgroundColor: T.surface, borderColor: T.divider }, googleLoading && styles.disabled]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.85}
              disabled={loading || googleLoading}
            >
              {googleLoading
                ? <ActivityIndicator color={T.textPrimary} />
                : <>
                    <Text style={styles.googleIcon}>G</Text>
                    <Text style={[styles.googleBtnText, { color: T.textPrimary }]}>Continue with Google</Text>
                  </>}
            </TouchableOpacity>

            {/* Sign Up */}
            <TouchableOpacity
              style={styles.signUpRow}
              onPress={() => navigation.navigate('SignUp')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.signUpText, { color: T.textSecondary }]}>
                Don't have an account?{' '}
                <Text style={{ color: T.answerGreen, fontWeight: '600' }}>Create account</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <View style={styles.termsSection}>
            <Text style={[styles.termsText, { color: T.textMuted }]}>By continuing, you agree to our </Text>
            <View style={styles.termsLinks}>
              <TouchableOpacity onPress={() => navigation.navigate('Terms')} hitSlop={HIT_SLOP}>
                <Text style={[styles.termsLink, { color: T.blue }]}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={[styles.termsText, { color: T.textMuted }]}> and </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Privacy')} hitSlop={HIT_SLOP}>
                <Text style={[styles.termsLink, { color: T.blue }]}>Privacy Policy</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.xxl,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: SPACING.xxxl,
    marginTop: SPACING.lg,
  },
  logoCircle: {
    width: TOUCH.xl,
    height: TOUCH.xl,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    elevation: 6,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  logoEmoji: { fontSize: FONT.xxl },
  appName: {
    fontSize: FONT.xxxl,
    fontWeight: '600',
    letterSpacing: -0.4,
    marginBottom: SPACING.xs,
  },
  tagline: { fontSize: FONT.md },
  form: { gap: SPACING.md },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.lg,
    minHeight: TOUCH.lg,
  },
  input: {
    flex: 1,
    fontSize: FONT.md,
    paddingVertical: SPACING.md,
  },
  inputFlex: {
    flex: 1,
    fontSize: FONT.md,
    paddingVertical: SPACING.md,
  },
  eyeBtn: { padding: SPACING.xs },
  eyeIcon: { fontSize: FONT.lg },
  errorText: {
    fontSize: FONT.xs,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  forgotBtn: { alignSelf: 'flex-end' },
  forgotText: { fontSize: FONT.sm, fontWeight: '500' },
  authBtn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    marginTop: SPACING.xs,
  },
  authBtnText: {
    color: '#FFF',
    fontSize: FONT.md,
    fontWeight: '600',
  },
  disabled: { opacity: 0.65 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginVertical: SPACING.xs,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: FONT.sm },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    gap: SPACING.sm,
  },
  googleIcon: {
    fontSize: FONT.lg,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleBtnText: {
    fontSize: FONT.md,
    fontWeight: '500',
  },
  signUpRow: { alignItems: 'center', paddingVertical: SPACING.xs },
  signUpText: { fontSize: FONT.md, textAlign: 'center' },
  termsSection: {
    marginTop: 'auto',
    paddingTop: SPACING.xl,
    alignItems: 'center',
  },
  termsText: { fontSize: FONT.xs, lineHeight: FONT.lg },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: FONT.xs },
});