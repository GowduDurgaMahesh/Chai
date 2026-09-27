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
    heading: '1. Introduction',
    body:
      'Chai ("we", "us", "our") is committed to protecting your privacy. This Privacy Policy explains ' +
      'what information we collect when you use the Chai application, how we use it, and your rights ' +
      'with respect to that information.\n\n' +
      'By using Chai, you agree to the collection and use of information as described in this policy. ' +
      'If you do not agree, please discontinue use of the App.',
  },
  {
    heading: '2. Information We Collect',
    body:
      'We collect the following categories of information:\n\n' +
      'Account Information: When you register, we collect your email address, password (stored ' +
      'securely via our authentication provider), and any display name you provide.\n\n' +
      'Profile Information: Information you choose to add to your profile, such as your name and age.\n\n' +
      'Contact Information: Details about the AI companion contacts you create, including their name, ' +
      'relationship type, mood configuration, situation description, and any uploaded voice samples.\n\n' +
      'Call Data: Records of your AI voice calls, including call duration, timestamp, call type, ' +
      'call status (completed, missed, cancelled), and the companion associated with the call.\n\n' +
      'Voice and Audio Data: If you use the voice personalization feature, you may upload audio ' +
      'recordings of another person\'s voice. These samples are processed to create a personalized ' +
      'synthetic voice for use within the App.\n\n' +
      'Usage Data: Information about how you use the App, including the features you access and ' +
      'your subscription plan status, to enforce usage limits and improve the service.',
  },
  {
    heading: '3. Microphone and Audio Permissions',
    body:
      'Chai requires access to your device microphone to record your voice during AI calls. ' +
      'Microphone access is requested only when you initiate a voice call and is used solely to ' +
      'capture your speech for transcription.\n\n' +
      'We do not record or store your microphone audio beyond what is required to process each ' +
      'individual conversation turn. Temporary audio files used during processing are not retained ' +
      'after the call ends.\n\n' +
      'You can revoke microphone permission at any time through your device settings. Doing so will ' +
      'prevent you from using voice calling features.',
  },
  {
    heading: '4. How We Use Your Information',
    body:
      'We use the information we collect to:\n\n' +
      '• Provide and operate the Chai service, including processing your voice input and generating ' +
        'AI responses.\n' +
      '• Authenticate your identity and maintain your account.\n' +
      '• Enforce subscription plan limits and track usage.\n' +
      '• Store your companion configurations and call history.\n' +
      '• Process voice samples to generate personalised synthetic voices (Premium feature).\n' +
      '• Improve the reliability and performance of the service.\n' +
      '• Communicate with you about your account or important service changes.',
  },
  {
    heading: '5. Third-Party AI and Speech Services',
    body:
      'Chai uses third-party services to power its core AI and voice features. These include:\n\n' +
      'Conversational AI: Your transcribed speech is sent to an AI language model provider to ' +
      'generate conversational responses. This provider processes your message content to produce ' +
      'a reply.\n\n' +
      'Speech-to-Text: Your recorded voice audio is sent to a speech transcription service, which ' +
      'converts your spoken words into text.\n\n' +
      'Text-to-Speech: The AI\'s text response is sent to a voice synthesis service, which converts ' +
      'it into spoken audio that is played back to you.\n\n' +
      'Voice Cloning (Premium): If you upload a voice sample, it is sent to a voice cloning provider ' +
      'to create a personalised synthetic voice model associated with your account.\n\n' +
      'These third-party providers may process the data you send them in accordance with their own ' +
      'privacy policies. We use commercially reasonable measures to select providers that maintain ' +
      'appropriate data protection standards.\n\n' +
      'Your conversation content — the words you speak and the AI responses generated — is processed ' +
      'by these third-party services during each call. We do not guarantee that these providers will ' +
      'never retain or use this data in accordance with their own policies.',
  },
  {
    heading: '6. Database and Authentication',
    body:
      'Chai uses a third-party backend platform to store your account data, companion configurations, ' +
      'call history, and subscription information. This data is stored in a hosted database service ' +
      'with access controls configured to ensure that each user can only access their own data.\n\n' +
      'Authentication is handled by our backend provider\'s authentication service, which manages ' +
      'password hashing and session management securely.',
  },
  {
    heading: '7. Data We Do Not Collect',
    body:
      'We do not collect:\n\n' +
      '• Precise location data.\n' +
      '• Your device contacts list.\n' +
      '• Browsing history or activity outside the App.\n' +
      '• Payment card numbers (payments are processed by the app store platform).\n' +
      '• Sensitive personal information beyond what you voluntarily provide.',
  },
  {
    heading: '8. Data Sharing',
    body:
      'We do not sell your personal data to third parties.\n\n' +
      'We share data with:\n\n' +
      '• Third-party AI, speech, and infrastructure service providers as described in Section 5, ' +
        'solely to operate the service.\n' +
      '• Law enforcement or regulatory authorities where required by applicable law.\n\n' +
      'We require service providers to use your data only to provide services to us and not for ' +
      'their own purposes.',
  },
  {
    heading: '9. Data Retention',
    body:
      'We retain your account data and associated information for as long as your account remains active.\n\n' +
      'Call history records are retained to provide you with a history of your interactions and to ' +
      'allow the service to learn from previous conversations.\n\n' +
      'Voice samples uploaded for voice cloning are retained to maintain the voice model associated ' +
      'with your companion configuration. You can remove this data by deleting the associated contact.\n\n' +
      'Temporary audio files created during call processing are deleted once processing is complete ' +
      'and the call ends.\n\n' +
      'After account deletion, we will remove your personal data within a reasonable timeframe, ' +
      'except where retention is required by law.',
  },
  {
    heading: '10. Your Rights',
    body:
      'Depending on your location, you may have the following rights regarding your personal data:\n\n' +
      '• Access: The right to request a copy of the personal data we hold about you.\n' +
      '• Correction: The right to request correction of inaccurate personal data.\n' +
      '• Deletion: The right to request deletion of your personal data and account.\n' +
      '• Portability: The right to receive your personal data in a structured, machine-readable format.\n' +
      '• Objection: The right to object to certain processing of your personal data.\n\n' +
      'To exercise these rights, please use the account management options in the App\'s Settings, ' +
      'or contact us through the support options available in the App.',
  },
  {
    heading: '11. Account and Data Deletion',
    body:
      'You may delete your Chai account at any time through the App\'s Settings screen. Deleting ' +
      'your account will remove your profile, companions, call history, and associated data from ' +
      'our active systems.\n\n' +
      'Please note that data processed by third-party AI and speech services during calls may be ' +
      'subject to those providers\' own retention policies.',
  },
  {
    heading: '12. Security',
    body:
      'We implement commercially reasonable technical and organisational measures to protect your ' +
      'personal data against unauthorised access, loss, or disclosure. These include:\n\n' +
      '• Encrypted storage of authentication credentials.\n' +
      '• Row-level security controls that prevent users from accessing other users\' data.\n' +
      '• API keys and sensitive credentials stored server-side only, never in the mobile application.\n' +
      '• Private storage for audio files, accessible only to authenticated users.\n\n' +
      'No method of transmission or storage is 100% secure. We cannot guarantee absolute security ' +
      'of your data.',
  },
  {
    heading: '13. Children\'s Privacy',
    body:
      'Chai is not directed at children under the age of 13. We do not knowingly collect personal ' +
      'information from children under 13. If you believe we have inadvertently collected such ' +
      'information, please contact us and we will take steps to delete it.\n\n' +
      'Users between the ages of 13 and 17 should use the App only with parental or guardian consent.',
  },
  {
    heading: '14. International Users',
    body:
      'Chai is operated from India. If you are accessing the App from outside India, please be ' +
      'aware that your information may be transferred to, stored, and processed in India or in ' +
      'the countries where our third-party service providers operate.\n\n' +
      'By using the App, you consent to this transfer, storage, and processing.',
  },
  {
    heading: '15. Changes to This Policy',
    body:
      'We may update this Privacy Policy from time to time. When we make material changes, we will ' +
      'update the "Last updated" date at the top of this document and notify you through the App ' +
      'or by email where required by applicable law.\n\n' +
      'Your continued use of the App after changes are posted constitutes your acceptance of the ' +
      'revised Privacy Policy.',
  },
  {
    heading: '16. Contact Us',
    body:
      'If you have questions, concerns, or requests regarding this Privacy Policy or the handling ' +
      'of your personal data, please contact us through the support options available in the ' +
      'App\'s Settings screen.\n\n' +
      'We will respond to your request within a reasonable timeframe.',
  },
];

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PrivacyScreen() {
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
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Privacy Policy</Text>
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
          <Text style={[S.docTitle, { color: T.textPrimary }]}>Privacy Policy</Text>
          <Text style={[S.docMeta, { color: T.textMuted }]}>Last updated: {LAST_UPDATED}</Text>
          <Text style={[S.docIntro, { color: T.textSecondary }]}>
            This Privacy Policy describes how Chai collects, uses, and protects your personal
            information when you use our voice AI companion application. We are committed to
            transparency about our data practices.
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

  titleBlock: { gap: SPACING.sm, marginBottom: SPACING.lg },
  docTitle:   { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.3 },
  docMeta:    { fontSize: FONT.xs },
  docIntro:   { fontSize: FONT.sm, lineHeight: rs(22) },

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