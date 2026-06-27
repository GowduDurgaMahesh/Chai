import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar,
  KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { signIn, signUp } from '../services/supabase';
import { useTheme } from '../constants/theme';

type LoginNav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const T = useTheme();

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing', 'Please enter email and password.');
      return;
    }
    if (isSignUp && !fullName.trim()) {
      Alert.alert('Missing', 'Please enter your name.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email.trim(), password, fullName.trim());
        Alert.alert(
          '✅ Account Created!',
          'Please check your email to verify your account, then sign in.',
          [{ text: 'OK', onPress: () => setIsSignUp(false) }]
        );
      } else {
        await signIn(email.trim(), password);
        navigation.replace('Home');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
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
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={[styles.logoCircle, { backgroundColor: '#00C853' }]}>
              <Text style={styles.logoEmoji}>☕</Text>
            </View>
            <Text style={[styles.appName, { color: T.textPrimary }]}>Chai</Text>
            <Text style={[styles.tagline, { color: T.textSecondary }]}>
              Your AI calling companion
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={[styles.formTitle, { color: T.textPrimary }]}>
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </Text>

            {isSignUp && (
              <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
                <Text style={styles.inputIcon}>👤</Text>
                <TextInput
                  style={[styles.input, { color: T.textPrimary }]}
                  placeholder="Full name"
                  placeholderTextColor={T.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>
            )}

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
                autoCorrect={false}
              />
            </View>

            <View style={[styles.inputBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={[styles.input, { color: T.textPrimary }]}
                placeholder="Password"
                placeholderTextColor={T.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
              >
                <Text style={styles.eyeIcon}>
                  {showPassword ? '🙈' : '👁️'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.authBtn, { backgroundColor: '#00C853' }]}
              onPress={handleAuth}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.authBtnText}>
                  {isSignUp ? 'Create Account' : 'Sign In'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => setIsSignUp(!isSignUp)}
            >
              <Text style={[styles.switchText, { color: T.textSecondary }]}>
                {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                <Text style={{ color: '#1A73E8' }}>
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>

            {!isSignUp && (
              <TouchableOpacity
                style={styles.switchBtn}
                onPress={() => navigation.navigate('ForgotPassword')}
              >
                <Text style={[styles.switchText, { color: T.textMuted }]}>
                  Forgot your password?{' '}
                  <Text style={{ color: '#1A73E8' }}>Reset it</Text>
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 4,
  },
  logoEmoji: { fontSize: 40 },
  appName: {
    fontSize: 36,
    fontWeight: '300',
    letterSpacing: 2,
  },
  tagline: { fontSize: 14, marginTop: 4 },
  form: { gap: 14 },
  formTitle: {
    fontSize: 24,
    fontWeight: '400',
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    gap: 10,
  },
  inputIcon: { fontSize: 18 },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
  },
  eyeBtn: {
    padding: 4,
  },
  eyeIcon: { fontSize: 18 },
  authBtn: {
    borderRadius: 28,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    elevation: 4,
  },
  authBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  switchBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchText: { fontSize: 14 },
});