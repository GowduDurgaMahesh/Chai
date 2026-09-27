import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rs } from '../constants/responsive';

// ─── Content ──────────────────────────────────────────────────────────────────
interface Section {
  heading: string;
  body:    string;
}

const LAST_UPDATED = 'June 2025';

const SECTIONS: Section[] = [
  {
    heading: '1. Acceptance of Terms',
    body:
      'By downloading, installing, or using the Chai application ("Chai", "the App", "we", "us"), ' +
      'you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, ' +
      'do not use the App.\n\n' +
      'These Terms apply to all users of Chai, including registered account holders and trial users. ' +
      'We may update these Terms at any time. Continued use of the App after changes are posted ' +
      'constitutes your acceptance of the revised Terms.',
  },
  {
    heading: '2. Description of Service',
    body:
      'Chai is a voice-first AI companion application that allows users to have voice conversations ' +
      'with an AI companion. The App uses third-party AI and speech services to transcribe your speech, ' +
      'generate conversational responses, and convert those responses back into spoken audio.\n\n' +
      'Core features include: voice calling with an AI companion, configurable companion personalities, ' +
      'call history, contact management, and optional voice personalization.',
  },
  {
    heading: '3. Account Registration',
    body:
      'To use Chai, you must create an account using a valid email address and password, or through ' +
      'a supported third-party authentication provider. You are responsible for:\n\n' +
      '• Maintaining the confidentiality of your account credentials.\n' +
      '• All activity that occurs under your account.\n' +
      '• Notifying us promptly if you suspect unauthorized access.\n\n' +
      'You must be at least 13 years of age to create an account. If you are under 18, you represent ' +
      'that a parent or legal guardian has reviewed and agreed to these Terms on your behalf.',
  },
  {
    heading: '4. Subscription Plans and Billing',
    body:
      'Chai offers the following service tiers:\n\n' +
      'Free Plan: 5 calls total as a one-time trial. No automatic renewal.\n\n' +
      'Pro Plan: ₹149 per month (target pricing, subject to change). Includes up to 15 minutes of ' +
      'voice conversation per day.\n\n' +
      'Premium Plan: ₹349 per month (target pricing, subject to change). Includes up to 30 minutes ' +
      'of voice conversation per day and access to premium voice features.\n\n' +
      'Paid subscriptions renew automatically at the end of each billing period unless cancelled ' +
      'before the renewal date. Usage limits reset daily and do not carry over. Pricing is subject ' +
      'to change with advance notice. All payments are processed through the applicable app store ' +
      'platform and are subject to that platform\'s refund policies.',
  },
  {
    heading: '5. Permitted Use',
    body:
      'You may use Chai solely for lawful personal, non-commercial purposes in accordance with these Terms. ' +
      'The App is intended to provide AI companionship and conversational experiences.\n\n' +
      'You agree to use Chai in a manner that is respectful, lawful, and consistent with its intended purpose.',
  },
  {
    heading: '6. Prohibited Use',
    body:
      'You must not use Chai to:\n\n' +
      '• Impersonate any person, entity, or organization in a harmful or deceptive manner.\n' +
      '• Generate, distribute, or store content that is illegal, hateful, abusive, harassing, ' +
        'defamatory, obscene, or otherwise objectionable.\n' +
      '• Attempt to deceive, defraud, or harm other individuals through conversations recorded ' +
        'or facilitated by the App.\n' +
      '• Upload voice samples or audio content that you do not have the right to use.\n' +
      '• Attempt to reverse-engineer, extract, or replicate the AI models, voice systems, or ' +
        'backend infrastructure used by the App.\n' +
      '• Use automated scripts, bots, or tools to access the App in ways not intended by the service.\n' +
      '• Circumvent usage limits, authentication systems, or other technical controls.\n' +
      '• Use the App in any way that violates applicable local, national, or international law.',
  },
  {
    heading: '7. AI Features and Limitations',
    body:
      'Chai uses third-party AI services to generate conversational responses. AI-generated responses:\n\n' +
      '• Are generated automatically and may not always be accurate, appropriate, or complete.\n' +
      '• Do not constitute professional advice of any kind, including medical, legal, financial, ' +
        'psychological, or therapeutic advice.\n' +
      '• Should not be relied upon for emergency situations, crisis support, or safety-critical decisions.\n\n' +
      'The AI companion is not a substitute for human connection, professional support, or emergency services. ' +
      'If you are experiencing a crisis or emergency, please contact appropriate emergency services or ' +
      'a qualified professional.',
  },
  {
    heading: '8. Voice and Audio Content',
    body:
      'When you upload a voice sample for voice personalization features, you represent and warrant that:\n\n' +
      '• You have obtained all necessary permissions from the person whose voice appears in the sample.\n' +
      '• You have the right to upload and use the audio content for this purpose.\n' +
      '• The upload does not violate any applicable law or third-party rights.\n\n' +
      'Voice cloning features create synthetic voices for use within the App only. Generated voices ' +
      'must not be used to impersonate, deceive, or harm any individual.',
  },
  {
    heading: '9. Intellectual Property',
    body:
      'All content, technology, designs, branding, and software comprising the Chai App are owned by ' +
      'or licensed to us and are protected by applicable intellectual property laws.\n\n' +
      'You retain ownership of any voice samples or personal content you provide. By uploading content, ' +
      'you grant us a limited licence to process and use that content solely to provide the App\'s ' +
      'features to you.',
  },
  {
    heading: '10. Third-Party Services',
    body:
      'Chai relies on third-party services to operate, including AI, speech processing, authentication, ' +
      'and database providers. These services have their own terms of service and privacy policies. ' +
      'We are not responsible for the practices of third-party service providers.\n\n' +
      'Availability of Chai may be affected by the availability of these third-party services.',
  },
  {
    heading: '11. Service Availability and Modifications',
    body:
      'We do not guarantee that Chai will be available at all times or without interruption. The App ' +
      'may be subject to maintenance, updates, or changes without prior notice.\n\n' +
      'We reserve the right to modify, suspend, or discontinue any feature or the App itself at any time. ' +
      'Where possible, we will provide reasonable advance notice of significant changes.',
  },
  {
    heading: '12. Termination',
    body:
      'You may terminate your account at any time by deleting it through the App\'s settings.\n\n' +
      'We may suspend or terminate your account without notice if we determine, in our reasonable ' +
      'judgement, that you have violated these Terms or engaged in conduct harmful to other users, ' +
      'third parties, or the integrity of the service.\n\n' +
      'Upon termination, your right to use the App ceases immediately. Provisions that by their ' +
      'nature should survive termination will remain in effect.',
  },
  {
    heading: '13. Disclaimers',
    body:
      'THE APP IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, ' +
      'EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, ' +
      'FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.\n\n' +
      'We do not warrant that the App will be error-free, secure, or continuously available. ' +
      'AI-generated content is provided without warranty of accuracy or completeness.',
  },
  {
    heading: '14. Limitation of Liability',
    body:
      'TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, WE SHALL NOT BE LIABLE FOR ANY ' +
      'INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR ' +
      'USE OF OR INABILITY TO USE THE APP.\n\n' +
      'Our total liability to you for any claims arising from these Terms or the App shall not ' +
      'exceed the amount you paid for the App in the twelve months preceding the claim.',
  },
  {
    heading: '15. Governing Law',
    body:
      'These Terms are governed by the laws of India. Any disputes arising from these Terms or ' +
      'the use of the App shall be subject to the exclusive jurisdiction of the courts of India.',
  },
  {
    heading: '16. Contact',
    body:
      'If you have questions about these Terms, please contact us through the support options ' +
      'available in the App\'s Settings screen.',
  },
];

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function TermsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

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
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Terms of Service</Text>
        <View style={S.headerSide} />
      </View>

      {/* Legal review disclaimer */}
      <View style={[S.disclaimer, { backgroundColor: '#FEF9C3', borderBottomColor: '#FDE047' }]}>
        <Icon name={ICONS.warning} size={14} color='#854D0E' />
        <Text style={[S.disclaimerText, { color: '#854D0E' }]}>
          This document is a draft for informational purposes only. It should be reviewed by a
          qualified legal professional before production release.
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[S.scrollContent, { backgroundColor: T.bg }]}
      >
        {/* Title block */}
        <View style={S.titleBlock}>
          <Text style={[S.docTitle, { color: T.textPrimary }]}>Terms of Service</Text>
          <Text style={[S.docMeta, { color: T.textMuted }]}>Last updated: {LAST_UPDATED}</Text>
          <Text style={[S.docIntro, { color: T.textSecondary }]}>
            Please read these Terms of Service carefully before using the Chai application.
            These Terms govern your access to and use of our voice AI companion service.
          </Text>
        </View>

        {/* Divider */}
        <View style={[S.rule, { backgroundColor: T.divider }]} />

        {/* Sections */}
        {SECTIONS.map((section, index) => (
          <View key={index} style={S.section}>
            <Text style={[S.sectionHeading, { color: T.textPrimary }]}>
              {section.heading}
            </Text>
            <Text style={[S.sectionBody, { color: T.textSecondary }]}>
              {section.body}
            </Text>
          </View>
        ))}

        {/* Footer */}
        <View style={[S.footer, { borderTopColor: T.divider }]}>
          <Text style={[S.footerText, { color: T.textMuted }]}>
            © 2025 Chai. All rights reserved.
          </Text>
          <Text style={[S.footerText, { color: T.textMuted }]}>
            Last updated: {LAST_UPDATED}
          </Text>
        </View>

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>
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

  disclaimer: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  disclaimerText: { flex: 1, fontSize: FONT.xs, lineHeight: rs(18), fontWeight: '500' },

  scrollContent: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl },

  titleBlock:  { gap: SPACING.sm, marginBottom: SPACING.lg },
  docTitle:    { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.3 },
  docMeta:     { fontSize: FONT.xs },
  docIntro:    { fontSize: FONT.sm, lineHeight: rs(22) },

  rule: { height: 1, marginBottom: SPACING.lg },

  section:        { marginBottom: SPACING.xl },
  sectionHeading: { fontSize: FONT.md, fontWeight: '700', marginBottom: SPACING.sm, letterSpacing: -0.1 },
  sectionBody:    { fontSize: FONT.sm, lineHeight: rs(22) },

  footer: {
    borderTopWidth: 1, paddingTop: SPACING.xl,
    marginTop: SPACING.sm, gap: rs(4), alignItems: 'center',
  },
  footerText: { fontSize: FONT.xs },
  bottomPad:  { height: SPACING.xl },
});