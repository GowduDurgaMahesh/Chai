import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { SHADOW } from '../constants/design';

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

export default function SubscriptionScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const [activePlan, setActivePlan] = useState('free');

  const currentPlan = PLANS.find(p => p.id === activePlan);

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
          style={S.backBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={[S.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Subscription</Text>
        <View style={S.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {/* Current plan banner */}
        <View style={[S.banner, { backgroundColor: T.answerGreen + '14', borderColor: T.answerGreen + '40' }]}>
          <Text style={S.bannerCheck}>✅</Text>
          <Text style={[S.bannerText, { color: T.answerGreen }]}>
            Current plan: <Text style={{ fontWeight: '700' }}>{currentPlan?.name}</Text>
          </Text>
        </View>

        {/* Plan cards */}
        {PLANS.map(plan => {
          const isActive = activePlan === plan.id;
          const isPremium = plan.id === 'premium';

          return (
            <View
              key={plan.id}
              style={[
                S.card,
                { backgroundColor: T.navBg },
                { borderColor: isActive ? T.answerGreen : isPremium ? plan.accentColor + '50' : T.divider },
                { borderWidth: isActive ? 2 : 1.5 },
                isPremium && (SHADOW.md as any),
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${plan.name} plan, ${plan.price}${plan.period}`}
              accessibilityState={{ selected: isActive }}
            >
              {/* Card header */}
              <View style={S.cardHeader}>
                <View style={S.cardTitleRow}>
                  <Text style={[S.planName, { color: T.textPrimary }]}>{plan.name}</Text>
                  {plan.badge && (
                    <View style={[S.badge, { backgroundColor: plan.accentColor }]}>
                      <Text style={S.badgeText}>{plan.badge}</Text>
                    </View>
                  )}
                </View>
                <View style={S.priceRow}>
                  <Text style={[S.price, { color: plan.accentColor }]}>{plan.price}</Text>
                  <Text style={[S.period, { color: T.textMuted }]}>{plan.period}</Text>
                </View>
              </View>

              {/* Active indicator */}
              {isActive && (
                <Text style={[S.activeCheck, { color: T.answerGreen }]}>✅</Text>
              )}

              {/* Features */}
              <View style={S.features}>
                {plan.features.map(f => (
                  <View key={f} style={S.featureRow}>
                    <Text style={[S.featureCheck, { color: T.answerGreen }]}>✓</Text>
                    <Text style={[S.featureText, { color: T.textSecondary }]} numberOfLines={1}>
                      {f}
                    </Text>
                  </View>
                ))}
              </View>

              {/* CTA */}
              <TouchableOpacity
                style={[
                  S.planBtn,
                  isActive
                    ? { backgroundColor: T.answerGreen + '14', borderWidth: 1.5, borderColor: T.answerGreen }
                    : plan.id === 'free'
                      ? { backgroundColor: T.surface }
                      : { backgroundColor: plan.accentColor, elevation: 4, shadowColor: plan.accentColor, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6 },
                ]}
                onPress={() => setActivePlan(plan.id)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={
                  isActive ? `${plan.name} is your current plan` :
                  plan.id === 'free' ? 'Downgrade to Free' :
                  `Upgrade to ${plan.name}`
                }
              >
                <Text style={[
                  S.planBtnText,
                  {
                    color: isActive
                      ? T.answerGreen
                      : plan.id === 'free' ? T.textSecondary : '#FFF',
                  },
                ]}>
                  {isActive ? 'Current Plan' :
                   plan.id === 'free' ? 'Downgrade' :
                   `Upgrade to ${plan.name}`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>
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
  backBtn: { width: TOUCH.sm, alignItems: 'flex-start' },
  backIcon: { fontSize: FONT.xxl },
  headerTitle: {
    flex: 1,
    fontSize: FONT.lg,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  scrollContent: {
    padding: SPACING.xl,
    gap: SPACING.lg,
    flexGrow: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  bannerCheck: { fontSize: FONT.lg },
  bannerText: { fontSize: FONT.sm, fontWeight: '500', flex: 1 },
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    overflow: 'hidden',
  },
  cardHeader: { marginBottom: SPACING.lg },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
    flexWrap: 'wrap',
  },
  planName: { fontSize: FONT.xl, fontWeight: '700' },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: rs(3),
    borderRadius: RADIUS.sm,
  },
  badgeText: { color: '#FFF', fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: SPACING.xs },
  price: { fontSize: FONT.xxl, fontWeight: '700' },
  period: { fontSize: FONT.sm },
  activeCheck: {
    position: 'absolute',
    top: SPACING.xl,
    right: SPACING.xl,
    fontSize: FONT.xl,
  },
  features: { gap: SPACING.sm, marginBottom: SPACING.lg },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  featureCheck: { fontSize: FONT.sm, fontWeight: '700', width: rw(16), flexShrink: 0 },
  featureText: { fontSize: FONT.sm, flex: 1 },
  planBtn: {
    minHeight: TOUCH.md,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  planBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  bottomPad: { height: SPACING.xl },
});