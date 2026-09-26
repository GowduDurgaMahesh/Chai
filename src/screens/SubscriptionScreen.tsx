import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

// ─── Plan definitions ─────────────────────────────────────────────────────────
const PLANS = [
  {
    id: 'premium',
    name: 'Premium',
    badge: 'BEST VALUE',
    price: '₹349',
    period: '/month',
    accentColor: '#7C3AED',
    features: [
      '30 minutes per day',
      'Unlimited calls',
      'All 8 languages',
      'Voice cloning',
      'Priority support',
      'All AI voices',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    badge: 'POPULAR',
    price: '₹149',
    period: '/month',
    accentColor: '#3B82F6',
    features: [
      '15 minutes per day',
      'Unlimited calls',
      'All 6 languages',
      'All AI voices',
      'Call history',
    ],
  },
  {
    id: 'free',
    name: 'Free',
    badge: null,
    price: 'Free',
    period: 'forever',
    accentColor: '#9CA3AF',
    features: [
      '5 calls lifetime',
      '3 minutes per call',
      'English only',
      'Standard AI voice',
    ],
  },
];

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function SubscriptionScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [activePlan, setActivePlan] = useState('free');

  const currentPlan = PLANS.find(p => p.id === activePlan);
  const isPaidPlan = activePlan !== 'free';

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Subscription</Text>
        <View style={S.headerSide} />
      </View>

      {/* Hero */}
      <View style={[S.hero, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <View style={[S.heroIconBox, { backgroundColor: T.answerGreen + '18' }]}>
          <Icon name={ICONS.subscription} size={28} color={T.answerGreen} />
        </View>
        <Text style={[S.heroTitle, { color: T.textPrimary }]}>Choose your plan</Text>
        <Text style={[S.heroSub, { color: T.textSecondary }]}>
          Unlock unlimited AI conversations
        </Text>
      </View>

      {/* Plan cards */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {PLANS.map(plan => {
          const isActive = activePlan === plan.id;
          return (
            <TouchableOpacity
              key={plan.id}
              style={[
                S.planCard,
                {
                  backgroundColor: T.navBg,
                  borderColor: isActive ? plan.accentColor : T.divider,
                  borderWidth: isActive ? 2 : 1,
                },
              ]}
              onPress={() => setActivePlan(plan.id)}
              activeOpacity={0.85}
              accessibilityRole="radio"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${plan.name} plan, ${plan.price}${plan.period}`}
            >
              {/* Plan header */}
              <View style={S.planHeader}>
                <View style={S.planNameRow}>
                  <Text style={[S.planName, { color: isActive ? plan.accentColor : T.textPrimary }]}>
                    {plan.name}
                  </Text>
                  {plan.badge && (
                    <View style={[S.badge, { backgroundColor: plan.accentColor }]}>
                      <Text style={S.badgeText}>{plan.badge}</Text>
                    </View>
                  )}
                </View>
                <View style={S.priceRow}>
                  <Text style={[S.price, { color: isActive ? plan.accentColor : T.textPrimary }]}>
                    {plan.price}
                  </Text>
                  <Text style={[S.period, { color: T.textMuted }]}>{plan.period}</Text>
                </View>
              </View>

              {/* Feature list */}
              <View style={[S.featureList, { borderTopColor: T.divider }]}>
                {plan.features.map((feat, i) => (
                  <View key={i} style={S.featureRow}>
                    <View style={[
                      S.featureDot,
                      { backgroundColor: isActive ? plan.accentColor : T.textMuted },
                    ]} />
                    <Text style={[S.featureText, { color: T.textSecondary }]}>{feat}</Text>
                  </View>
                ))}
              </View>

              {/* Selected indicator */}
              {isActive && (
                <View style={[S.selectedBadge, { backgroundColor: plan.accentColor }]}>
                  <Icon name={ICONS.checkmark} size={14} color="#FFF" />
                  <Text style={S.selectedBadgeText}>Selected</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Disclaimer */}
        <Text style={[S.disclaimer, { color: T.textMuted }]}>
          Subscriptions renew automatically. Cancel anytime in Settings.
        </Text>
      </ScrollView>

      {/* Bottom action */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.bottomBar, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <TouchableOpacity
          style={[
            S.subscribeBtn,
            { backgroundColor: isPaidPlan ? (currentPlan?.accentColor ?? T.answerGreen) : T.surface },
          ]}
          onPress={() => {
            // Payment integration point
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={isPaidPlan ? `Subscribe to ${currentPlan?.name}` : 'Current plan: Free'}
        >
          <Text style={[
            S.subscribeBtnText,
            { color: isPaidPlan ? '#FFF' : T.textMuted },
          ]}>
            {activePlan === 'free'
              ? 'Continue with Free'
              : `Subscribe to ${currentPlan?.name} — ${currentPlan?.price}/mo`}
          </Text>
        </TouchableOpacity>

        <Text style={[S.currentLabel, { color: T.textMuted }]}>
          Currently on Free plan
        </Text>
      </SafeAreaView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerSide: { width: TOUCH.sm, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  hero: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.xl,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  heroIconBox: {
    width: rw(56), height: rw(56), borderRadius: rw(28),
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  heroTitle: { fontSize: FONT.xxl, fontWeight: '600', letterSpacing: -0.2 },
  heroSub: { fontSize: FONT.sm },

  scrollContent: {
    padding: SPACING.xl,
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },

  planCard: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },

  planHeader: {
    padding: SPACING.xl,
    gap: SPACING.sm,
  },
  planNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  planName: { fontSize: FONT.xl, fontWeight: '700', letterSpacing: -0.2 },

  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: rs(3),
    borderRadius: RADIUS.sm,
  },
  badgeText: { color: '#FFF', fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.4 },

  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: rs(2) },
  price: { fontSize: FONT.xxxl, fontWeight: '700', letterSpacing: -0.5 },
  period: { fontSize: FONT.sm },

  featureList: {
    borderTopWidth: 1,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  featureDot: { width: rs(6), height: rs(6), borderRadius: rs(3), flexShrink: 0 },
  featureText: { fontSize: FONT.sm, flex: 1 },

  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    margin: SPACING.lg,
    marginTop: 0,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(5),
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  selectedBadgeText: { color: '#FFF', fontSize: FONT.xs, fontWeight: '700' },

  disclaimer: {
    fontSize: FONT.xs,
    textAlign: 'center',
    lineHeight: rs(18),
    marginTop: SPACING.sm,
  },

  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  subscribeBtn: {
    minHeight: TOUCH.lg,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  subscribeBtnText: { fontSize: FONT.md, fontWeight: '700' },
  currentLabel: { fontSize: FONT.xs, textAlign: 'center' },
});