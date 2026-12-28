import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme, Theme } from '../constants/theme';
import { Icon, ICONS, IconName } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { useLang } from '../localization/LocalizationContext';
import { useSubscriptionStrings } from '../localization/subscriptionStrings';
import {
  getMySubscriptionState, getAiCallExtensionStatus,
  AI_CALL_EXTENSION_PRICE_INR, AI_CALL_EXTENSION_SECONDS,
  AiCallExtensionStatus, SubscriptionState, PlanId,
} from '../services/connections';

// ─── Real product facts (the server enforces all of these) ───────────────────
const PLAN_ORDER: PlanId[] = ['free', 'pro', 'premium'];
const PLAN_NAME: Record<PlanId, string> = { free: 'Free', pro: 'Pro', premium: 'Premium' };
const PLAN_PRICE: Record<PlanId, string> = { free: '₹0', pro: '₹149', premium: '₹349' };
const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, premium: 2 };
const PLAN_CONTACTS: Record<PlanId, number> = { free: 0, pro: 10, premium: 15 };
const PLAN_DAILY_MINUTES: Record<PlanId, number> = { free: 0, pro: 15, premium: 30 };
const EXTENSION_MINUTES = Math.round(AI_CALL_EXTENSION_SECONDS / 60);

// Text and border accents stay readable on cards in both themes.
function planAccent(plan: PlanId, T: Theme): string {
  if (plan === 'premium') return T.isDark ? '#A78BFA' : '#7C3AED';
  if (plan === 'pro') return T.isDark ? T.blue : '#1557B0';
  return T.textSecondary;
}

// Solid fills are darker so white labels keep contrast in both themes.
function planFill(plan: PlanId, T: Theme): string {
  if (plan === 'premium') return '#7C3AED';
  if (plan === 'pro') return '#1A73E8';
  return T.isDark ? '#6B7280' : '#4B5563';
}

function positiveAccent(T: Theme): string {
  return T.isDark ? T.answerGreen : '#15803D';
}

const GREEN_FILL = '#15803D';

const LOCALE_BY_LANG: Record<string, string> = { en: 'en-IN', hi: 'hi-IN' };

function formatDate(iso: string, lang: string): string {
  try {
    return new Date(iso).toLocaleDateString(LOCALE_BY_LANG[lang] ?? 'en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

// ─── Small building blocks ────────────────────────────────────────────────────
function InfoRow({ label, value, valueColor }: { label: string; value: string; valueColor: string }) {
  const T = useTheme();
  return (
    <View style={S.infoRow}>
      <Text style={[S.infoLabel, { color: T.textSecondary }]}>{label}</Text>
      <Text style={[S.infoValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

function StatBox({ label, value, accent }: { label: string; value: string; accent: string }) {
  const T = useTheme();
  return (
    <View style={[S.statBox, { backgroundColor: T.surface, borderColor: T.divider }]}>
      <Text style={[S.statValue, { color: accent }]}>{value}</Text>
      <Text style={[S.statLabel, { color: T.textSecondary }]}>{label}</Text>
    </View>
  );
}

function Bullet({ text, color, icon = ICONS.checkmark }: { text: string; color: string; icon?: IconName }) {
  const T = useTheme();
  return (
    <View style={S.bulletRow}>
      <View style={[S.bulletDot, { backgroundColor: color + '1F' }]}>
        <Icon name={icon} size={11} color={color} />
      </View>
      <Text style={[S.bulletText, { color: T.textSecondary }]}>{text}</Text>
    </View>
  );
}

function PlanLimitRow({
  plan, text, last,
}: {
  plan: PlanId;
  text: string;
  last: boolean;
}) {
  const T = useTheme();
  const accent = planAccent(plan, T);
  return (
    <View
      style={[
        S.limitRow,
        !last && { borderBottomColor: T.divider, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <View style={[S.planPill, { backgroundColor: accent + '1A', borderColor: accent + '40' }]}>
        <Text style={[S.planPillText, { color: accent }]}>{PLAN_NAME[plan]}</Text>
      </View>
      <Text style={[S.limitText, { color: T.textSecondary }]}>{text}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
const EMPTY_SUBSCRIPTION: SubscriptionState = {
  plan: 'free',
  status: 'active',
  provider: null,
  currentPeriodEnd: null,
  isExpired: false,
};

const EMPTY_EXTENSION: AiCallExtensionStatus = {
  plan: 'free',
  remainingSeconds: 0,
  freeMonthlyUsed: false,
  pendingOrderId: null,
  canPurchase: false,
};

export default function SubscriptionScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const s = useSubscriptionStrings();
  const { lang } = useLang();

  const [subscription, setSubscription] = useState<SubscriptionState>(EMPTY_SUBSCRIPTION);
  const [extension, setExtension] = useState<AiCallExtensionStatus>(EMPTY_EXTENSION);
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>('pro');
  const [loaded, setLoaded] = useState(false);

  const loadSubscriptionData = useCallback(async () => {
    try {
      const [sub, ext] = await Promise.all([
        getMySubscriptionState(),
        getAiCallExtensionStatus(),
      ]);
      setSubscription(sub);
      setExtension(ext);
      setSelectedPlanId(sub.plan === 'free' ? 'pro' : sub.plan);
    } catch {
      setSubscription(EMPTY_SUBSCRIPTION);
      setExtension(EMPTY_EXTENSION);
      setSelectedPlanId('pro');
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSubscriptionData();
    }, [loadSubscriptionData])
  );

  const greenAccent = positiveAccent(T);
  const currentPlanId = subscription.plan;
  const currentAccent = planAccent(currentPlanId, T);
  const selectedAccent = planFill(selectedPlanId, T);
  const isCurrentSelected = selectedPlanId === currentPlanId;
  const isUpgrade = PLAN_RANK[selectedPlanId] > PLAN_RANK[currentPlanId];

  // Billing state text and color.
  const paidActive = currentPlanId !== 'free' && subscription.status === 'active' && !subscription.isExpired;
  const billingStatusText =
    currentPlanId === 'free' && subscription.status === 'active' && !subscription.isExpired
      ? s.statusFree
      : subscription.isExpired || subscription.status === 'expired'
      ? s.statusExpired
      : subscription.status === 'past_due'
      ? s.statusPastDue
      : subscription.status === 'cancelled'
      ? s.statusCancelled
      : s.statusActive;
  const billingStatusColor = paidActive
    ? greenAccent
    : subscription.status === 'past_due'
    ? (T.isDark ? '#FBBF24' : '#B45309')
    : currentPlanId === 'free' && subscription.status === 'active' && !subscription.isExpired
    ? T.textSecondary
    : T.textRed;

  const renewalText =
    currentPlanId === 'free'
      ? s.noRenewal
      : subscription.currentPeriodEnd
      ? (subscription.isExpired
          ? s.periodEndedOn(formatDate(subscription.currentPeriodEnd, lang))
          : s.renewsOn(formatDate(subscription.currentPeriodEnd, lang)))
      : s.renewalUnknown;

  const providerText = subscription.provider ?? s.providerNotConnected;
  const freeExtensionUsed = currentPlanId === 'free' && extension.freeMonthlyUsed;
  const remainingText = s.remainingValue(
    Math.floor(extension.remainingSeconds / 60),
    extension.remainingSeconds % 60
  );

  const billingCardAccent = currentAccent;

  const manageSubText =
    currentPlanId === 'free'
      ? s.manageSubFree
      : subscription.provider
      ? s.manageSubProvider(subscription.provider)
      : s.manageSubNotConnected;

  // ── Actions: purchase/upgrade are never completed without a payment provider ──
  const handleSubscribe = () => {
    if (isCurrentSelected) return;
    if (selectedPlanId === 'free') {
      Alert.alert(s.alertPaymentTitle, s.alertPaymentDowngradeBody, [{ text: s.alertOk }]);
      return;
    }
    // Payment integration point: a real provider webhook must confirm payment
    // and update the subscription on the server before the plan changes.
    Alert.alert(s.alertPaymentTitle, s.alertPaymentPlanBody(PLAN_NAME[selectedPlanId]), [
      { text: s.alertOk },
    ]);
  };

  const handleBuyExtension = () => {
    if (freeExtensionUsed) {
      Alert.alert(s.alertFreeLimitTitle, s.alertFreeLimitBody, [{ text: s.alertOk }]);
      return;
    }
    // Payment integration point: no order is confirmed and no minutes are
    // added until a verified payment confirmation reaches the server.
    Alert.alert(s.alertPaymentTitle, s.alertPaymentExtensionBody, [{ text: s.alertOk }]);
  };

  const handleRestore = () => {
    Alert.alert(s.alertRestoreTitle, s.alertRestoreBody, [{ text: s.alertOk }]);
  };

  const handleManage = () => {
    if (currentPlanId === 'free') {
      Alert.alert(s.alertManageTitle, s.alertManageFreeBody, [{ text: s.alertOk }]);
    } else if (subscription.provider) {
      Alert.alert(s.alertManageTitle, s.alertManageProviderBody(subscription.provider), [
        { text: s.alertOk },
      ]);
    } else {
      Alert.alert(s.alertManageTitle, s.alertManageNoProviderBody, [{ text: s.alertOk }]);
    }
  };

  // Payment state banner colors (theme-aware).
  const noticeBg = T.isDark ? 'rgba(245,158,11,0.14)' : '#FFFBEB';
  const noticeBorder = T.isDark ? 'rgba(245,158,11,0.35)' : '#FDE68A';
  const noticeText = T.isDark ? '#FCD34D' : '#92400E';
  const noticeIcon = T.isDark ? '#FBBF24' : '#B45309';

  const comparisonRows: { label: string; values: [string, string, string] }[] = [
    { label: s.rowContacts, values: ['0', '10', '15'] },
    { label: s.rowConnectionCalls, values: [s.no, s.yes, s.yes] },
    {
      label: s.rowDailyMinutes,
      values: [s.none, s.minutesValue(PLAN_DAILY_MINUTES.pro), s.minutesValue(PLAN_DAILY_MINUTES.premium)],
    },
    {
      label: s.rowExtension(AI_CALL_EXTENSION_PRICE_INR),
      values: [s.extensionOnceMonthShort, s.extensionAnyTimeShort, s.extensionAnyTimeShort],
    },
  ];

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* ── Header ── */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{s.pageTitle}</Text>
        <View style={S.headerSide} />
      </View>

      {!loaded ? (
        <View style={S.loadingWrap}>
          <ActivityIndicator color={greenAccent} />
          <Text style={[S.loadingText, { color: T.textSecondary }]}>{s.loading}</Text>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={S.scrollContent}
          >
            {/* ── Current plan + billing state ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={[S.accentBar, { backgroundColor: billingCardAccent }]} />
              <View style={S.cardBody}>
                <View style={S.rowBetween}>
                  <Text style={[S.eyebrow, { color: T.textSecondary }]}>{s.currentPlanLabel}</Text>
                  <View
                    style={[
                      S.statusPill,
                      { backgroundColor: billingStatusColor + '1A', borderColor: billingStatusColor + '40' },
                    ]}
                  >
                    <View style={[S.statusDot, { backgroundColor: billingStatusColor }]} />
                    <Text style={[S.statusPillText, { color: billingStatusColor }]}>
                      {billingStatusText}
                    </Text>
                  </View>
                </View>

                <View style={S.planHeadRow}>
                  <Text style={[S.currentPlanName, { color: T.textPrimary }]}>
                    {PLAN_NAME[currentPlanId]}
                  </Text>
                  <View style={S.currentPriceWrap}>
                    <Text style={[S.currentPrice, { color: currentAccent }]}>
                      {PLAN_PRICE[currentPlanId]}
                    </Text>
                    {currentPlanId !== 'free' && (
                      <Text style={[S.currentPriceNote, { color: T.textSecondary }]}>{s.perMonth}</Text>
                    )}
                  </View>
                </View>

                <View style={[S.divider, { backgroundColor: T.divider }]} />

                <InfoRow label={s.renewalLabel} value={renewalText} valueColor={T.textPrimary} />
                <InfoRow
                  label={s.providerLabel}
                  value={providerText}
                  valueColor={subscription.provider ? T.textPrimary : T.textSecondary}
                />

                <Text style={[S.subLabel, { color: T.textSecondary }]}>{s.planIncludesLabel}</Text>
                <View style={S.statRow}>
                  <StatBox
                    label={s.contactLimitLabel}
                    value={String(PLAN_CONTACTS[currentPlanId])}
                    accent={currentAccent}
                  />
                  <StatBox
                    label={s.dailyLimitLabel}
                    value={
                      PLAN_DAILY_MINUTES[currentPlanId] === 0
                        ? s.none
                        : s.minutesValue(PLAN_DAILY_MINUTES[currentPlanId])
                    }
                    accent={currentAccent}
                  />
                </View>
              </View>
            </View>

            {/* ── Payment state notice (honest: no provider connected) ── */}
            <View style={[S.notice, { backgroundColor: noticeBg, borderColor: noticeBorder }]}>
              <Icon name={ICONS.warning} size={16} color={noticeIcon} />
              <View style={S.noticeBody}>
                <Text style={[S.noticeTitle, { color: noticeText }]}>{s.paymentNoticeTitle}</Text>
                <Text style={[S.noticeText, { color: noticeText }]}>{s.paymentNoticeBody}</Text>
              </View>
            </View>

            {/* ── Plans ── */}
            <Text style={[S.groupTitle, { color: T.textPrimary }]}>{s.plansTitle}</Text>

            {PLAN_ORDER.map(planId => {
              const accent = planAccent(planId, T);
              const selected = selectedPlanId === planId;
              const current = currentPlanId === planId;
              const badge =
                planId === 'pro' ? s.badgePopular : planId === 'premium' ? s.badgeBestValue : null;
              const tagline =
                planId === 'free'
                  ? s.planFreeTagline
                  : planId === 'pro'
                  ? s.planProTagline
                  : s.planPremiumTagline;
              const contacts = PLAN_CONTACTS[planId];
              const daily = PLAN_DAILY_MINUTES[planId];

              return (
                <TouchableOpacity
                  key={planId}
                  style={[
                    S.planCard,
                    {
                      backgroundColor: T.navBg,
                      borderColor: selected ? accent : T.divider,
                      borderWidth: selected ? 2 : 1,
                      elevation: selected ? 3 : 1,
                      shadowColor: selected ? accent : '#000',
                      shadowOpacity: selected ? 0.18 : 0.05,
                    },
                  ]}
                  onPress={() => setSelectedPlanId(planId)}
                  activeOpacity={0.88}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${PLAN_NAME[planId]} — ${PLAN_PRICE[planId]} ${s.perMonth}`}
                >
                  <View style={S.planTopRow}>
                    <View style={S.planTitleWrap}>
                      <View style={S.badgeRow}>
                        {badge && (
                          <View style={[S.badge, { backgroundColor: planFill(planId, T) }]}>

                            <Text style={S.badgeText}>{badge}</Text>
                          </View>
                        )}
                        {current && (
                          <View
                            style={[
                              S.currentTag,
                              { backgroundColor: greenAccent + '1A', borderColor: greenAccent + '40' },
                            ]}
                          >
                            <Text style={[S.currentTagText, { color: greenAccent }]}>
                              {s.badgeCurrent}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={[S.planName, { color: selected ? accent : T.textPrimary }]}>
                        {PLAN_NAME[planId]}
                      </Text>
                      <Text style={[S.planTagline, { color: T.textSecondary }]}>{tagline}</Text>
                    </View>
                    <View
                      style={[
                        S.radio,
                        {
                          borderColor: selected ? accent : T.divider,
                          backgroundColor: selected ? planFill(planId, T) : 'transparent',
                        },
                      ]}
                    >
                      {selected && <Icon name={ICONS.checkmark} size={12} color="#FFFFFF" />}
                    </View>
                  </View>

                  <View style={S.priceRow}>
                    <Text style={[S.price, { color: selected ? accent : T.textPrimary }]}>
                      {PLAN_PRICE[planId]}
                    </Text>
                    <Text style={[S.priceNote, { color: T.textSecondary }]}>
                      {planId === 'free' ? s.priceNoteFree : s.priceNotePaid}
                    </Text>
                  </View>

                  <View style={S.chipRow}>
                    <View style={[S.chip, { backgroundColor: T.surface, borderColor: T.divider }]}>
                      <Icon name={ICONS.contacts} size={13} color={accent} />
                      <Text style={[S.chipText, { color: T.textSecondary }]}>
                        {contacts === 0 ? s.contactsNoneValue : s.contactsValue(contacts)}
                      </Text>
                    </View>
                    <View style={[S.chip, { backgroundColor: T.surface, borderColor: T.divider }]}>
                      <Icon name={ICONS.time} size={13} color={accent} />
                      <Text style={[S.chipText, { color: T.textSecondary }]}>
                        {daily === 0 ? s.dailyNoneValue : s.dailyValue(daily)}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* ── Plan comparison table ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardBody}>
                <Text style={[S.sectionTitle, { color: T.textPrimary }]}>{s.compareTitle}</Text>
                <Text style={[S.sectionSub, { color: T.textSecondary }]}>{s.compareSubtitle}</Text>

                <View style={[S.tableHeader, { borderBottomColor: T.divider }]}>
                  <Text style={[S.tFeature, { color: T.textSecondary }]}>{s.colFeature}</Text>
                  {PLAN_ORDER.map(p => (
                    <Text
                      key={p}
                      style={[S.tCell, { color: planAccent(p, T) }]}
                    >
                      {PLAN_NAME[p]}
                    </Text>
                  ))}
                </View>

                {comparisonRows.map((row, idx) => (
                  <View
                    key={row.label}
                    style={[
                      S.tableRow,
                      idx < comparisonRows.length - 1 && {
                        borderBottomColor: T.divider,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <Text style={[S.tFeature, { color: T.textSecondary }]}>{row.label}</Text>
                    <Text style={[S.tCellValue, { color: T.textPrimary }]}>{row.values[0]}</Text>
                    <Text style={[S.tCellValue, { color: T.textPrimary }]}>{row.values[1]}</Text>
                    <Text style={[S.tCellValue, { color: T.textPrimary }]}>{row.values[2]}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ── Contact Connection access ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardBody}>
                <View style={S.cardTitleRow}>
                  <View style={[S.iconBox, { backgroundColor: T.blue + '18' }]}>
                    <Icon name={ICONS.contacts} size={18} color={T.blue} />
                  </View>
                  <Text style={[S.sectionTitle, S.sectionTitleFlex, { color: T.textPrimary }]}>
                    {s.contactConnectionTitle}
                  </Text>
                </View>
                <Text style={[S.bodyText, { color: T.textSecondary }]}>
                  {s.contactConnectionIntro}
                </Text>
                <Bullet text={s.connectionPointVoiceAccess} color={T.blue} />
                <Bullet text={s.connectionPointBothPlans} color={T.blue} />
                <Bullet text={s.connectionPointCounting} color={T.blue} />

                <View style={[S.limitList, { borderColor: T.divider, backgroundColor: T.surface }]}>
                  <PlanLimitRow plan="free" text={s.contactConnectionFree} last={false} />
                  <PlanLimitRow plan="pro" text={s.contactConnectionPro} last={false} />
                  <PlanLimitRow plan="premium" text={s.contactConnectionPremium} last />
                </View>
              </View>
            </View>

            {/* ── AI-call allowances ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardBody}>
                <View style={S.cardTitleRow}>
                  <View style={[S.iconBox, { backgroundColor: greenAccent + '18' }]}>
                    <Icon name={ICONS.time} size={18} color={greenAccent} />
                  </View>
                  <Text style={[S.sectionTitle, S.sectionTitleFlex, { color: T.textPrimary }]}>
                    {s.aiAllowanceTitle}
                  </Text>
                </View>
                <Text style={[S.bodyText, { color: T.textSecondary }]}>{s.aiAllowanceIntro}</Text>

                <View style={[S.limitList, { borderColor: T.divider, backgroundColor: T.surface }]}>
                  <PlanLimitRow plan="free" text={s.aiAllowanceFree} last={false} />
                  <PlanLimitRow plan="pro" text={s.aiAllowancePro} last={false} />
                  <PlanLimitRow plan="premium" text={s.aiAllowancePremium} last />
                </View>

                <Bullet text={s.aiAllowanceReset} color={greenAccent} icon={ICONS.info} />
                <Bullet text={s.aiAllowanceOrder} color={greenAccent} icon={ICONS.info} />
              </View>
            </View>

            {/* ── AI-call extension ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardBody}>
                <View style={S.cardTitleRow}>
                  <View style={[S.iconBox, { backgroundColor: '#7C3AED18' }]}>
                    <Icon name={ICONS.star} size={18} color={planAccent('premium', T)} />
                  </View>
                  <View style={S.planTitleWrap}>
                    <Text style={[S.sectionTitle, { color: T.textPrimary }]}>{s.extensionTitle}</Text>
                    <Text style={[S.extensionHeadline, { color: planAccent('premium', T) }]}>
                      {s.extensionHeadline(AI_CALL_EXTENSION_PRICE_INR, EXTENSION_MINUTES)}
                    </Text>
                  </View>
                </View>

                <Text style={[S.bodyText, { color: T.textSecondary }]}>{s.extensionBody}</Text>

                <Bullet text={s.extensionRuleAll} color={greenAccent} />
                <Bullet text={s.extensionRulePaid} color={greenAccent} />
                <Bullet text={s.extensionRuleFree} color={greenAccent} />
                <Bullet text={s.extensionRuleNoExpiry} color={greenAccent} />
                <Bullet text={s.extensionRuleAiOnly} color={greenAccent} />

                <View
                  style={[S.remainingBox, { backgroundColor: T.surface, borderColor: T.divider }]}
                >
                  <Text style={[S.remainingLabel, { color: T.textSecondary }]}>
                    {s.extensionRemaining}
                  </Text>
                  <Text style={[S.remainingValue, { color: T.textPrimary }]}>
                    {remainingText}
                  </Text>
                </View>

                {extension.pendingOrderId && (
                  <Text style={[S.extensionNote, { color: T.textSecondary }]}>
                    {s.extensionPendingNote}
                  </Text>
                )}

                <Text style={[S.extensionNote, { color: T.textSecondary }]}>
                  {currentPlanId === 'free'
                    ? (freeExtensionUsed ? s.extensionFreeUsed : s.extensionFreeEligible)
                    : s.extensionPaidEligible}
                </Text>
                {currentPlanId === 'free' && (
                  <Text style={[S.extensionNote, { color: T.textSecondary }]}>
                    {s.extensionPlanNote}
                  </Text>
                )}

                <TouchableOpacity
                  style={[
                    S.extensionBtn,
                    {
                      backgroundColor: freeExtensionUsed ? T.surface : GREEN_FILL,
                      borderWidth: freeExtensionUsed ? 1 : 0,
                      borderColor: T.divider,
                    },
                  ]}
                  onPress={handleBuyExtension}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={
                    freeExtensionUsed
                      ? s.extensionUsedBtn
                      : s.extensionBuyLabel(AI_CALL_EXTENSION_PRICE_INR, EXTENSION_MINUTES)
                  }
                >
                  <Text
                    style={[
                      S.extensionBtnText,
                      { color: freeExtensionUsed ? T.textSecondary : '#FFFFFF' },
                    ]}
                  >
                    {freeExtensionUsed
                      ? s.extensionUsedBtn
                      : s.extensionBuyBtn(AI_CALL_EXTENSION_PRICE_INR, EXTENSION_MINUTES)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Manage / restore ── */}
            <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardBody}>
                <Text style={[S.sectionTitle, { color: T.textPrimary }]}>{s.manageTitle}</Text>

                <TouchableOpacity
                  style={[S.actionRow, { borderColor: T.divider, backgroundColor: T.surface }]}
                  onPress={handleManage}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={s.manageSubBtn}
                >
                  <View style={[S.iconBoxSmall, { backgroundColor: greenAccent + '18' }]}>
                    <Icon name={ICONS.subscription} size={16} color={greenAccent} />
                  </View>
                  <View style={S.actionTextWrap}>
                    <Text style={[S.actionLabel, { color: T.textPrimary }]}>{s.manageSubBtn}</Text>
                    <Text style={[S.actionSub, { color: T.textSecondary }]}>{manageSubText}</Text>
                  </View>
                  <Icon name={ICONS.forward} size={16} color={T.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[S.actionRow, { borderColor: T.divider, backgroundColor: T.surface }]}
                  onPress={handleRestore}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={s.restoreBtn}
                >
                  <View style={[S.iconBoxSmall, { backgroundColor: T.blue + '18' }]}>
                    <Icon name={ICONS.refresh} size={16} color={T.blue} />
                  </View>
                  <View style={S.actionTextWrap}>
                    <Text style={[S.actionLabel, { color: T.textPrimary }]}>{s.restoreBtn}</Text>
                    <Text style={[S.actionSub, { color: T.textSecondary }]}>{s.restoreSub}</Text>
                  </View>
                  <Icon name={ICONS.forward} size={16} color={T.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Legal ── */}
            <Text style={[S.legalText, { color: T.textSecondary }]}>
              {s.legalBySubscribing}{' '}
              <Text style={{ color: planAccent('pro', T) }} onPress={() => navigation.navigate('Terms')}>
                {s.legalTerms}
              </Text>
              {' '}{s.legalAnd}{' '}
              <Text style={{ color: planAccent('pro', T) }} onPress={() => navigation.navigate('Privacy')}>
                {s.legalPrivacy}
              </Text>
              . {s.legalManageNote}
            </Text>

            <View style={S.scrollBottomPad} />
          </ScrollView>

          {/* ── Sticky bottom action ── */}
          <SafeAreaView
            edges={['bottom']}
            style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
          >
            {!isCurrentSelected && (
              <Text style={[S.selectedSummary, { color: T.textSecondary }]}>
                {s.selectedSummary(PLAN_NAME[selectedPlanId], PLAN_PRICE[selectedPlanId])}
              </Text>
            )}
            <TouchableOpacity
              style={[
                S.cta,
                {
                  backgroundColor: isCurrentSelected ? T.surface : selectedAccent,
                  elevation: isCurrentSelected ? 0 : 4,
                  shadowColor: selectedAccent,
                  shadowOpacity: isCurrentSelected ? 0 : 0.3,
                  shadowOffset: { width: 0, height: 3 },
                  shadowRadius: 8,
                },
              ]}
              onPress={handleSubscribe}
              disabled={isCurrentSelected}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={
                isCurrentSelected
                  ? `${PLAN_NAME[selectedPlanId]} — ${s.ctaCurrent}`
                  : selectedPlanId === 'free'
                  ? s.ctaDowngradeFree
                  : isUpgrade
                  ? s.ctaUpgrade(PLAN_NAME[selectedPlanId], PLAN_PRICE[selectedPlanId])
                  : s.ctaSwitch(PLAN_NAME[selectedPlanId])
              }
            >
              {isCurrentSelected ? (
                <Text style={[S.ctaText, { color: T.textSecondary }]}>{s.ctaCurrent}</Text>
              ) : (
                <>
                  <Icon
                    name={isUpgrade ? ICONS.subscription : ICONS.close}
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={[S.ctaText, { color: '#FFFFFF' }]}>
                    {selectedPlanId === 'free'
                      ? s.ctaDowngradeFree
                      : isUpgrade
                      ? s.ctaUpgrade(PLAN_NAME[selectedPlanId], PLAN_PRICE[selectedPlanId])
                      : s.ctaSwitch(PLAN_NAME[selectedPlanId])}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </SafeAreaView>
        </>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide: { width: TOUCH.sm, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  loadingText: { fontSize: FONT.sm },

  scrollContent: { padding: SPACING.xl, gap: SPACING.lg, paddingBottom: SPACING.xxl },

  // Cards
  card: {
    borderRadius: RADIUS.xl, borderWidth: 1, overflow: 'hidden',
    elevation: 1, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  accentBar: { height: rs(4), width: '100%' },
  cardBody: { padding: SPACING.lg, gap: SPACING.sm },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },

  eyebrow: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.8 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: rs(5),
    paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
    borderRadius: RADIUS.pill, borderWidth: 1,
  },
  statusDot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
  statusPillText: { fontSize: FONT.xs, fontWeight: '600' },

  planHeadRow: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: SPACING.sm,
  },
  currentPlanName: { fontSize: FONT.display, fontWeight: '800', letterSpacing: -0.5 },
  currentPriceWrap: { flexDirection: 'row', alignItems: 'baseline', gap: rs(4) },
  currentPrice: { fontSize: FONT.xl, fontWeight: '800' },
  currentPriceNote: { fontSize: FONT.xs },

  divider: { height: StyleSheet.hairlineWidth, width: '100%', marginVertical: rs(2) },

  infoRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: SPACING.md, paddingVertical: rs(2),
  },
  infoLabel: { fontSize: FONT.sm },
  infoValue: { fontSize: FONT.sm, fontWeight: '600', flex: 1, textAlign: 'right' },

  subLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.7, marginTop: SPACING.xs },
  statRow: { flexDirection: 'row', gap: SPACING.sm },
  statBox: {
    flex: 1, borderRadius: RADIUS.md, borderWidth: 1,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    alignItems: 'center', gap: rs(2),
  },
  statValue: { fontSize: FONT.xl, fontWeight: '800' },
  statLabel: { fontSize: FONT.xs, textAlign: 'center', lineHeight: rs(15) },

  // Notice
  notice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1,
  },
  noticeBody: { flex: 1, gap: rs(2) },
  noticeTitle: { fontSize: FONT.sm, fontWeight: '700' },
  noticeText: { fontSize: FONT.xs, lineHeight: rs(18) },

  // Group title
  groupTitle: { fontSize: FONT.xl, fontWeight: '700', letterSpacing: -0.2 },

  // Plan cards
  planCard: {
    borderRadius: RADIUS.xl, padding: SPACING.lg, gap: SPACING.sm,
    shadowOffset: { width: 0, height: 3 }, shadowRadius: 8,
  },
  planTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  planTitleWrap: { flex: 1, gap: rs(3) },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexWrap: 'wrap' },
  badge: { paddingHorizontal: SPACING.sm, paddingVertical: rs(2), borderRadius: RADIUS.sm },
  badgeText: { color: '#FFFFFF', fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  currentTag: {
    paddingHorizontal: SPACING.sm, paddingVertical: rs(2),
    borderRadius: RADIUS.sm, borderWidth: 1,
  },
  currentTagText: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  radio: {
    width: rs(22), height: rs(22), borderRadius: rs(11),
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  planName: { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.2 },
  planTagline: { fontSize: FONT.xs },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(6) },
  price: { fontSize: FONT.xxxl, fontWeight: '800', letterSpacing: -0.5 },
  priceNote: { fontSize: FONT.sm, marginBottom: rs(3) },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: rs(5),
    paddingHorizontal: SPACING.sm, paddingVertical: rs(5),
    borderRadius: RADIUS.pill, borderWidth: 1,
  },
  chipText: { fontSize: FONT.xs, fontWeight: '500' },

  // Comparison table
  sectionTitle: { fontSize: FONT.lg, fontWeight: '700', letterSpacing: -0.2 },
  sectionTitleFlex: { flex: 1 },
  sectionSub: { fontSize: FONT.xs, lineHeight: rs(17) },
  tableHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.xs, borderBottomWidth: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm },
  tFeature: { flex: 1.7, fontSize: FONT.xs, paddingRight: SPACING.xs },
  tCell: { flex: 0.8, fontSize: FONT.xs, fontWeight: '700', textAlign: 'center' },
  tCellValue: { flex: 0.8, fontSize: FONT.xs, fontWeight: '500', textAlign: 'center' },

  // Explainer cards
  iconBox: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center',
  },
  iconBoxSmall: {
    width: rw(32), height: rw(32), borderRadius: rw(16),
    alignItems: 'center', justifyContent: 'center',
  },
  bodyText: { fontSize: FONT.sm, lineHeight: rs(20) },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  bulletDot: {
    width: rs(20), height: rs(20), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: rs(1),
  },
  bulletText: { flex: 1, fontSize: FONT.sm, lineHeight: rs(20) },

  limitList: { borderRadius: RADIUS.md, borderWidth: 1, overflow: 'hidden', marginTop: rs(2) },
  limitRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
  },
  planPill: {
    minWidth: rw(58), alignItems: 'center',
    paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
    borderRadius: RADIUS.sm, borderWidth: 1,
  },
  planPillText: { fontSize: FONT.xs, fontWeight: '700' },
  limitText: { flex: 1, fontSize: FONT.sm, lineHeight: rs(19) },

  // Extension
  extensionHeadline: { fontSize: FONT.sm, fontWeight: '700' },
  remainingBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1,
  },
  remainingLabel: { fontSize: FONT.sm },
  remainingValue: { fontSize: FONT.md, fontWeight: '700' },
  extensionNote: { fontSize: FONT.xs, lineHeight: rs(18) },
  extensionBtn: {
    alignItems: 'center', justifyContent: 'center',
    minHeight: TOUCH.md, borderRadius: RADIUS.pill, paddingHorizontal: SPACING.lg,
    marginTop: rs(2),
  },
  extensionBtnText: { fontSize: FONT.md, fontWeight: '700' },

  // Manage rows
  actionRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1,
  },
  actionTextWrap: { flex: 1, gap: rs(2) },
  actionLabel: { fontSize: FONT.md, fontWeight: '600' },
  actionSub: { fontSize: FONT.xs, lineHeight: rs(16) },

  legalText: { fontSize: rs(10), textAlign: 'center', lineHeight: rs(16) },
  scrollBottomPad: { height: SPACING.xs },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  selectedSummary: { fontSize: FONT.xs, textAlign: 'center', fontWeight: '600' },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, minHeight: TOUCH.lg,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  ctaText: { fontSize: FONT.md, fontWeight: '700' },
});
