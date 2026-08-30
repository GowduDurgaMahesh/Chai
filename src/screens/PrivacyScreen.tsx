import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rs } from '../constants/responsive';

const SECTIONS = [
  {
    h: 'Information We Collect',
    b: 'We collect information you provide directly: your name, email address, age, and voice samples. We also collect usage data, device information, and in-app call logs to improve the service.',
  },
  {
    h: 'How We Use Your Data',
    b: 'Your data is used to provide and improve Chai, personalize your AI calling experience, process transactions, send service notifications, and comply with legal obligations.',
  },
  {
    h: 'Voice Data',
    b: 'Voice samples you upload are used exclusively to create personalized AI voice profiles. We encrypt all voice data at rest and in transit. You may delete your voice data at any time from app settings.',
  },
  {
    h: 'Data Storage & Security',
    b: 'Your data is stored on secure servers in India. We implement industry-standard security measures including encryption and access controls to protect against unauthorized access.',
  },
  {
    h: 'Third-Party Services',
    b: 'We use third-party services for analytics, payment processing, and cloud infrastructure. These partners are bound by confidentiality agreements and may not use your data for their own purposes.',
  },
  {
    h: 'Your Rights',
    b: 'You have the right to access, correct, or delete your personal data at any time. You may also object to processing or request data portability. Contact us at privacy@chai.app.',
  },
  {
    h: "Children's Privacy",
    b: 'Chai is not intended for children under 13 years of age. We do not knowingly collect personal information from children. If you believe we have collected such information, please contact us immediately.',
  },
  {
    h: 'Contact Us',
    b: 'For privacy-related questions, please contact our Data Protection Officer at privacy@chai.app. We will respond to all requests within 30 days.',
  },
];

export default function PrivacyScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={HIT_SLOP}
        >
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Privacy Policy</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={[styles.lastUpdated, { color: T.textMuted }]}>
          Last updated: June 2025
        </Text>

        {SECTIONS.map((section, index) => (
          <View key={index} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: T.textPrimary }]}>
              {index + 1}. {section.h}
            </Text>
            <Text style={[styles.sectionBody, { color: T.textSecondary }]}>
              {section.b}
            </Text>
          </View>
        ))}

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
    flexGrow: 1,
  },
  lastUpdated: {
    fontSize: FONT.sm,
    marginBottom: SPACING.xl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT.md,
    fontWeight: '600',
    marginBottom: SPACING.sm,
    letterSpacing: -0.1,
    lineHeight: rs(22),
  },
  sectionBody: {
    fontSize: FONT.sm,
    lineHeight: rs(22),
  },
  bottomPad: { height: SPACING.xl },
});