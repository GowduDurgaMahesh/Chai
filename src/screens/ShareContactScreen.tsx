import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Image, StyleSheet,
  StatusBar, RefreshControl, ActivityIndicator, Alert, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import { getMyProfile, getAvatarPublicUrl, MyProfile } from '../services/profile';
import {
  createShareLink, getMyShareTokenStatus, shareErrorCodeOf,
  CreatedShareLink, ShareTokenStatus,
} from '../services/share';
import { useStrings } from '../localization/LocalizationContext';
import { useShareStrings, shareErrorText } from '../localization/shareStrings';
import { Icon, ICONS, Skeleton, ErrorState } from '../components/ui';
import { SPACING, FONT, RADIUS, HIT_SLOP, TOUCH, rw, rs } from '../constants/responsive';

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatLeft(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ShareContactScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const s = useShareStrings();

  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [latest, setLatest] = useState<ShareTokenStatus | null>(null);
  // The raw token exists only here, in memory. It is never saved on the phone.
  const [link, setLink] = useState<CreatedShareLink | null>(null);
  const [now, setNow] = useState(Date.now());

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');
    try {
      const [me, status] = await Promise.all([
        getMyProfile(),
        getMyShareTokenStatus().catch(() => null),
      ]);
      setProfile(me);
      setLatest(status);
      setNow(Date.now());

      // If the newest link in the database is not the link in memory, the
      // memory link is stale (used, replaced or expired). Stop showing it.
      setLink(current => {
        if (!current) return current;
        const sameExpiry = status &&
          Math.abs(new Date(status.expiresAt).getTime() - new Date(current.expiresAt).getTime()) < 1000;
        if (!status || !sameExpiry || status.state !== 'active') return null;
        return current;
      });
    } catch (err) {
      setLoadError(shareErrorText(shareErrorCodeOf(err), s));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [s]);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  // Countdown tick while a link is shown.
  useEffect(() => {
    if (!link) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [link]);

  const remainingMs = link ? new Date(link.expiresAt).getTime() - now : 0;
  const linkExpired = !!link && remainingMs <= 0;

  const makeLink = async () => {
    setBusy(true);
    try {
      const created = await createShareLink();
      setLink(created);
      setNow(Date.now());
      setLatest({
        id: 'current',
        createdAt: new Date().toISOString(),
        expiresAt: created.expiresAt,
        state: 'active',
      });
    } catch (err) {
      Alert.alert(s.shareContactTitle, shareErrorText(shareErrorCodeOf(err), s));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = () => {
    const hasOpenLink = (!!link && !linkExpired) || (!link && latest?.state === 'active');
    if (hasOpenLink) {
      Alert.alert(s.regenerateTitle, s.regenerateMsg, [
        { text: t.cancel, style: 'cancel' },
        { text: s.regenerateConfirm, style: 'destructive', onPress: makeLink },
      ]);
      return;
    }
    makeLink();
  };

  const handleShare = async () => {
    if (!link || linkExpired) return;
    try {
      await Share.share({
        title: s.shareSheetTitle,
        message: `${s.shareSheetMessage}\n${link.webUrl}`,
      });
    } catch {
      // The share sheet can be closed by the user. Nothing to do.
    }
  };

  const latestText = (): string => {
    switch (latest?.state) {
      case 'active': return s.lastLinkActive;
      case 'used': return s.lastLinkUsed;
      case 'expired': return s.lastLinkExpired;
      case 'revoked': return s.lastLinkRevoked;
      default: return s.lastLinkNone;
    }
  };
  const latestColor: string =
    latest?.state === 'active' ? T.answerGreen
      : latest?.state === 'used' ? T.blue
        : T.textSecondary;

  const ownerName = profile?.full_name || '';
  const avatarColor = getAvatarColor(ownerName || 'U');
  const avatarUrl = profile ? getAvatarPublicUrl(profile.avatar_path) : null;

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{s.shareContactTitle}</Text>
        <View style={S.headerBtn} />
      </View>

      {loading ? (
        <ScrollView style={S.flex} contentContainerStyle={S.scroll} showsVerticalScrollIndicator={false}>
          <Skeleton width={120} height={11} style={{ marginTop: SPACING.lg, marginBottom: SPACING.sm }} />
          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={S.ownerRow}>
              <Skeleton width={rw(52)} height={rw(52)} radius={rw(26)} />
              <View style={S.ownerInfo}>
                <Skeleton width="55%" height={14} />
                <Skeleton width="35%" height={12} style={{ marginTop: 6 }} />
              </View>
            </View>
            <View style={[S.cardDivider, { backgroundColor: T.divider }]} />
            <Skeleton width="35%" height={11} />
            <Skeleton width="90%" height={13} style={{ marginTop: 8 }} />
            <Skeleton width="70%" height={13} style={{ marginTop: 6 }} />
          </View>
          <Skeleton width={90} height={11} style={{ marginTop: SPACING.lg, marginBottom: SPACING.sm }} />
          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            {[1, 2, 3].map(i => (
              <Skeleton
                key={i}
                width={i === 3 ? '78%' : '92%'}
                height={13}
                style={{ marginTop: i === 1 ? 0 : 10 }}
              />
            ))}
          </View>
        </ScrollView>
      ) : loadError ? (
        <ErrorState
          title={t.somethingWentWrong}
          message={loadError}
          onRetry={() => load(false)}
          style={S.stateFlex}
        />
      ) : (
        <ScrollView
          style={S.flex}
          contentContainerStyle={S.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={T.answerGreen}
              colors={[T.answerGreen]}
            />
          }
        >
          {/* ── What the other person sees ── */}
          <Text style={[S.sectionLabel, { color: T.textMuted }]}>{s.whatPeopleSee}</Text>
          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={S.ownerRow}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={S.avatarImg} />
              ) : (
                <View style={[S.avatar, { backgroundColor: avatarColor }]}>
                  <Text style={S.avatarText}>{initialsOf(ownerName || '?')}</Text>
                </View>
              )}
              <View style={S.ownerInfo}>
                <Text style={[S.ownerName, { color: T.textPrimary }]} numberOfLines={1}>
                  {ownerName || '—'}
                </Text>
                <Text style={[S.ownerId, { color: T.textMuted }]} numberOfLines={1}>
                  {profile?.contact_id || '—'}
                </Text>
              </View>
            </View>
            <View style={[S.cardDivider, { backgroundColor: T.divider }]} />
            <Text style={[S.smallLabel, { color: T.textMuted }]}>{s.connectAboutLabel}</Text>
            {profile?.about_character ? (
              <Text style={[S.bodyText, { color: T.textPrimary }]}>{profile.about_character}</Text>
            ) : (
              <Text style={[S.bodyText, { color: T.textMuted }]}>{s.shareNoCharacter}</Text>
            )}
          </View>

          {/* ── Link rules ── */}
          <Text style={[S.sectionLabel, { color: T.textMuted }]}>{s.rulesTitle}</Text>
          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            {[s.shareRuleExpiry, s.shareRuleProfile, s.shareRulePrivate, s.shareRuleNoVoice, s.shareRuleSingle]
              .map((rule, i, all) => (
                <View key={i} style={[S.ruleRow, i < all.length - 1 && S.ruleRowGap]}>
                  <Icon name={ICONS.checkmark} size={15} color={T.answerGreen} style={{ marginTop: rs(3) }} />
                  <Text style={[S.ruleText, { color: T.textSecondary }]}>{rule}</Text>
                </View>
              ))}
          </View>

          {/* ── Current link in memory (owner just made it) ── */}
          {link ? (
            <>
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>{s.linkReadyTitle}</Text>
              <View style={[
                S.card,
                { backgroundColor: T.navBg, borderColor: linkExpired ? T.endRed + '55' : T.answerGreen + '66' },
              ]}>
                <View style={S.linkHeadRow}>
                  <View style={[S.linkIconBox, { backgroundColor: (linkExpired ? T.endRed : T.answerGreen) + '16' }]}>
                    <Icon name={ICONS.link} size={18} color={linkExpired ? T.endRed : T.answerGreen} />
                  </View>
                  <View style={S.linkHeadInfo}>
                    <Text style={[S.linkTitle, { color: T.textPrimary }]}>
                      {linkExpired ? s.connectInvalidTitle : s.linkReadyTitle}
                    </Text>
                    {!linkExpired ? (
                      <Text style={[S.linkSub, { color: T.textSecondary }]}>
                        {s.linkExpiresAt(formatClock(link.expiresAt))} {s.linkTimeLeft(formatLeft(remainingMs))}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {linkExpired ? (
                  <Text style={[S.bodyText, { color: T.textSecondary }]}>{s.linkExpiredNote}</Text>
                ) : (
                  <>
                    <Text
                      selectable
                      style={[S.linkBox, { color: T.textPrimary, backgroundColor: T.surface, borderColor: T.divider }]}
                    >
                      {link.webUrl}
                    </Text>
                    <TouchableOpacity
                      style={[S.primaryBtn, { backgroundColor: T.answerGreen }]}
                      onPress={handleShare}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={s.shareLinkBtn}
                    >
                      <Icon name={ICONS.share} size={18} color="#FFF" />
                      <Text style={S.primaryBtnText}>{s.shareLinkBtn}</Text>
                    </TouchableOpacity>
                  </>
                )}

                <TouchableOpacity
                  style={[S.secondaryBtn, { borderColor: T.divider, backgroundColor: T.surface }]}
                  onPress={handleGenerate}
                  disabled={busy}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={T.answerGreen} />
                  ) : (
                    <Icon name={ICONS.link} size={16} color={T.textPrimary} />
                  )}
                  <Text style={[S.secondaryBtnText, { color: T.textPrimary }]}>
                    {busy ? s.generatingLink : s.generateNewLink}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              {/* ── Last link status (the raw link is not stored) ── */}
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>{s.lastLinkTitle}</Text>
              <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
                <Text style={[S.bodyText, { color: T.textSecondary }]}>{latestText()}</Text>
                {latest?.state === 'active' ? (
                  <Text style={[S.smallText, { color: T.textMuted }]}>
                    {s.linkExpiresAt(formatClock(latest.expiresAt))}
                  </Text>
                ) : null}
                <Text style={[S.smallText, { color: T.textMuted }]}>{s.lastLinkHidden}</Text>

                <TouchableOpacity
                  style={[S.primaryBtn, { backgroundColor: T.answerGreen }]}
                  onPress={handleGenerate}
                  disabled={busy}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={latest ? s.generateNewLink : s.generateLink}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Icon name={ICONS.link} size={18} color="#FFF" />
                  )}
                  <Text style={S.primaryBtnText}>
                    {busy ? s.generatingLink : latest ? s.generateNewLink : s.generateLink}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={{ height: SPACING.xxxl }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderBottomWidth: 1, minHeight: TOUCH.lg,
  },
  headerBtn: { width: TOUCH.md, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  scroll: { padding: SPACING.xl, paddingBottom: SPACING.xxxl },
  stateFlex: { flex: 1, paddingVertical: SPACING.xxxl },

  sectionLabel: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase',
    marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },
  card: {
    borderRadius: RADIUS.lg, borderWidth: 1,
    padding: SPACING.lg, gap: SPACING.sm,
  },
  cardDivider: { height: 1, marginVertical: SPACING.xs },
  smallLabel: { fontSize: FONT.xs, fontWeight: '600' },
  smallText: { fontSize: FONT.xs, lineHeight: rs(18) },
  bodyText: { fontSize: FONT.sm, lineHeight: rs(21) },

  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: {
    width: rw(52), height: rw(52), borderRadius: rw(26),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  avatarImg: { width: rw(52), height: rw(52), borderRadius: rw(26), flexShrink: 0 },
  avatarText: { color: '#FFF', fontSize: FONT.md, fontWeight: '700' },
  ownerInfo: { flex: 1, minWidth: 0 },
  ownerName: { fontSize: FONT.md, fontWeight: '600' },
  ownerId: { fontSize: FONT.sm, marginTop: rs(2) },

  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  ruleRowGap: { marginBottom: SPACING.sm },
  ruleText: { flex: 1, fontSize: FONT.sm, lineHeight: rs(21) },

  linkHeadRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  linkIconBox: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  linkHeadInfo: { flex: 1, minWidth: 0 },
  linkTitle: { fontSize: FONT.md, fontWeight: '600' },
  linkSub: { fontSize: FONT.xs, marginTop: rs(2), lineHeight: rs(18) },
  linkBox: {
    fontSize: FONT.sm, lineHeight: rs(20),
    borderWidth: 1, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    marginTop: SPACING.xs,
  },

  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl,
    minHeight: TOUCH.md, paddingVertical: SPACING.md, marginTop: SPACING.xs,
  },
  primaryBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingHorizontal: SPACING.xl, minHeight: TOUCH.md, paddingVertical: SPACING.md,
  },
  secondaryBtnText: { fontSize: FONT.md, fontWeight: '600' },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  stateIconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center',
  },
  stateMsg: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
});
