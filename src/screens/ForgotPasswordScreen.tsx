import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { resetPassword } from '../services/supabase';
import { useTheme } from '../constants/theme';
import { Button, Input } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, rs, rw } from '../constants/responsive';

type Step = 'request' | 'sent';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

  const handleSend = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address');
      shake();
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPassword(email.trim().toLowerCase());
      setStep('sent');
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
      shake();
    } finally {
      setLoading(false);
    }
  };

  if (step === 'sent') {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        <View style={S.successContainer}>
          <View style={[S.successIconBox, { backgroundColor: T.answerGreen + '18' }]}>
            <Text style={S.successEmoji}>✅</Text>
          </View>
          <Text style={[S.successTitle, { color: T.textPrimary }]}>Check your email</Text>
          <Text style={[S.successBody, { color: T.textSecondary }]}>
            We sent a password reset link to{'\n'}
            <Text style={{ color: T.textPrimary, fontWeight: '600' }}>{email}</Text>
          </Text>
          <View style={S.successActions}>
            <Button label="Back to Login" onPress={() => navigation.navigate('Login')} />
            <Button
              label="Try another email"
              variant="outline"
              onPress={() => { setStep('request'); setEmail(''); setError(''); }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={S.backBtn} hitSlop={HIT_SLOP}>
          <Text style={[S.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Reset Password</Text>
        <View style={S.backBtn} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={S.inner}
      >
        {/* Icon */}
        <View style={S.iconSection}>
          <View style={[S.lockBox, { backgroundColor: T.answerGreen + '18' }]}>
            <Text style={S.lockEmoji}>🔒</Text>
          </View>
          <Text style={[S.title, { color: T.textPrimary }]}>Forgot your password?</Text>
          <Text style={[S.subtitle, { color: T.textSecondary }]}>
            Enter your email and we'll send a reset link
          </Text>
        </View>

        {/* Form */}
        <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>
          <Input
            value={email}
            onChangeText={v => { setEmail(v); setError(''); }}
            placeholder="Email address"
            keyboardType="email-address"
            returnKeyType="done"
            onSubmitEditing={handleSend}
            error={error}
            autoFocus
          />

          <Button
            label="Send Reset Link"
            onPress={handleSend}
            loading={loading}
            disabled={loading}
          />

          <TouchableOpacity
            style={S.backToLogin}
            onPress={() => navigation.navigate('Login')}
            hitSlop={HIT_SLOP}
          >
            <Text style={[S.backToLoginText, { color: T.blue }]}>
              ← Back to Sign In
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40, alignItems: 'flex-start' },
  backIcon: { fontSize: FONT.xxl },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  inner: { flex: 1, paddingHorizontal: SPACING.xxl },
  iconSection: {
    alignItems: 'center',
    paddingTop: SPACING.xxxl,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  lockBox: {
    width: rw(72),
    height: rw(72),
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  lockEmoji: { fontSize: FONT.xxxl },
  title: { fontSize: FONT.xxl, fontWeight: '600', textAlign: 'center', letterSpacing: -0.3 },
  subtitle: { fontSize: FONT.md, textAlign: 'center', lineHeight: rs(22) },
  form: { gap: SPACING.md },
  backToLogin: { alignItems: 'center', paddingVertical: SPACING.md },
  backToLoginText: { fontSize: FONT.md, fontWeight: '500' },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    gap: SPACING.lg,
  },
  successIconBox: {
    width: rw(80),
    height: rw(80),
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  successEmoji: { fontSize: FONT.display },
  successTitle: { fontSize: FONT.xxl, fontWeight: '700', textAlign: 'center', letterSpacing: -0.3 },
  successBody: { fontSize: FONT.md, textAlign: 'center', lineHeight: rs(24) },
  successActions: { width: '100%', gap: SPACING.md, marginTop: SPACING.sm },
});