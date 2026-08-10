import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { resetPassword } from '../services/supabase';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP } from '../constants/responsive';

type Step = 'request' | 'sent';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setStep('sent');
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'sent') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
        <View style={styles.successContainer}>
          <View style={[styles.successIcon, { backgroundColor: T.answerGreen + '20' }]}>
            <Text style={styles.successEmoji}>✅</Text>
          </View>
          <Text style={[styles.successTitle, { color: T.textPrimary }]}>
            Check your email
          </Text>
          <Text style={[styles.successBody, { color: T.textSecondary }]}>
            We sent a reset link to{'\n'}
            <Text style={{ color: T.textPrimary, fontWeight: '600' }}>{email}</Text>
          </Text>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: T.answerGreen }]}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.85}
          >
            <Text style={styles.btnText}>Back to Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ghostBtn, { borderColor: T.divider }]}
            onPress={() => { setStep('request'); setEmail(''); }}
            hitSlop={HIT_SLOP}
          >
            <Text style={[styles.ghostBtnText, { color: T.textSecondary }]}>
              Try another email
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Reset Password</Text>
        <View style={styles.headerRight} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        {/* Icon section */}
        <View style={styles.iconSection}>
          <View style={[styles.lockCircle, { backgroundColor: T.answerGreen + '20' }]}>
            <Text style={styles.lockEmoji}>🔒</Text>
          </View>
          <Text style={[styles.title, { color: T.textPrimary }]}>
            Forgot your password?
          </Text>
          <Text style={[styles.subtitle, { color: T.textSecondary }]}>
            Enter your email and we'll send you a reset link.
          </Text>
        </View>

        {/* Form */}
        <View style={styles.formSection}>
          <View style={[
            styles.inputBox,
            { backgroundColor: T.surface, borderColor: error ? T.endRed : T.divider },
          ]}>
            <TextInput
              style={[styles.input, { color: T.textPrimary }]}
              placeholder="Email address"
              placeholderTextColor={T.textMuted}
              value={email}
              onChangeText={v => { setEmail(v); setError(''); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleSend}
            />
          </View>
          {error ? (
            <Text style={[styles.errorText, { color: T.endRed }]}>{error}</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: T.answerGreen }, loading && styles.disabled]}
            onPress={handleSend}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.btnText}>Send Reset Link</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backToLogin}
            onPress={() => navigation.navigate('Login')}
            hitSlop={HIT_SLOP}
          >
            <Text style={[styles.backToLoginText, { color: T.blue }]}>
              Back to Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  inner: {
    flex: 1,
    paddingHorizontal: SPACING.xxl,
  },
  iconSection: {
    alignItems: 'center',
    paddingTop: SPACING.xxxl,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  lockCircle: {
    width: TOUCH.xl,
    height: TOUCH.xl,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  lockEmoji: { fontSize: FONT.xxxl },
  title: {
    fontSize: FONT.xxl,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: FONT.md,
    textAlign: 'center',
    lineHeight: FONT.xxl,
  },
  formSection: { gap: SPACING.md },
  inputBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.lg,
    minHeight: TOUCH.lg,
    justifyContent: 'center',
  },
  input: { fontSize: FONT.md },
  errorText: {
    fontSize: FONT.xs,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  btn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    marginTop: SPACING.xs,
  },
  btnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  ghostBtn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  ghostBtnText: { fontSize: FONT.md, fontWeight: '500' },
  disabled: { opacity: 0.65 },
  backToLogin: { alignItems: 'center', paddingVertical: SPACING.md },
  backToLoginText: { fontSize: FONT.md, fontWeight: '500' },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    gap: SPACING.lg,
  },
  successIcon: {
    width: TOUCH.xl,
    height: TOUCH.xl,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  successEmoji: { fontSize: FONT.xxxl },
  successTitle: {
    fontSize: FONT.xxl,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  successBody: {
    fontSize: FONT.md,
    textAlign: 'center',
    lineHeight: FONT.xxl,
    marginBottom: SPACING.sm,
  },
});