import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, TextInput as RNTextInput, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { signIn } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';
import { Button, Input } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, rs } from '../constants/responsive';
import { SPACE } from '../constants/design';

type LoginNav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

function validate(email: string, password: string) {
  const errors: Record<string, string> = {};
  if (!email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  return errors;
}

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const T = useTheme();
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
    const errs = validate(email, password);
    if (Object.keys(errs).length) {
      setErrors(errs);
      shake();
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
      navigation.replace('Home');
    } catch (err: any) {
      const msg = err.message?.includes('Invalid')
        ? 'Incorrect email or password'
        : err.message || 'Sign in failed. Please try again.';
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
      if (success) navigation.replace('Home');
    } catch (err: any) {
      setApiError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const clearError = (field: string) => {
    setErrors(p => { const n = { ...p }; delete n[field]; return n; });
    setApiError('');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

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
            <Text style={[styles.headline, { color: T.textPrimary }]}>Welcome back</Text>
            <Text style={[styles.subline, { color: T.textSecondary }]}>
              Sign in to continue
            </Text>
          </View>

          {/* API Error Banner */}
          {apiError ? (
            <View style={[styles.errorBanner, { backgroundColor: T.endRed + '15', borderColor: T.endRed + '40' }]}>
              <Text style={styles.errorBannerIcon}>⚠️</Text>
              <Text style={[styles.errorBannerText, { color: T.endRed }]}>{apiError}</Text>
            </View>
          ) : null}

          {/* Form */}
          <Animated.View style={[styles.form, { transform: [{ translateX: shakeAnim }] }]}>
            <Input
              value={email}
              onChangeText={v => { setEmail(v); clearError('email'); }}
              placeholder="Email address"
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errors.email}
            />

            <Input
              value={password}
              onChangeText={v => { setPassword(v); clearError('password'); }}
              placeholder="Password"
              secure
              returnKeyType="done"
              onSubmitEditing={handleSignIn}
              error={errors.password}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotRow}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.forgotText, { color: T.blue }]}>
                Forgot password?
              </Text>
            </TouchableOpacity>

            <Button
              label="Sign In"
              onPress={handleSignIn}
              loading={loading}
              disabled={loading || googleLoading}
            />

            {/* Divider */}
            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
              <Text style={[styles.dividerText, { color: T.textMuted }]}>or</Text>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
            </View>

            {/* Google */}
            <Button
              label="Continue with Google"
              onPress={handleGoogleSignIn}
              variant="outline"
              loading={googleLoading}
              disabled={loading || googleLoading}
              icon="G"
            />

            {/* Sign Up */}
            <TouchableOpacity
              style={styles.signUpRow}
              onPress={() => navigation.navigate('SignUp')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.signUpText, { color: T.textSecondary }]}>
                Don't have an account?{'  '}
                <Text style={{ color: T.answerGreen, fontWeight: '700' }}>
                  Create account
                </Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Terms */}
          <View style={styles.terms}>
            <Text style={[styles.termsText, { color: T.textMuted }]}>
              By continuing, you agree to our{' '}
            </Text>
            <View style={styles.termsLinks}>
              <TouchableOpacity onPress={() => navigation.navigate('Terms')} hitSlop={HIT_SLOP}>
                <Text style={[styles.termsLink, { color: T.blue }]}>Terms</Text>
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
    marginBottom: SPACING.xxl,
    marginTop: SPACING.lg,
    gap: SPACING.sm,
  },
  logoCircle: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    elevation: 8,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  logoEmoji: { fontSize: rs(30) },
  headline: {
    fontSize: FONT.xxxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subline: { fontSize: FONT.md },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorBannerIcon: { fontSize: FONT.md },
  errorBannerText: { fontSize: FONT.sm, fontWeight: '500', flex: 1 },
  form: { gap: SPACING.md },
  forgotRow: { alignSelf: 'flex-end', marginTop: -SPACING.xs },
  forgotText: { fontSize: FONT.sm, fontWeight: '600' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginVertical: SPACING.xs,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: FONT.sm },
  signUpRow: { alignItems: 'center', paddingVertical: SPACING.xs },
  signUpText: { fontSize: FONT.md, textAlign: 'center' },
  terms: {
    marginTop: 'auto',
    paddingTop: SPACING.xl,
    alignItems: 'center',
  },
  termsText: { fontSize: FONT.xs, lineHeight: rs(20) },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: FONT.xs, fontWeight: '600' },
});