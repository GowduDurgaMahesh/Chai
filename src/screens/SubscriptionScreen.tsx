import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

const PLANS = [
  {
    id: 'premium',
    name: 'Premium',
    badge: 'BEST VALUE',
    price: '₹349',
    period: '/month',
    accentColor: '#7C3AED',
    features: [
      'Unlimited calls',
      '30 min per day',
      'All languages',
      'Voice cloning',
      'Realistic calling',
      'Priority support',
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
      'Unlimited calls',
      '15 min per day',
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
      '3 min per call',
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
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Subscription</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Current Plan Banner */}
        <View style={[styles.currentBanner, {
          backgroundColor: T.answerGreen + '14',
          borderColor: T.answerGreen + '40',
        }]}>
          <Text style={styles.bannerCheck}>✅</Text>
          <Text style={[styles.bannerText, { color: T.answerGreen }]}>
            Current plan:{' '}
            <Text style={{ fontWeight: '700' }}>{currentPlan?.name}</Text>
          </Text>
        </View>

        {/* Plan Cards */}
        {PLANS.map(plan => {
          const isActive = activePlan === plan.id;
          return (
            <View
              key={plan.id}
              style={[
                styles.planCard,
                {
                  backgroundColor: T.navBg,
                  borderColor: isActive ? T.answerGreen : plan.id === 'premium'
                    ? plan.accentColor + '60'
                    : T.divider,
                  borderWidth: isActive ? 2 : 1.5,
                },
                plan.id === 'premium' && styles.featuredCard,
              ]}
            >
              {/* Plan Header */}
              <View style={styles.planHeader}>
                <View style={styles.planTitleRow}>
                  <Text style={[styles.planName, { color: T.textPrimary }]}>{plan.name}</Text>
                  {plan.badge ? (
                    <View style={[styles.badge, { backgroundColor: plan.accentColor }]}>
                      <Text style={styles.badgeText}>{plan.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.priceRow}>
                  <Text style={[styles.planPrice, { color: plan.accentColor }]}>
                    {plan.price}
                  </Text>
                  <Text style={[styles.planPeriod, { color: T.textMuted }]}>
                    {plan.period}
                  </Text>
                </View>
              </View>

              {isActive && (
                <Text style={[styles.activeCheck, { color: T.answerGreen }]}>✅</Text>
              )}

              {/* Features */}
              <View style={styles.featureList}>
                {plan.features.map(f => (
                  <View key={f} style={styles.featureRow}>
                    <Text style={[styles.featureCheck, { color: T.answerGreen }]}>✓</Text>
                    <Text
                      style={[styles.featureText, { color: T.textSecondary }]}
                      numberOfLines={1}
                    >
                      {f}
                    </Text>
                  </View>
                ))}
              </View>

              {/* CTA Button */}
              <TouchableOpacity
                style={[
                  styles.planBtn,
                  isActive
                    ? {
                        backgroundColor: T.answerGreen + '14',
                        borderWidth: 1.5,
                        borderColor: T.answerGreen,
                      }
                    : plan.id === 'free'
                      ? { backgroundColor: T.surface }
                      : { backgroundColor: plan.accentColor, elevation: 4 },
                ]}
                onPress={() => setActivePlan(plan.id)}
                activeOpacity={0.85}
              >
                <Text style={[
                  styles.planBtnText,
                  {
                    color: isActive
                      ? T.answerGreen
                      : plan.id === 'free'
                        ? T.textSecondary
                        : '#FFF',
                  },
                ]}>
                  {isActive
                    ? 'Current Plan'
                    : plan.id === 'free'
                      ? 'Downgrade'
                      : `Upgrade to ${plan.name}`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <SafeAreaView edges={['bottom']} style={styles.bottomPad} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  headerRight: { width: TOUCH.sm },
  scrollContent: {
    padding: SPACING.xl,
    gap: SPACING.lg,
    flexGrow: 1,
  },
  currentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  bannerCheck: { fontSize: FONT.lg },
  bannerText: { fontSize: FONT.sm, fontWeight: '500', flex: 1 },
  planCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  featuredCard: {
    elevation: 4,
    shadowOpacity: 0.1,
    shadowRadius: 16,
  },
  planHeader: { marginBottom: SPACING.lg },
  planTitleRow: {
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
  planPrice: { fontSize: FONT.xxl, fontWeight: '700' },
  planPeriod: { fontSize: FONT.sm },
  activeCheck: { position: 'absolute', top: SPACING.xl, right: SPACING.xl, fontSize: FONT.xl },
  featureList: { gap: SPACING.sm, marginBottom: SPACING.lg },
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