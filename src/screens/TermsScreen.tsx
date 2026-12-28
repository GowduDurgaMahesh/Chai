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

const LAST_UPDATED = 'December 28, 2026';

const SECTIONS: Section[] = [
  {
    heading: '1. Acceptance of Terms',
    body: [
      'By downloading, installing, or using the Chai application ("Chai", "the App", "we", "us"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the App.',
      'These Terms apply to all users, including registered account holders and users on the Free plan. They apply together with the Privacy Policy. If you use Chai on behalf of another person, you confirm that you are authorised to accept these Terms for that person.',
    ].join('\n\n'),
  },
  {
    heading: '2. Description of Service',
    body: [
      'Chai is a voice-first AI calling and connection app. Each person owns their own profile and voice. Chai has no public user search: people connect through private share links, and voice access is given only by the voice owner.',
      'Features include your own voice (recording or uploading a sample, previewing, enabling, disabling, replacing, and deleting it), private share links, Contact Connections, directional voice access permissions, AI About Me drafts, Contact Connection AI calls, call summaries, safety alerts, reports, blocking, and optional paid plans and AI-call extensions. Not every feature is available on every plan, and some features depend on the other person\'s plan and permissions.',
      'Contact Connection calls are AI-generated voice calls. They are not live human-to-human calls. The current app has no connected payment provider, so paid plans and extensions cannot currently be purchased for money in the App.',
    ].join('\n\n'),
  },
  {
    heading: '3. Eligibility and Account Registration',
    body: [
      'You must be at least 13 years old to create an account. If you are between 13 and 17, you may use Chai only with the consent of a parent or legal guardian. You are responsible for meeting these eligibility requirements.',
      'You must provide a valid email address and password, or use a supported sign-in provider such as Google. You are responsible for maintaining the confidentiality of your login credentials, for all activity under your account, and for not letting another person use your account. You must provide accurate profile information and keep it up to date.',
    ].join('\n\n'),
  },
  {
    heading: '4. Profiles, Contact Connections, and Share Links',
    body: [
      'Chai has no public user search and does not use your device contacts to find people. A connection starts only when a person opens a private share link and sends a request and the link owner accepts it. You must not use Chai to find, contact, or track someone without their consent.',
      'A share link uses a temporary token of 64 random hexadecimal characters. The link works for 1 hour, works one time only, and is replaced when the owner creates a new link (which revokes the older unused link). The server stores only a SHA-256 hash of the token; the raw token exists in the link you share and in the App while the share screen is open. Anyone who has the link before it expires or is used can open the preview and try to use it, so share it only with the person you intend to connect with.',
      'Opening an active link shows only the owner\'s name, profile photo, Contact ID, and About Character. It does not show email, About Me, private AI memory, voice data, internal IDs, or safety records. Using the link creates a pending connection request, not a connection, and never gives voice access. The owner can accept or reject the request. Pending parties do not see About Me. Active connections can see each other\'s About Me, About Character, and connection-visible profile and voice states. Either party can remove an active connection, which ends access and revokes voice permissions.',
      'Your Contact ID is a display identifier only. It is not a login name and cannot be used for public search. Profile photos are stored in a public storage bucket, so anyone with the file\'s public URL can view the photo. Do not upload a photo that you do not want stored this way.',
    ].join('\n\n'),
  },
  {
    heading: '5. About Me, About Character, and AI-Assisted About Me',
    body: [
      'You control the text in About Me (up to 1,000 characters) and About Character (up to 300 characters). About Character is shown in your share-link preview and to connection parties as described in the Privacy Policy. About Me is shown only to active connections. Chai may use your name, About Me, and About Character as call-introduction context for active connections. You must not use these fields to impersonate another person, mislead others, or post unlawful, abusive, or harmful content.',
      'You can opt in to AI help for About Me. When you ask for a draft, the backend reads only your name, About Me, and About Character and sends them to Google Gemini. It does not send your email, Contact ID, voice data, or private AI memory. The draft is not saved or published until you apply it and press Save. AI drafts can be inaccurate; you must review and edit them before saving. You are responsible for the text you save.',
      'Private AI memory is a separate private profile field. The current App does not provide a screen to view or edit it. It is never shown to connected people or in share-link previews, is not sent for AI About Me, and is not read by the current call flow or call summaries.',
    ].join('\n\n'),
  },
  {
    heading: '6. Your Voice: Recording, Upload, and Ownership',
    body: [
      'Your voice belongs to your account. Each account can have one voice at a time. You can create your voice by recording a sample in the App or by uploading an audio file (MP3, M4A, WAV, AAC, OGG, or WebM, up to 10 MB). You must tick the explicit consent box confirming that the sample is your own voice. You must not record or upload another person\'s voice, a voice you do not own, or a voice you are not authorised to use.',
      'Your sample is stored in a private voice-files storage bucket and sent to our voice provider, ElevenLabs, to create a voice model. We store the provider voice identifier and storage path on the server only; other users never receive them. We use your voice data to create and maintain your voice model, play previews for you, and enforce voice availability and access permissions for Contact Connection calls. We do not use your voice sample or voice model to train Chai\'s own AI models, and we do not sell your voice.',
      'You can preview your sample, preview your created voice, enable or disable your voice, replace your sample, and delete your voice from My Voice. When you replace your voice, Chai asks the provider to remove the old voice model and attempts to remove the old sample after the new voice is saved. Deleting your voice asks the provider to remove your voice model and attempts to remove your stored sample, then marks the voice deleted in Chai. That revokes voice access to your voice and ends calls that depend on it. If a provider deletion request fails, the voice still cannot be used in Chai, but the provider may keep its copy until its own process removes it. Voice deletion cannot be undone.',
    ].join('\n\n'),
  },
  {
    heading: '7. Voice Access Permissions',
    body: [
      'Voice access is directional and specific: only the voice owner can grant another connected person access to the owner\'s voice. Being connected gives no voice access. A share link, a pending connection, or a connection request never gives voice access.',
      'A grant requires an active connection; an active Pro or Premium plan for both people; both people within their connected-contact limits; the owner\'s voice ready, enabled, and not deleted; and no block between the accounts. A connected person can request access, and the owner can approve or decline. The recipient can withdraw a request or give up access. The owner can revoke access at any time.',
      'Chai checks voice permission, voice availability, plan rules, and block state on the server before authorising a Contact Connection call. A caller also needs remaining daily or extension minutes. Disabling, revoking, deleting, blocking, or removing a connection ends active calls that depend on that access and prevents new ones. Disabling your voice pauses availability without deleting the grant; re-enabling can restore the same access if all requirements are met. Deleting your voice, blocking, or removing the connection revokes the grant permanently. After an unblock, voice access stays revoked until the owner grants it again.',
      'Voice access is only for using the App\'s features. You must not record, copy, extract, reuse, or share another person\'s voice, or use it to impersonate, deceive, or harm anyone outside the App.',
    ].join('\n\n'),
  },
  {
    heading: '8. Acceptable Use',
    body: [
      'You may use Chai only for lawful personal, non-commercial purposes and in accordance with these Terms. You must not use Chai to:\n\n' +
        '• Impersonate any person, entity, or organisation, or deceive others about your identity or your relationship to another person.\n' +
        '• Record or upload a voice sample that is not your own, or use another person\'s voice or profile without their permission.\n' +
        '• Share a share link publicly, use it to spam, or try to connect with someone who has blocked you or asked you not to contact them.\n' +
        '• Generate, store, or distribute content that is illegal, hateful, abusive, harassing, defamatory, obscene, exploitative, or otherwise harmful.\n' +
        '• Circumvent limits, permissions, authentication, blocks, safety alerts, or other technical controls; use bots, scripts, or automated tools to access or scrape the App; or try to reverse-engineer, extract, or replicate the AI models, voice systems, or backend infrastructure.\n' +
        '• Upload malware, overload the service, or interfere with other users\' accounts or data.\n' +
        '• Violate any applicable local, national, or international law or infringe the rights of any person.',
    ].join('\n\n'),
  },
  {
    heading: '9. Safety Alerts, Reports, Blocking, and Moderation',
    body: [
      'Chai can issue safety alerts to an account. Alerts numbered 1 and 2 can each be appealed once by submitting appeal notes. Alert number 3 cannot be appealed and triggers a permanent block of the account. Alerts can be issued, appealed, upheld, or overturned. The App shows you only your own alerts and does not show moderation categories, evidence, reviewer notes, raw conversation text, or another user\'s data. Appeal notes are stored for server-side review of the alert. The App has no reviewer screen.',
      'A party to a connection can report the other person under categories such as inappropriate content, harassment, impersonation, unwanted contact, spam, or other. Blocking a connection ends active calls, revokes voice permissions in both directions, marks the connection blocked, and prevents new requests with that person. Unblocking a user-initiated block restores the previous connection state but does not restore voice access; the owner must grant access again. A system permanent block cannot be lifted by a user.',
      'Moderation records are kept in restricted server-side tables that the App cannot read. Moderation records do not contain raw conversation text; they can contain an opaque evidence reference. The current App does not automatically scan calls or turn reports into moderation records, and it has no moderation review screen. Moderation review is handled through restricted server-side database functions. A confirmed moderation event can lead to a safety alert. We may suspend or terminate accounts or restrict features when we believe these Terms have been violated or users are at risk.',
      'A permanent block triggers a data purge as described in the Privacy Policy. Chai retains the limited safety, moderation, call metadata, report, block, subscription, usage, and audit records needed to enforce the block and meet legal obligations.',
    ].join('\n\n'),
  },
  {
    heading: '10. Subscription Plans and Allowances',
    body: [
      'Chai displays the following plan rules:\n\n' +
        '• Free: ₹0; one-time trial; 0 connected contacts; no Contact Connection calling; no daily AI-call minutes.\n' +
        '• Pro: ₹149 per month; 10 connected contacts; 15 minutes of AI calling per day.\n' +
        '• Premium: ₹349 per month; 15 connected contacts; 30 minutes of AI calling per day.',
      'A connected contact counts toward a person\'s limit when an active connection has a granted voice permission in either direction. A Contact Connection call requires an active Pro or Premium plan for both people, an active connection, a voice access grant from the voice owner to the caller, a ready, enabled, non-deleted voice for the owner, no block, and remaining calling minutes for the caller. Free accounts have no connected contacts and cannot start Contact Connection calls.',
      'Daily plan minutes reset each day and do not carry over; unused daily minutes are lost. The caller\'s daily plan minutes are used first, and purchased extension minutes cover time above them. Limits are enforced by the server.',
      'The current App has no connected payment provider. Selecting a plan does not charge you and does not change your plan. Paid plans cannot currently be purchased in the App, and Chai does not currently collect payment card details. No automatic renewal, app-store billing, or in-app purchase is implemented. The App does not currently have a way to confirm a plan payment, and it cannot mark an extension order paid, activate a paid plan, or add minutes. An extension credit is added only after a verified server-side payment confirmation from a payment provider.',
    ].join('\n\n'),
  },
  {
    heading: '11. ₹25 AI-Call Extension',
    body: [
      'The ₹25 extension gives 10 additional AI-call minutes. It is available to all users. Pro and Premium accounts are eligible at any time; Free accounts are eligible once per calendar month. A pending, paid, or refunded extension order counts as the Free account\'s extension for that month.',
      'Purchased extension minutes do not expire and stay until used. The caller\'s daily plan minutes are used first, and extension minutes cover additional AI-call time above the daily allowance. Extension minutes apply to AI calls only. They do not increase your daily Contact Connection allowance, do not give voice access, do not create a connection, and do not apply to any human-to-human calling service (Chai does not currently offer human-to-human calls). A refund or chargeback voids the remaining extension credit.',
      'The current App has no connected payment provider, so no extension can currently be purchased. Tapping the extension purchase option does not charge you, does not mark an order paid, and does not add minutes. An extension order stays pending until a verified server-side payment confirmation from a payment provider creates the credit. The current App does not collect card or bank details. We will update these Terms before a payment provider is connected.',
    ].join('\n\n'),
  },
  {
    heading: '12. Calls, AI Outputs, Summaries, and Retention',
    body: [
      'Contact Connection calls are AI-generated voice calls. AI responses and summaries are generated automatically and may be inaccurate, incomplete, inappropriate, or unexpected. AI outputs are not professional advice of any kind, including medical, legal, financial, psychological, or therapeutic advice, and must not be relied on for emergencies, crisis support, or safety-critical decisions. Chai is not a substitute for human connection, professional help, or emergency services. If you are in danger or need emergency help, contact local emergency services or a qualified professional.',
      'Chai does not store call audio recordings or full call transcripts. After a call ends, Chai can generate a private summary for your account from the transcript in memory using Google Gemini. A summary is not automatically created for the other participant. You can read and delete only your own summaries; the other participant cannot read your copy. You can delete an individual summary in the Connection summaries screen.',
      'Your summary retention setting in Settings controls new summaries. The default is 30 days; you can choose 30 days, 60 days, or "Keep until deleted". The setting applies to summaries created after you choose it. Expired summaries are hidden and are purged on a best-effort basis when new summaries are generated; an expired row may remain in storage until that cleanup runs. If the other participant has an existing summary of their own, deleting yours, ending the connection, or blocking them does not delete it.',
    ].join('\n\n'),
  },
  {
    heading: '13. Voice Deletion and Account Deletion',
    body: [
      'You can delete your voice at any time in My Voice. Deleting your voice asks the voice provider to remove your voice model and attempts to remove your stored sample, then marks the voice deleted in Chai. That revokes voice access to your voice and ends active calls that depend on it. If a provider deletion request fails, the voice still cannot be used in Chai, but the provider may keep its copy until its own process removes it. Voice deletion cannot be undone; you must create a new voice from a new sample and consent if you want one again. Deleting your voice does not delete your profile, connections, call history, or summaries.',
      'You can also remove your profile photo, delete individual call summaries, remove connections, block users, revoke voice access, and sign out. These actions do not delete your whole account.',
      'The current App does not provide a self-service way to delete your entire account, and there is no in-app support form or support email for account deletion. Signing out or removing data through the controls above does not delete all account records. A full account purge currently happens only through a safety permanent block (when an account reaches alert number 3). In that case, Chai scrubs profile fields, deletes your voice record and queues removal of your voice sample and provider model, deletes your own summaries and settings, revokes your share links, clears request messages, ends calls and voice access, blocks connections, and queues removal of any stored profile photo and a login ban. Safety alerts, moderation records, call metadata, reports, revoked permissions, connections and blocks, subscription and usage records, and the deletion audit are retained as described in the Privacy Policy. If the other participant has an existing summary of their own, it remains under their account.',
      'Because no normal account-deletion flow exists today, we will update these Terms and the Privacy Policy if one is added.',
    ].join('\n\n'),
  },
  {
    heading: '14. Privacy',
    body: [
      'The Privacy Policy explains what data Chai collects, how it is used and shared, who can see it, and how long it is kept. By using Chai, you acknowledge that you have read the Privacy Policy. The privacy boundaries described there apply to these Terms, including the difference between share-link preview information, pending-connection information, active-connection information, private account data, and restricted moderation data.',
    ].join('\n\n'),
  },
  {
    heading: '15. Third-Party Services',
    body: [
      'Chai relies on third-party services to operate, including Supabase (authentication, database, and storage), Google Gemini (AI responses, transcription, summaries, and AI About Me drafts), ElevenLabs (voice cloning and speech audio), and Expo (push notifications). These providers process data as described in the Privacy Policy and under their own terms and privacy policies. We are not responsible for the practices of third-party providers, and the availability of Chai may be affected by their availability.',
    ].join('\n\n'),
  },
  {
    heading: '16. Service Availability and Changes',
    body: [
      'We do not guarantee that Chai will be available at all times or without interruption. The App may be subject to maintenance, updates, or changes without prior notice. Features may depend on third-party providers, your device, your plan, or the other person\'s plan and permissions.',
      'We reserve the right to modify, suspend, or discontinue any feature or the App at any time. Where required by applicable law, we will provide notice of significant changes. Published plan prices and limits may change as described in the App, but no payment is taken while no payment provider is connected.',
    ].join('\n\n'),
  },
  {
    heading: '17. Suspension and Termination',
    body: [
      'You may stop using Chai at any time and sign out. The App does not currently provide self-service deletion of an entire account; the controls in Section 13 let you delete or remove some data, but remaining account records stay unless the account is purged after a permanent block or a deletion flow is added.',
      'We may suspend, restrict, or permanently block your account if we determine, in our reasonable judgement, that you have violated these Terms, created a safety risk, or engaged in conduct harmful to other users, third parties, or the integrity of the service. Alert number 3 results in a permanent block and the data purge described in the Privacy Policy. Alerts numbered 1 and 2 can each be appealed once, as described in Section 9. Permanent blocks cannot be lifted by a user.',
      'Upon termination, your right to use Chai ceases immediately. Provisions that by their nature should survive termination, including safety, moderation, retention, disclaimers, limitation of liability, and governing law, remain in effect.',
    ].join('\n\n'),
  },
  {
    heading: '18. Disclaimers',
    body: [
      'THE APP IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.',
      'We do not warrant that the App will be error-free, secure, or continuously available, that voice cloning or speech output will meet your expectations, or that AI-generated content, transcriptions, summaries, or safety decisions will be accurate or complete. You use AI outputs and call summaries at your own discretion and risk.',
    ].join('\n\n'),
  },
  {
    heading: '19. Limitation of Liability',
    body: [
      'TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, WE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF OR INABILITY TO USE THE APP, INCLUDING LOSS OF DATA, VOICE MODELS, SUMMARIES, OR ACCESS.',
      'Our total liability to you for any claims arising from these Terms or the App shall not exceed the amount you paid to Chai for the App in the twelve months preceding the claim. Because no payment provider is connected, the amount paid to Chai may currently be zero.',
    ].join('\n\n'),
  },
  {
    heading: '20. Governing Law',
    body: [
      'These Terms are governed by the laws of India. Subject to any mandatory protections under applicable law, disputes arising from these Terms or the use of Chai are subject to the exclusive jurisdiction of the courts of India.',
    ].join('\n\n'),
  },
  {
    heading: '21. Changes to These Terms',
    body: [
      'We may update these Terms from time to time. When we make material changes, we will update the "Last updated" date at the top of this document and notify you through the App or by email where required by applicable law. Your continued use of Chai after the revised Terms are posted means you accept the updated Terms.',
    ].join('\n\n'),
  },
  {
    heading: '22. Contact',
    body: [
      'The current App has a Legal & Support section with links to these Terms and the Privacy Policy, but it does not provide a support form, support email address, or phone number. Chai does not currently have an official support or legal-request contact channel. We will update these Terms when a contact channel is added.',
    ].join('\n\n'),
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
            Please read these Terms of Service carefully before using Chai. They govern your access
            to and use of the voice-first AI calling and connection service, where each person owns
            their profile and voice and chooses who can connect and who can access their voice.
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
            © 2026 Chai. All rights reserved.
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
