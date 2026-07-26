import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';

// Plans ordered by price — most expensive first (Change 6)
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
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Subscription</Text>
        <View style={{ width: 40 }} />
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
            Current plan: <Text style={{ fontWeight: '700' }}>{currentPlan?.name}</Text>
          </Text>
        </View>

        {/* Plan Cards — most expensive first */}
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
                  shadowColor: '#000',
                },
                plan.id === 'premium' && styles.featuredCard,
              ]}
            >
              {/* Plan Header */}
              <View style={styles.planHeader}>
                <View>
                  <View style={styles.nameRow}>
                    <Text style={[styles.planName, { color: T.textPrimary }]}>{plan.name}</Text>
                    {plan.badge && (
                      <View style={[styles.badge, { backgroundColor: plan.accentColor }]}>
                        <Text style={styles.badgeText}>{plan.badge}</Text>
                      </View>
                    )}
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
              </View>

              {/* Features */}
              <View style={styles.featureList}>
                {plan.features.map(f => (
                  <View key={f} style={styles.featureRow}>
                    <Text style={[styles.featureCheck, { color: T.answerGreen }]}>✓</Text>
                    <Text style={[styles.featureText, { color: T.textSecondary }]}>{f}</Text>
                  </View>
                ))}
              </View>

              {/* CTA Button */}
              <TouchableOpacity
                style={[
                  styles.planBtn,
                  isActive
                    ? { backgroundColor: T.answerGreen + '14', borderWidth: 1.5, borderColor: T.answerGreen }
                    : plan.id === 'free'
                      ? { backgroundColor: T.surface }
                      : { backgroundColor: plan.accentColor, elevation: 4 },
                ]}
                onPress={() => setActivePlan(plan.id)}
                activeOpacity={0.85}
              >
                <Text style={[
                  styles.planBtnText,
                  { color: isActive ? T.answerGreen : plan.id === 'free' ? T.textSecondary : '#FFF' },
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

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40 },
  backIcon: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  scrollContent: { padding: 20, gap: 16 },
  currentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 4,
  },
  bannerCheck: { fontSize: 18 },
  bannerText: { fontSize: 14, fontWeight: '500' },
  planCard: {
    borderRadius: 16,
    padding: 20,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    gap: 0,
  },
  featuredCard: {
    elevation: 4,
    shadowOpacity: 0.1,
    shadowRadius: 16,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  planName: { fontSize: 18, fontWeight: '700' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { color: '#FFF', fontSize: 9, fontWeight: '700', letterSpacing: 0.4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  planPrice: { fontSize: 22, fontWeight: '700' },
  planPeriod: { fontSize: 14 },
  activeCheck: { fontSize: 22 },
  featureList: { gap: 8, marginBottom: 18 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureCheck: { fontSize: 14, fontWeight: '700', width: 16 },
  featureText: { fontSize: 14, flex: 1 },
  planBtn: {
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBtnText: { fontSize: 14, fontWeight: '600' },
});