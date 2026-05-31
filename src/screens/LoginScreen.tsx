import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { signIn, signUp } from '../services/supabase';
import { useTheme } from '../constants/theme';

import GoogleSignin from '../services/googleAuth';

type LoginNav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const T = useTheme();

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
          'Account Created!',
          'Please check your email to verify your account.',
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

  const handleGoogleSignIn = async () => {
    try {
      await GoogleSignin.hasPlayServices();

      const userInfo = await GoogleSignin.signIn();

      console.log(userInfo);

      navigation.replace('Home');
    } catch (error) {
      console.log(error);

      Alert.alert('Google Sign-In Failed');
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
    >
      <StatusBar
        barStyle={
          T.bg === '#FFFFFF'
            ? 'dark-content'
            : 'light-content'
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        {/* Logo */}
        <View style={styles.logoSection}>
          <View
            style={[
              styles.logoCircle,
              { backgroundColor: T.answerGreen },
            ]}
          >
            <Text style={styles.logoEmoji}>☕</Text>
          </View>

          <Text
            style={[
              styles.appName,
              { color: T.textPrimary },
            ]}
          >
            Chai
          </Text>

          <Text
            style={[
              styles.tagline,
              { color: T.textSecondary },
            ]}
          >
            Your AI calling companion
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text
            style={[
              styles.formTitle,
              { color: T.textPrimary },
            ]}
          >
            {isSignUp
              ? 'Create Account'
              : 'Welcome Back'}
          </Text>

          {isSignUp && (
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: T.surface,
                  borderColor: T.divider,
                },
              ]}
            >
              <Text style={styles.inputIcon}>👤</Text>

              <TextInput
                style={[
                  styles.input,
                  { color: T.textPrimary },
                ]}
                placeholder="Full name"
                placeholderTextColor={T.textMuted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: T.surface,
                borderColor: T.divider,
              },
            ]}
          >
            <Text style={styles.inputIcon}>✉️</Text>

            <TextInput
              style={[
                styles.input,
                { color: T.textPrimary },
              ]}
              placeholder="Email address"
              placeholderTextColor={T.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: T.surface,
                borderColor: T.divider,
              },
            ]}
          >
            <Text style={styles.inputIcon}>🔒</Text>

            <TextInput
              style={[
                styles.input,
                { color: T.textPrimary },
              ]}
              placeholder="Password"
              placeholderTextColor={T.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[
              styles.authBtn,
              { backgroundColor: T.answerGreen },
            ]}
            onPress={handleAuth}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.authBtnText}>
                {isSignUp
                  ? 'Create Account'
                  : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.googleBtn,
              { backgroundColor: '#FFFFFF' },
            ]}
            onPress={handleGoogleSignIn}
            activeOpacity={0.85}
          >
            <Text style={styles.googleBtnText}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
          style={styles.switchBtn}
          onPress={() => setIsSignUp(!isSignUp)}
        >
          <Text style={[styles.switchText, { color: T.textSecondary }]}>
            {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
            <Text style={{ color: T.blue }}>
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
              <Text style={{ color: T.blue }}>Reset it</Text>
            </Text>
          </TouchableOpacity>
        )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  logoSection: {
    alignItems: 'center',
    marginBottom: 48,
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

  logoEmoji: {
    fontSize: 40,
  },

  appName: {
    fontSize: 36,
    fontWeight: '300',
    letterSpacing: 2,
  },

  tagline: {
    fontSize: 14,
    marginTop: 4,
  },

  form: {
    gap: 14,
  },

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

  inputIcon: {
    fontSize: 18,
  },

  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
  },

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

  googleBtn: {
    borderRadius: 28,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    elevation: 2,
  },

  googleBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },

  switchBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },

  switchText: {
    fontSize: 14,
  },
});