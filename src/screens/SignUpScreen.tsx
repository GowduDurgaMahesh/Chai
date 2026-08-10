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
import { signUp } from '../services/supabase';
import { performGoogleSignIn } from '../services/googleAuth';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP } from '../constants/responsive';

type SignUpNav = NativeStackNavigationProp<RootStackParamList, 'SignUp'>;

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpNav>();
  const T = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!email || !/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email address';
    if (!password || password.length < 8) e.password = 'Password must be at least 8 characters';
    if (confirm !== password) e.confirm = 'Passwords do not match';
    return e;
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

  const handleSignUp = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim());
      Alert.alert(
        '✅ Account Created!',
        'Please check your email to verify your account, then sign in.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const InputField = ({
    label, value, onChange, secure, show, onToggle,
    error, keyboardType, capitalize, returnKey, onSubmit,
  }: any) => (
    <View>
      <View style={[
        styles.inputBox,
        { backgroundColor: T.surface, borderColor: error ? T.endRed : T.divider },
      ]}>
        <TextInput
          style={[styles.input, { color: T.textPrimary }]}
          placeholder={label}
          placeholderTextColor={T.textMuted}
          value={value}
          onChangeText={onChange}
          secureTextEntry={secure && !show}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={capitalize || 'none'}
          autoCorrect={false}
          returnKeyType={returnKey || 'next'}
          onSubmitEditing={onSubmit}
        />
        {secure && (
          <TouchableOpacity
            onPress={onToggle}
            style={styles.eyeBtn}
            hitSlop={HIT_SLOP}
          >
            <Text style={styles.eyeIcon}>{show ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        )}
      </View>
      {error ? (
        <Text style={[styles.errorText, { color: T.endRed }]}>{error}</Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.bg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Create Account</Text>
        <View style={styles.headerRight} />
      </View>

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
          <View style={styles.form}>
            <InputField
              label="Full name"
              value={name}
              onChange={(v: string) => { setName(v); setErrors(p => ({ ...p, name: '' })); }}
              error={errors.name}
              capitalize="words"
            />
            <InputField
              label="Email address"
              value={email}
              onChange={(v: string) => { setEmail(v); setErrors(p => ({ ...p, email: '' })); }}
              error={errors.email}
              keyboardType="email-address"
            />
            <InputField
              label="Password (min 8 characters)"
              value={password}
              onChange={(v: string) => { setPassword(v); setErrors(p => ({ ...p, password: '' })); }}
              error={errors.password}
              secure
              show={showPwd}
              onToggle={() => setShowPwd(!showPwd)}
            />
            <InputField
              label="Confirm password"
              value={confirm}
              onChange={(v: string) => { setConfirm(v); setErrors(p => ({ ...p, confirm: '' })); }}
              error={errors.confirm}
              secure
              show={showConf}
              onToggle={() => setShowConf(!showConf)}
              returnKey="done"
              onSubmit={handleSignUp}
            />

            {/* Create Account */}
            <TouchableOpacity
              style={[styles.authBtn, { backgroundColor: T.answerGreen }, loading && styles.disabled]}
              onPress={handleSignUp}
              activeOpacity={0.85}
              disabled={loading || googleLoading}
            >
              {loading
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.authBtnText}>Create Account</Text>}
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

            {/* Sign In */}
            <TouchableOpacity
              style={styles.signInRow}
              onPress={() => navigation.navigate('Login')}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.signInText, { color: T.textSecondary }]}>
                Already have an account?{' '}
                <Text style={{ color: T.answerGreen, fontWeight: '600' }}>Sign in</Text>
              </Text>
            </TouchableOpacity>

            {/* Terms */}
            <View style={styles.termsSection}>
              <Text style={[styles.termsText, { color: T.textMuted }]}>
                By creating an account, you agree to our{' '}
              </Text>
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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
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
  scroll: {
    flexGrow: 1,
    padding: SPACING.xxl,
    paddingBottom: SPACING.xxxl,
  },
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
  eyeBtn: { padding: SPACING.xs },
  eyeIcon: { fontSize: FONT.lg },
  errorText: {
    fontSize: FONT.xs,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  authBtn: {
    height: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xs,
    elevation: 4,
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
  signInRow: { alignItems: 'center', paddingVertical: SPACING.xs },
  signInText: { fontSize: FONT.md, textAlign: 'center' },
  termsSection: { alignItems: 'center', paddingTop: SPACING.md },
  termsText: { fontSize: FONT.xs, lineHeight: FONT.lg, textAlign: 'center' },
  termsLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  termsLink: { fontSize: FONT.xs },
});