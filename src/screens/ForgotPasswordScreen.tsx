import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { resetPassword } from '../services/supabase';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const T = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert('Missing', 'Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.backText, { color: T.blue }]}>← Back</Text>
        </TouchableOpacity>

        {!sent ? (
          <>
            {/* Header */}
            <View style={styles.headerSection}>
              <Text style={styles.headerEmoji}>🔑</Text>
              <Text style={[styles.title, { color: T.textPrimary }]}>
                Forgot Password
              </Text>
              <Text style={[styles.subtitle, { color: T.textSecondary }]}>
                Enter your email and we'll send you a reset link.
              </Text>
            </View>

            {/* Email input */}
            <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={[styles.input, { color: T.textPrimary }]}
                placeholder="Email address"
                placeholderTextColor={T.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoFocus
              />
            </View>

            {/* Submit button */}
            <TouchableOpacity
              style={[styles.resetBtn, { backgroundColor: T.blue }]}
              onPress={handleReset}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.resetBtnText}>Send Reset Link</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          /* Success state */
          <View style={styles.successSection}>
            <Text style={styles.successEmoji}>📧</Text>
            <Text style={[styles.successTitle, { color: T.textPrimary }]}>
              Check Your Email
            </Text>
            <Text style={[styles.successSub, { color: T.textSecondary }]}>
              We sent a password reset link to:
            </Text>
            <Text style={[styles.successEmail, { color: T.blue }]}>
              {email}
            </Text>
            <Text style={[styles.successNote, { color: T.textMuted }]}>
              Click the link in the email to reset your password. Check your spam folder if you don't see it.
            </Text>
            <TouchableOpacity
              style={[styles.resetBtn, { backgroundColor: T.blue, marginTop: 24 }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Text style={styles.resetBtnText}>Back to Sign In</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resendBtn}
              onPress={() => setSent(false)}
            >
              <Text style={[styles.resendText, { color: T.textSecondary }]}>
                Didn't receive it?{' '}
                <Text style={{ color: T.blue }}>Resend</Text>
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 16 },
  backBtn: { paddingVertical: 8, marginBottom: 24 },
  backText: { fontSize: 15, fontWeight: '500' },
  headerSection: { alignItems: 'center', marginBottom: 40, gap: 12 },
  headerEmoji: { fontSize: 56 },
  title: { fontSize: 28, fontWeight: '300' },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, gap: 10, marginBottom: 16 },
  inputIcon: { fontSize: 18 },
  input: { flex: 1, fontSize: 16, paddingVertical: 14 },
  resetBtn: { borderRadius: 28, paddingVertical: 16, alignItems: 'center', elevation: 4 },
  resetBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  successSection: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  successEmoji: { fontSize: 64, marginBottom: 8 },
  successTitle: { fontSize: 26, fontWeight: '300' },
  successSub: { fontSize: 15 },
  successEmail: { fontSize: 16, fontWeight: '600' },
  successNote: { fontSize: 13, textAlign: 'center', lineHeight: 20, paddingHorizontal: 16, marginTop: 8 },
  resendBtn: { paddingVertical: 12 },
  resendText: { fontSize: 14 },
});