import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

// ─── Plan definitions ─────────────────────────────────────────────────────────
type PlanId = 'free' | 'pro' | 'premium';

interface Plan {
  id:          PlanId;
  name:        string;
  price:       string;
  priceNote:   string;
  period:      string;
  tagline:     string;
  accent:      string;
  badge:       string | null;
  features:    { text: string; included: boolean }[];
}

const PLANS: Plan[] = [
  {
    id:        'premium',
    name:      'Premium',
    price:     '₹349',
    priceNote: 'per month',
    period:    'Billed monthly',
    tagline:   'Everything, unlimited',
    accent:    '#7C3AED',
    badge:     'BEST VALUE',
    features: [
      { text: '30 minutes of calls per day',   included: true },
      { text: 'Unlimited call count',           included: true },
      { text: 'All 8 supported languages',      included: true },
      { text: 'Voice cloning for contacts',     included: true },
      { text: 'Priority AI response speed',     included: true },
      { text: 'All AI voice options',           included: true },
      { text: 'Full call history',              included: true },
    ],
  },
  {
    id:        'pro',
    name:      'Pro',
    price:     '₹149',
    priceNote: 'per month',
    period:    'Billed monthly',
    tagline:   'Great for regular use',
    accent:    '#1A73E8',
    badge:     'POPULAR',
    features: [
      { text: '15 minutes of calls per day',   included: true },
      { text: 'Unlimited call count',           included: true },
      { text: '6 supported languages',          included: true },
      { text: 'Voice cloning for contacts',     included: false },
      { text: 'Standard AI response speed',     included: true },
      { text: 'All AI voice options',           included: true },
      { text: 'Full call history',              included: true },
    ],
  },
  {
    id:        'free',
    name:      'Free',
    price:     '₹0',
    priceNote: 'forever',
    period:    'One-time trial',
    tagline:   'Try Chai before you commit',
    accent:    '#6B7280',
    badge:     null,
    features: [
      { text: '5 calls total (one-time trial)', included: true },
      { text: 'Up to 3 minutes per call',       included: true },
      { text: 'English only',                   included: true },
      { text: 'Voice cloning',                  included: false },
      { text: 'Priority AI response speed',     included: false },
      { text: 'All AI voice options',           included: false },
      { text: 'Full call history',              included: false },
    ],
  },
];

// Feature row
function FeatureRow({
  text,
  included,
  accent,
}: {
  text:     string;
  included: boolean;
  accent:   string;
}) {
  const T = useTheme();
  return (
    <View style={FR.row}>
      <View style={[
        FR.dot,
        { backgroundColor: included ? accent + '20' : T.surface },
      ]}>
        <Icon
          name={included ? ICONS.checkmark : ICONS.close}
          size={11}
          color={included ? accent : T.textMuted}
        />
      </View>
      <Text style={[
        FR.text,
        { color: included ? T.textSecondary : T.textMuted },
        !included && FR.strikethrough,
      ]}>
        {text}
      </Text>
    </View>
  );
}

const FR = StyleSheet.create({
  row:         { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  dot:         { width: rs(20), height: rs(20), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  text:        { flex: 1, fontSize: FONT.sm, lineHeight: rs(20) },
  strikethrough: { textDecorationLine: 'line-through', opacity: 0.5 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function SubscriptionScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  // In production: load actual plan from Supabase subscriptions table
  const [currentPlanId] = useState<PlanId>('free');
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>('premium');

  const currentPlan  = PLANS.find(p => p.id === currentPlanId)!;
  const selectedPlan = PLANS.find(p => p.id === selectedPlanId)!;
  const isUpgrade    = selectedPlanId !== 'free' && selectedPlanId !== currentPlanId;
  const isCurrentSelected = selectedPlanId === currentPlanId;

  const handleSubscribe = () => {
    if (isCurrentSelected) return;
    if (selectedPlanId === 'free') {
      Alert.alert(
        'Downgrade to Free',
        'Your paid subscription will end at the close of the current billing period.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Confirm', style: 'destructive' }]
      );
      return;
    }
    // ── PAYMENT INTEGRATION POINT ──────────────────────────────────────────────
    // Connect your payment provider here (Google Play Billing / RevenueCat / etc.)
    // The UI state is ready — replace this Alert with the real payment flow.
    // ──────────────────────────────────────────────────────────────────────────
    Alert.alert(
      'Payment Not Yet Connected',
      `Payment integration for the ${selectedPlan.name} plan (${selectedPlan.price}/month) ` +
      'needs to be connected to a payment provider such as Google Play Billing or RevenueCat ' +
      'before this button processes a real transaction.',
      [{ text: 'OK' }]
    );
  };

  const handleRestore = () => {
    // ── RESTORE INTEGRATION POINT ──────────────────────────────────────────────
    // Call your payment provider's restore purchases API here.
    // ──────────────────────────────────────────────────────────────────────────
    Alert.alert(
      'Restore Purchases',
      'Restore purchase functionality requires a connected payment provider.',
      [{ text: 'OK' }]
    );
  };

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
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Subscription</Text>
        <View style={S.headerSide} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {/* ── Hero ── */}
        <View style={S.hero}>
          <View style={[S.heroIconBox, { backgroundColor: T.answerGreen + '18' }]}>
            <Icon name={ICONS.subscription} size={28} color={T.answerGreen} />
          </View>
          <Text style={[S.heroTitle, { color: T.textPrimary }]}>
            Choose your plan
          </Text>
          <Text style={[S.heroSub, { color: T.textSecondary }]}>
            Unlock natural AI conversations
          </Text>
        </View>

        {/* ── Current plan badge ── */}
        <View style={[S.currentBadge, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <View style={[S.currentDot, { backgroundColor: T.answerGreen }]} />
          <Text style={[S.currentBadgeText, { color: T.textSecondary }]}>
            Current plan:{' '}
            <Text style={{ color: T.textPrimary, fontWeight: '700' }}>
              {currentPlan.name}
            </Text>
          </Text>
        </View>

        {/* ── Payment integration notice ── */}
        <View style={[S.integrationNotice, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
          <Icon name={ICONS.info} size={14} color='#1D4ED8' />
          <Text style={[S.integrationNoticeText, { color: '#1E40AF' }]}>
            Payment provider not yet connected. Subscription buttons will show a placeholder until
            Google Play Billing or another payment SDK is integrated.
          </Text>
        </View>

        {/* ── Plan cards ── */}
        {PLANS.map(plan => {
          const isSelected = selectedPlanId === plan.id;
          const isCurrent  = currentPlanId  === plan.id;

          return (
            <TouchableOpacity
              key={plan.id}
              style={[
                S.card,
                { backgroundColor: T.navBg, borderColor: T.divider },
                isSelected && {
                  borderColor: plan.accent,
                  borderWidth: 2,
                  elevation: 4,
                  shadowColor: plan.accent,
                  shadowOpacity: 0.18,
                  shadowOffset: { width: 0, height: 4 },
                  shadowRadius: 10,
                },
              ]}
              onPress={() => setSelectedPlanId(plan.id)}
              activeOpacity={0.88}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${plan.name} plan — ${plan.price} ${plan.priceNote}`}
            >
              {/* Card header */}
              <View style={[S.cardHeader, { borderBottomColor: T.divider }]}>
                {/* Badge row */}
                <View style={S.badgeRow}>
                  {plan.badge && (
                    <View style={[S.planBadge, { backgroundColor: plan.accent }]}>
                      <Text style={S.planBadgeText}>{plan.badge}</Text>
                    </View>
                  )}
                  {isCurrent && (
                    <View style={[S.currentPlanBadge, { backgroundColor: T.answerGreen + '18', borderColor: T.answerGreen + '40' }]}>
                      <Text style={[S.currentPlanBadgeText, { color: T.answerGreen }]}>CURRENT</Text>
                    </View>
                  )}
                  {/* Spacer */}
                  <View style={{ flex: 1 }} />
                  {/* Selection indicator */}
                  <View style={[
                    S.radioOuter,
                    {
                      borderColor: isSelected ? plan.accent : T.divider,
                      backgroundColor: isSelected ? plan.accent : 'transparent',
                    },
                  ]}>
                    {isSelected && (
                      <Icon name={ICONS.checkmark} size={12} color='#FFF' />
                    )}
                  </View>
                </View>

                {/* Plan name + price */}
                <View style={S.priceBlock}>
                  <Text style={[S.planName, { color: isSelected ? plan.accent : T.textPrimary }]}>
                    {plan.name}
                  </Text>
                  <Text style={[S.planTagline, { color: T.textMuted }]}>
                    {plan.tagline}
                  </Text>
                  <View style={S.priceRow}>
                    <Text style={[S.price, { color: isSelected ? plan.accent : T.textPrimary }]}>
                      {plan.price}
                    </Text>
                    <Text style={[S.priceNote, { color: T.textMuted }]}>
                      {'  '}{plan.priceNote}
                    </Text>
                  </View>
                  <Text style={[S.period, { color: T.textMuted }]}>{plan.period}</Text>
                </View>
              </View>

              {/* Feature list */}
              <View style={S.featureList}>
                {plan.features.map((feat, fi) => (
                  <FeatureRow
                    key={fi}
                    text={feat.text}
                    included={feat.included}
                    accent={plan.accent}
                  />
                ))}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── Plan comparison hint ── */}
        <Text style={[S.comparisonHint, { color: T.textMuted }]}>
          Tap a plan to select it, then press the button below to subscribe.
          Subscriptions renew automatically. Cancel anytime.
        </Text>

        <View style={S.scrollBottomPad} />
      </ScrollView>

      {/* ── Sticky bottom action ── */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        {/* Subscribe / current plan CTA */}
        <TouchableOpacity
          style={[
            S.cta,
            {
              backgroundColor: isCurrentSelected
                ? T.surface
                : selectedPlan.accent,
              elevation: isCurrentSelected ? 0 : 4,
              shadowColor: selectedPlan.accent,
              shadowOpacity: isCurrentSelected ? 0 : 0.3,
              shadowOffset: { width: 0, height: 3 },
              shadowRadius: 8,
            },
          ]}
          onPress={handleSubscribe}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={
            isCurrentSelected
              ? `${selectedPlan.name} is your current plan`
              : `Subscribe to ${selectedPlan.name}`
          }
        >
          {isCurrentSelected ? (
            <Text style={[S.ctaText, { color: T.textMuted }]}>
              This is your current plan
            </Text>
          ) : (
            <>
              <Icon name={isUpgrade ? ICONS.subscription : ICONS.close} size={18} color='#FFF' />
              <Text style={[S.ctaText, { color: '#FFF' }]}>
                {isUpgrade
                  ? `Upgrade to ${selectedPlan.name} — ${selectedPlan.price}/mo`
                  : `Downgrade to ${selectedPlan.name}`}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Restore purchases */}
        <TouchableOpacity
          style={S.restoreBtn}
          onPress={handleRestore}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Restore purchases"
        >
          <Text style={[S.restoreText, { color: T.blue }]}>
            Restore purchases
          </Text>
        </TouchableOpacity>

        {/* Legal micro-copy */}
        <Text style={[S.legalText, { color: T.textMuted }]}>
          By subscribing you agree to our{' '}
          <Text
            style={{ color: T.blue }}
            onPress={() => navigation.navigate('Terms')}
          >
            Terms
          </Text>
          {' '}and{' '}
          <Text
            style={{ color: T.blue }}
            onPress={() => navigation.navigate('Privacy')}
          >
            Privacy Policy
          </Text>
          . Manage or cancel in Google Play.
        </Text>
      </SafeAreaView>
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

  scrollContent: { padding: SPACING.xl, gap: SPACING.md },

  // Hero
  hero: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.md },
  heroIconBox: {
    width: rw(56), height: rw(56), borderRadius: rw(28),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs,
  },
  heroTitle: { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.3, textAlign: 'center' },
  heroSub:   { fontSize: FONT.sm, textAlign: 'center' },

  // Current badge
  currentBadge: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill, borderWidth: 1, alignSelf: 'center',
  },
  currentDot:      { width: rs(8), height: rs(8), borderRadius: rs(4) },
  currentBadgeText: { fontSize: FONT.sm },

  // Integration notice
  integrationNotice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1,
  },
  integrationNoticeText: { flex: 1, fontSize: FONT.xs, lineHeight: rs(18) },

  // Plan card
  card: {
    borderRadius: RADIUS.xl, borderWidth: 1, overflow: 'hidden',
    elevation: 1, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  cardHeader: {
    padding: SPACING.lg, borderBottomWidth: 1, gap: SPACING.sm,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  planBadge: {
    paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
    borderRadius: RADIUS.sm,
  },
  planBadgeText: { color: '#FFF', fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  currentPlanBadge: {
    paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
    borderRadius: RADIUS.sm, borderWidth: 1,
  },
  currentPlanBadgeText: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.5 },
  radioOuter: {
    width: rs(22), height: rs(22), borderRadius: rs(11),
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  priceBlock: { gap: rs(2) },
  planName:   { fontSize: FONT.xl, fontWeight: '700', letterSpacing: -0.2 },
  planTagline: { fontSize: FONT.xs, marginBottom: rs(4) },
  priceRow:   { flexDirection: 'row', alignItems: 'baseline' },
  price:      { fontSize: FONT.xxxl, fontWeight: '800', letterSpacing: -0.5 },
  priceNote:  { fontSize: FONT.sm },
  period:     { fontSize: FONT.xs },

  // Feature list
  featureList: { padding: SPACING.lg, gap: SPACING.sm },

  // Hints
  comparisonHint: { fontSize: FONT.xs, textAlign: 'center', lineHeight: rs(18) },
  scrollBottomPad: { height: SPACING.md },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, minHeight: TOUCH.lg,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl,
  },
  ctaText:     { fontSize: FONT.md, fontWeight: '700' },
  restoreBtn:  { alignItems: 'center', paddingVertical: SPACING.xs },
  restoreText: { fontSize: FONT.sm, fontWeight: '500' },
  legalText:   { fontSize: rs(10), textAlign: 'center', lineHeight: rs(16) },
});