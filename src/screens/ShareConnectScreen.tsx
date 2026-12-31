import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Image, StyleSheet,
  StatusBar, ActivityIndicator, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase } from '../services/supabase';
import { getAvatarPublicUrl } from '../services/profile';
import {
  extractShareToken, previewShareToken, requestConnectionWithToken,
  shareErrorCodeOf, SharePreview,
} from '../services/share';
import { notifyConnectionRequest } from '../services/connections';
import { useStrings } from '../localization/LocalizationContext';
import { useShareStrings, shareErrorText } from '../localization/shareStrings';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, TOUCH, rw, rs } from '../constants/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Connect'>;
type Stage = 'loading' | 'auth' | 'invalid' | 'ready' | 'sent';

const DEAD_CODES = [
  'TOKEN_NOT_FOUND',
  'TOKEN_EXPIRED',
  'TOKEN_ALREADY_USED',
  'TOKEN_REVOKED',
];

const MAX_MESSAGE = 200;

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function ShareConnectScreen({ route, navigation }: Props) {
  const T = useTheme();
  const t = useStrings();
  const s = useShareStrings();

  const [stage, setStage] = useState<Stage>('loading');
  const [owner, setOwner] = useState<SharePreview | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [dead, setDead] = useState(false);

  // A sent request must stay on the success screen. A preview call after that
  // returns empty (the token is now used), so do not run it again.
  const sentRef = useRef(false);
  const rawParam = route.params?.token;

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const run = async () => {
        const tk = extractShareToken(rawParam);
        setToken(tk);

        if (!tk) {
          setStage('invalid');
          return;
        }
        if (sentRef.current) return;

        setStage('loading');
        setRequestError('');
        setDead(false);

        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!active) return;
          if (!session) {
            setOwner(null);
            setStage('auth');
            return;
          }

          const preview = await previewShareToken(tk);
          if (!active) return;
          if (!preview) {
            setOwner(null);
            setStage('invalid');
            return;
          }
          setOwner(preview);
          setStage('ready');
        } catch (err) {
          if (!active) return;
          setRequestError(shareErrorText(shareErrorCodeOf(err), s));
          setStage('invalid');
        }
      };

      run();
      return () => { active = false; };
    }, [rawParam, s])
  );

  const handleClose = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigation.navigate('Home');
        return;
      }
    } catch {
      // fall through
    }
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Login');
  };

  const goSignIn = () => {
    if (!token) return;
    navigation.navigate('Login', { pendingToken: token });
  };

  const goSignUp = () => {
    if (!token) return;
    navigation.navigate('SignUp', { pendingToken: token });
  };

  const handleSend = async () => {
    if (!token || sending || dead) return;
    setSending(true);
    setRequestError('');
    try {
      const connectionId = await requestConnectionWithToken(token, message);
      if (connectionId) notifyConnectionRequest(connectionId);
      sentRef.current = true;
      setStage('sent');
    } catch (err) {
      const code = shareErrorCodeOf(err);
      setRequestError(shareErrorText(code, s));
      if (DEAD_CODES.includes(code)) setDead(true);
    } finally {
      setSending(false);
    }
  };

  const ownerName = owner?.fullName || '';
  const avatarUrl = owner ? getAvatarPublicUrl(owner.avatarPath) : null;
  const avatarColor = getAvatarColor(ownerName || 'U');

  const renderHeader = () => (
    <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
      <TouchableOpacity
        onPress={handleClose}
        style={S.headerBtn}
        hitSlop={HIT_SLOP}
        accessibilityLabel={t.close}
      >
        <Icon name={ICONS.close} size={22} color={T.textPrimary} />
      </TouchableOpacity>
      <Text style={[S.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>
        {s.connectTitle}
      </Text>
      <View style={S.headerBtn} />
    </View>
  );

  // ── Loading ────────────────────────────────────────────────────────────────
  if (stage === 'loading') {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <View style={S.stateWrap}>
          <ActivityIndicator size="large" color={T.answerGreen} />
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{s.connectLoading}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Invalid / expired / used / revoked ─────────────────────────────────────
  if (stage === 'invalid') {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.endRed + '12' }]}>
            <Icon name={ICONS.link} size={30} color={T.endRed} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{s.connectInvalidTitle}</Text>
          {requestError ? (
            <View style={[S.errorBox, S.errorBoxInline, { backgroundColor: T.endRed + '12', borderColor: T.endRed + '40' }]}>
              <Icon name={ICONS.warning} size={16} color={T.endRed} />
              <Text style={[S.errorText, { color: T.endRed }]}>{requestError}</Text>
            </View>
          ) : (
            <Text style={[S.stateMsg, { color: T.textSecondary }]}>{s.connectInvalidBody}</Text>
          )}
          <Text style={[S.stateHint, { color: T.textMuted }]}>{s.connectInvalidHint}</Text>
          <TouchableOpacity
            style={[S.primaryBtn, S.statePrimary, { backgroundColor: T.answerGreen }]}
            onPress={handleClose}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={S.primaryBtnText}>{s.connectBackBtn}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Sign in needed ─────────────────────────────────────────────────────────
  if (stage === 'auth') {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.answerGreen + '14' }]}>
            <Icon name={ICONS.link} size={30} color={T.answerGreen} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{s.connectSignInTitle}</Text>
          <Text style={[S.stateMsg, { color: T.textSecondary }]}>{s.connectSignInBody}</Text>
          <TouchableOpacity
            style={[S.primaryBtn, S.statePrimary, { backgroundColor: T.answerGreen }]}
            onPress={goSignIn}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={S.primaryBtnText}>{s.connectSignInBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[S.secondaryBtn, S.stateSecondary, { borderColor: T.divider, backgroundColor: T.surface }]}
            onPress={goSignUp}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={[S.secondaryBtnText, { color: T.textPrimary }]}>{s.connectSignUpBtn}</Text>
          </TouchableOpacity>
          <Text style={[S.stateHint, { color: T.textMuted }]}>{s.connectGuestNote}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Sent ───────────────────────────────────────────────────────────────────
  if (stage === 'sent') {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.answerGreen + '14' }]}>
            <Icon name={ICONS.check} size={30} color={T.answerGreen} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{s.connectSentTitle}</Text>
          <Text style={[S.stateMsg, { color: T.textSecondary }]}>{s.connectSentBody}</Text>
          <TouchableOpacity
            style={[S.primaryBtn, S.statePrimary, { backgroundColor: T.answerGreen }]}
            onPress={() => navigation.navigate('Contacts')}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={S.primaryBtnText}>{s.connectGoConnections}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[S.secondaryBtn, S.stateSecondary, { borderColor: T.divider, backgroundColor: T.surface }]}
            onPress={() => navigation.navigate('Home')}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={[S.secondaryBtnText, { color: T.textPrimary }]}>{s.connectGoHome}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Ready: owner basic profile + request form ──────────────────────────────
  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
      {renderHeader()}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={S.flex}
      >
        <ScrollView
          contentContainerStyle={S.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Owner card: only the allowed basic profile fields */}
          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={[S.avatarWrap, { backgroundColor: T.surface }]}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={S.avatarImg} />
              ) : (
                <View style={[S.avatar, { backgroundColor: avatarColor }]}>
                  <Text style={S.avatarText}>{initialsOf(ownerName || '?')}</Text>
                </View>
              )}
            </View>
            <Text style={[S.ownerName, { color: T.textPrimary }]}>{ownerName || '—'}</Text>
            {owner?.contactId ? (
              <Text style={[S.ownerId, { color: T.textMuted }]}>{owner.contactId}</Text>
            ) : null}
            {owner?.aboutCharacter ? (
              <>
                <View style={[S.cardDivider, { backgroundColor: T.divider }]} />
                <Text style={[S.smallLabel, { color: T.textMuted }]}>{s.connectAboutLabel}</Text>
                <Text style={[S.aboutText, { color: T.textPrimary }]}>{owner.aboutCharacter}</Text>
              </>
            ) : null}
          </View>

          {/* Request form */}
          <Text style={[S.formTitle, { color: T.textPrimary }]}>{s.connectRequestTitle}</Text>
          <Text style={[S.formNote, { color: T.textSecondary }]}>{s.connectRequestNote}</Text>

          {requestError ? (
            <View style={[S.errorBox, { backgroundColor: T.endRed + '12', borderColor: T.endRed + '40' }]}>
              <Icon name={ICONS.warning} size={16} color={T.endRed} />
              <Text style={[S.errorText, { color: T.endRed }]}>{requestError}</Text>
            </View>
          ) : null}

          {!dead ? (
            <>
              <Text style={[S.inputLabel, { color: T.textSecondary }]}>{s.connectMessageLabel}</Text>
              <TextInput
                style={[
                  S.messageInput,
                  { color: T.textPrimary, backgroundColor: T.surface, borderColor: T.divider },
                ]}
                value={message}
                onChangeText={v => setMessage(v.slice(0, MAX_MESSAGE))}
                placeholder={s.connectMessagePlaceholder}
                placeholderTextColor={T.textMuted}
                multiline
                maxLength={MAX_MESSAGE}
                autoCapitalize="sentences"
                editable={!sending}
                textAlignVertical="top"
                accessibilityLabel={s.connectMessageLabel}
              />

              <TouchableOpacity
                style={[
                  S.primaryBtn,
                  { backgroundColor: T.answerGreen, opacity: sending ? 0.7 : 1 },
                ]}
                onPress={handleSend}
                disabled={sending}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={s.connectSendBtn}
              >
                {sending ? <ActivityIndicator size="small" color="#FFF" /> : null}
                <Text style={S.primaryBtnText}>
                  {sending ? s.connectSending : s.connectSendBtn}
                </Text>
              </TouchableOpacity>

              <Text style={[S.formHint, { color: T.textMuted }]}>{s.connectNote}</Text>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderBottomWidth: 1, minHeight: TOUCH.lg,
  },
  headerBtn: { width: TOUCH.md, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },

  scroll: { padding: SPACING.xl, paddingBottom: SPACING.xxxl },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  stateIconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs,
  },
  stateTitle: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  stateMsg: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(21) },
  stateHint: { fontSize: FONT.xs, textAlign: 'center', lineHeight: rs(18) },

  card: {
    borderRadius: RADIUS.lg, borderWidth: 1,
    padding: SPACING.xl, alignItems: 'center', gap: SPACING.xs,
  },
  avatarWrap: {
    width: rw(84), height: rw(84), borderRadius: rw(42),
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  avatar: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFF', fontSize: FONT.xxl, fontWeight: '700' },
  ownerName: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center' },
  ownerId: { fontSize: FONT.sm, textAlign: 'center' },
  cardDivider: { height: 1, alignSelf: 'stretch', marginVertical: SPACING.md },
  smallLabel: { fontSize: FONT.xs, fontWeight: '600', alignSelf: 'flex-start' },
  aboutText: { fontSize: FONT.sm, lineHeight: rs(21), alignSelf: 'flex-start' },

  formTitle: { fontSize: FONT.lg, fontWeight: '600', marginTop: SPACING.xl },
  formNote: { fontSize: FONT.sm, lineHeight: rs(21), marginTop: SPACING.xs },
  formHint: { fontSize: FONT.xs, textAlign: 'center', marginTop: SPACING.sm },

  inputLabel: { fontSize: FONT.sm, fontWeight: '600', marginTop: SPACING.lg, marginBottom: SPACING.xs },
  messageInput: {
    borderWidth: 1, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    fontSize: FONT.md, minHeight: rs(84), textAlignVertical: 'top',
  },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
    marginTop: SPACING.md,
  },
  errorBoxInline: { marginTop: 0 },
  errorText: { fontSize: FONT.sm, fontWeight: '500', flex: 1, lineHeight: rs(20) },

  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl,
    minHeight: TOUCH.md, paddingVertical: SPACING.md, marginTop: SPACING.lg,
    alignSelf: 'stretch',
  },
  primaryBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingHorizontal: SPACING.xl, minHeight: TOUCH.md, paddingVertical: SPACING.md,
    alignSelf: 'stretch',
  },
  secondaryBtnText: { fontSize: FONT.md, fontWeight: '600' },
  statePrimary: { alignSelf: 'center', marginTop: SPACING.sm, paddingHorizontal: SPACING.xxl },
  stateSecondary: { alignSelf: 'center', marginTop: 0, paddingHorizontal: SPACING.xxl },
});
