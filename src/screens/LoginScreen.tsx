import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { signIn } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';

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
    if (!email.trim()) e.email = 'Email address is required';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Please enter a valid email';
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
      if (success) {
        navigation.replace('Home');
      }
    } catch (err: any) {
      Alert.alert('Google Sign-In Failed', err.message || 'Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar
        barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'}
        backgroundColor={T.bg}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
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
                  style={[styles.input, { color: T.textPrimary, flex: 1 }]}
                  placeholder="Password"
                  placeholderTextColor={T.textMuted}
                  value={password}
                  onChangeText={v => { setPassword(v); setErrors(p => ({ ...p, password: '' })); }}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                >
                  <Text style={[styles.eyeIcon, { color: T.textSecondary }]}>
                    {showPassword ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>
              {errors.password ? (
                <Text style={[styles.errorText, { color: T.endRed }]}>{errors.password}</Text>
              ) : null}
            </View>

            {/* Forgot password */}
            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={[styles.forgotText, { color: T.blue }]}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Sign In button */}
            <TouchableOpacity
              style={[styles.authBtn, { backgroundColor: T.answerGreen }, loading && { opacity: 0.7 }]}
              onPress={handleSignIn}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.authBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
              <Text style={[styles.dividerText, { color: T.textMuted }]}>or</Text>
              <View style={[styles.dividerLine, { backgroundColor: T.divider }]} />
            </View>

            {/* Google Sign In */}
            <TouchableOpacity
              style={[styles.googleBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={handleGoogleSignIn}
              activeOpacity={0.85}
              disabled={googleLoading}
            >
              {googleLoading ? (
                <ActivityIndicator color={T.textPrimary} />
              ) : (
                <>
                  <Text style={styles.googleIcon}>G</Text>
                  <Text style={[styles.googleBtnText, { color: T.textPrimary }]}>
                    Continue with Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Sign Up link */}
            <TouchableOpacity
              style={styles.signUpRow}
              onPress={() => navigation.navigate('SignUp')}
            >
              <Text style={[styles.signUpText, { color: T.textSecondary }]}>
                Don't have an account?{' '}
                <Text style={{ color: T.answerGreen, fontWeight: '600' }}>Create account</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <View style={styles.termsSection}>
            <Text style={[styles.termsText, { color: T.textMuted }]}>
              By continuing, you agree to our{' '}
            </Text>
            <View style={styles.termsLinks}>
              <TouchableOpacity onPress={() => navigation.navigate('Terms')}>
                <Text style={[styles.termsLink, { color: T.blue }]}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={[styles.termsText, { color: T.textMuted }]}> and </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Privacy')}>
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
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 16,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 8,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  logoEmoji: { fontSize: 30 },
  appName: {
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  tagline: { fontSize: 15 },
  form: { gap: 12 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    paddingVertical: 12,
  },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 18 },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  forgotBtn: { alignSelf: 'flex-end' },
  forgotText: { fontSize: 14, fontWeight: '500' },
  authBtn: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    elevation: 4,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  authBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 4,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 13 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    gap: 10,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  signUpRow: { alignItems: 'center' },
  signUpText: { fontSize: 15, textAlign: 'center' },
  termsSection: {
    marginTop: 'auto',
    paddingTop: 24,
    alignItems: 'center',
  },
  termsText: { fontSize: 12, lineHeight: 20 },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: 12 },
});