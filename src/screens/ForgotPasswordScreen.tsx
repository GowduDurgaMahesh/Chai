import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { resetPassword } from '../services/supabase';
import { useTheme } from '../constants/theme';
import { Button, Input, Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, rw, rs } from '../constants/responsive';

type Step = 'request' | 'sent';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [step, setStep]       = useState<Step>('request');
  const [email, setEmail]     = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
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

  // ── Success state ────────────────────────────────────────────────────────────
  if (step === 'sent') {
    return (
      <SafeAreaView
        style={[S.container, { backgroundColor: T.bg }]}
        edges={['top', 'bottom']}
      >
        <StatusBar
          barStyle={T.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={T.bg}
        />
        <View style={S.successContainer}>
          <View style={[S.successIconBox, { backgroundColor: T.answerGreen + '18' }]}>
            <Icon name={ICONS.check} size={36} color={T.answerGreen} />
          </View>
          <Text style={[S.successTitle, { color: T.textPrimary }]}>Check your email</Text>
          <Text style={[S.successBody, { color: T.textSecondary }]}>
            We sent a password reset link to{'\n'}
            <Text style={{ color: T.textPrimary, fontWeight: '600' }}>{email}</Text>
          </Text>
          <View style={S.successActions}>
            <Button
              label="Back to Sign In"
              onPress={() => navigation.navigate('Login')}
            />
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

  // ── Request state ────────────────────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'bottom']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.backBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Reset Password</Text>
        <View style={S.backBtn} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={S.inner}
      >
        {/* Icon + copy */}
        <View style={S.iconSection}>
          <View style={[S.lockBox, { backgroundColor: T.answerGreen + '18' }]}>
            <Icon name={ICONS.lock} size={32} color={T.answerGreen} />
          </View>
          <Text style={[S.title, { color: T.textPrimary }]}>Forgot your password?</Text>
          <Text style={[S.subtitle, { color: T.textSecondary }]}>
            Enter your email and we'll send you a reset link.
          </Text>
        </View>

        {/* Form */}
        <Animated.View
          style={[S.form, { transform: [{ translateX: shakeAnim }] }]}
        >
          <Input
            value={email}
            onChangeText={v => { setEmail(v); setError(''); }}
            placeholder="Email address"
            keyboardType="email-address"
            autoCapitalize="none"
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

          {/* Back to sign in */}
          <TouchableOpacity
            style={S.backToLogin}
            onPress={() => navigation.navigate('Login')}
            hitSlop={HIT_SLOP}
            accessibilityLabel="Back to Sign In"
          >
            <Icon name={ICONS.back} size={14} color={T.blue} />
            <Text style={[S.backToLoginText, { color: T.blue }]}>
              Back to Sign In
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
  backBtn: { width: 52, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center',
  },

  inner: { flex: 1, padding: SPACING.xl, paddingTop: SPACING.xxl },

  iconSection: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  lockBox: {
    width: rw(80), height: rw(80), borderRadius: rw(40),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  title: { fontSize: FONT.xxl, fontWeight: '700', textAlign: 'center', letterSpacing: -0.3 },
  subtitle: { fontSize: FONT.md, textAlign: 'center', lineHeight: rs(22) },

  form: { gap: SPACING.md },

  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
  },
  backToLoginText: { fontSize: FONT.md, fontWeight: '500' },

  // Success
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxxl,
    gap: SPACING.lg,
  },
  successIconBox: {
    width: rw(88), height: rw(88), borderRadius: rw(44),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  successTitle: { fontSize: FONT.xxl, fontWeight: '700', textAlign: 'center', letterSpacing: -0.3 },
  successBody: { fontSize: FONT.md, textAlign: 'center', lineHeight: rs(22) },
  successActions: { width: '100%', gap: SPACING.md, marginTop: SPACING.sm },
});