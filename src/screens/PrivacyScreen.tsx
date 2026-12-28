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
    heading: '1. Introduction',
    body: [
      'Chai ("we", "us", "our") provides a voice-first AI calling and connection app. Each person owns their own profile and voice. Chai has no public user search: people connect only through a private share link, and voice access is given only by the voice owner.',
      'This Privacy Policy explains what information Chai collects, how we use it, who can see it, how long we keep it, and which controls you have. It applies when you use the Chai app and its related services. The Terms of Service are a separate document and apply together with this policy.',
      'You must be at least 13 years old to use Chai. If you are between 13 and 17, use Chai only with the consent of a parent or legal guardian.',
    ].join('\n\n'),
  },
  {
    heading: '2. Information We Collect',
    body: [
      'We collect the following categories of information:\n\n' +
        '• Account and authentication data: your email address, password handled by our authentication provider (Supabase Auth; we do not store your password in plain text), login provider information such as Google sign-in details, and session data needed to keep you signed in.\n' +
        '• Profile data: your display name, Contact ID, profile photo, About Me (up to 1,000 characters), About Character (up to 300 characters), your AI About Me opt-in choice, your private AI memory opt-in flag and private AI memory text (up to 2,000 characters, if present), your push notification token, and account state flags such as whether the account is active or permanently blocked.\n' +
        '• Voice data: your current voice sample that you record or upload, your confirmation that the sample is your own voice, the time you confirmed consent, file details such as type, size, and recorded duration, the voice processing status, enabled and deleted flags, and server-only storage and provider voice identifiers.\n' +
        '• Connection and sharing data: connection requests and status, the optional message sent with a request, voice access requests, grants and revocations, blocks, reports, safety alerts, moderation records, share-link token hashes, expiry times, and whether a link was used or replaced.\n' +
        '• Call and usage data: call session and participant records (such as call type, voice owner, start and end times, duration, status, end reason, and safety state), call summaries that you keep, subscription records, extension orders, minute credits, and daily usage records.\n' +
        '• Settings data: your call-summary retention setting and call notification preference.',
      'We do not collect your precise location, your device contacts list, or your browsing activity outside Chai. The current app has no connected payment provider and does not collect card or bank details. Do not upload or record another person\'s voice.',
    ].join('\n\n'),
  },
  {
    heading: '3. Microphone and Audio Permissions',
    body: [
      'Chai asks for microphone access only when you choose a feature that needs it: a voice call or recording your own voice sample. You can refuse or revoke microphone permission in your device settings. If you revoke it, you can still use other features, but you cannot record a sample or speak in two-way calls until you allow access again.',
      'During a call, microphone audio is processed turn by turn to transcribe what you say. We do not keep call audio recordings or a full transcript after the call ends. A temporary transcript is used in memory during the call to generate replies and, when applicable, a call summary as described in Section 12.',
      'You can also set up a voice by uploading an audio file instead of recording. Uploading a file does not need microphone access. You must confirm that the sample is your own voice before Chai creates a voice for you.',
    ].join('\n\n'),
  },
  {
    heading: '4. User-Owned Voice',
    body: [
      'Your voice belongs to your account. Each account can have one voice at a time. You can record a sample in the app or upload an audio file (MP3, M4A, WAV, AAC, OGG, or WebM, up to 10 MB). You must tick an explicit consent box confirming that the sample is your own voice. You can preview the sample, preview your created voice, enable or disable the voice, replace the sample, and delete the voice from My Voice.',
      'To create and operate your voice, Chai stores the sample in a private storage bucket called voice-files and sends it to our voice provider, ElevenLabs, to create a voice model. Our backend receives the provider voice identifier and stores it with your voice record. That identifier and the storage path are server-only and are not sent to other users or included in the app\'s connection views.',
      'We use your voice data to create and maintain your voice model, play previews for you, and enforce voice availability and access permissions for Contact Connection calls. We do not use your voice sample or voice model to train Chai\'s own AI models, and we do not sell your voice.',
      'Connected people never receive your sample, your voice identifier, your storage path, or your detailed voice status. They can see only whether your voice is available and the state of your voice access permission. No other user can call you unless you grant that specific person voice access as described in Section 5.',
    ].join('\n\n'),
  },
  {
    heading: '5. Voice Access Permissions',
    body: [
      'Voice access is directional: you are the owner (grantor), and one specific connected person is the recipient (grantee). Being connected does not give anyone access to your voice. A share link never gives voice access. A person must send a voice access request, and you must approve it.',
      'A voice access grant requires all of the following: an active connection; an active Pro or Premium plan for both people; both people within their connected-contact limits; your voice ready, enabled, and not deleted; and no block between the two accounts. The recipient can withdraw a request or give up access. You can revoke a grant at any time.',
      'Chai checks the permission and voice availability on the server before a Contact Connection call is authorized. If you disable your voice, revoke access, delete your voice, block the person, or remove the connection, active calls that depend on that access end and new calls cannot start. Disabling your voice pauses availability without deleting the grant; after you re-enable it, the same grant can work again if all other requirements are still met. Deleting your voice, blocking, or removing the connection revokes the grant. After you unblock a person, voice access stays revoked until you grant it again.',
    ].join('\n\n'),
  },
  {
    heading: '6. Contact Connections',
    body: [
      'Chai has no public user search and does not use your device contacts to find people. You connect only when someone shares a private link with you or you share one with them. Opening a link shows a limited preview. Sending a request creates a pending connection. The link owner must accept the request before the connection becomes active.',
      'A pending connection does not show About Me and does not give voice access. The link owner can accept or reject a pending request, and the requester can cancel it. Either person can block or remove a connection as the app allows. An active connection allows the parties to see each other\'s About Me, About Character, and connection-visible profile and voice states, and allows a voice access request to be made. Either person can remove an active connection, which ends access and revokes voice permissions.',
      'Connected contacts and Contact Connection calls depend on the plans described in Section 17. A connected contact counts toward a person\'s limit when an active connection has a granted voice permission in either direction. The Free plan has 0 connected contacts and no Contact Connection calling. Pro has 10 connected contacts, and Premium has 15.',
    ].join('\n\n'),
  },
  {
    heading: '7. Share Links and Temporary Share Tokens',
    body: [
      'When you create a share link, Chai generates a temporary token made of 64 random hexadecimal characters. The token is valid for 1 hour, works one time only, and is replaced if you create a new link, which revokes your older unused link. The server stores only a SHA-256 hash of the token, not the raw token. The raw token exists in the link you share and in the app while the share screen is open.',
      'Opening an active link shows only four profile fields: your name, profile photo, Contact ID, and About Character. It does not show your email address, About Me, private AI memory, voice sample or voice details, internal user IDs, or safety or moderation records. The preview is shown before a connection request is sent.',
      'Using the link creates a pending connection request; it does not create a connection and does not give voice access. The link is a bearer credential: anyone who has it before it expires or is used can open the preview and try to use it. Share it only with the person you intend to connect with.',
    ].join('\n\n'),
  },
  {
    heading: '8. Connection-Visible Information and Privacy Boundaries',
    body: [
      'Different people see different parts of your profile:\n\n' +
        '• Anyone with an active share link sees your name, profile photo, Contact ID, and About Character.\n' +
        '• A pending connection party sees your name, profile photo, Contact ID, and About Character, but not About Me.\n' +
        '• An active connection party also sees your About Me. Connection screens can show your name, photo, Contact ID, About Character, whether your voice is available, and voice permission states.\n' +
        '• No other user sees your email address, private AI memory, voice sample or voice identifier, internal user IDs, safety alert details, moderation records, reports, or summaries.',
      'Your Contact ID is a display identifier only. It is not used to log in or to look you up, and Chai has no public search by Contact ID.',
      'Profile photos are stored in a public storage bucket. The app shows your photo only as described in this policy, but a public bucket means that anyone who has the file\'s public URL can view the image. Do not upload a photo that you do not want stored this way.',
    ].join('\n\n'),
  },
  {
    heading: '9. AI-Assisted About Me',
    body: [
      'You can choose whether to use AI help to write About Me. When you ask for a draft, our backend reads only your name, About Me, and About Character and sends those fields to Google Gemini to generate a suggested draft. It does not send your email address, Contact ID, voice data, private AI memory, safety records, or call data for this feature.',
      'The draft is returned to you and is not saved or published until you choose to use it and press Save. You should review and edit any draft before saving it. AI-generated text can be inaccurate or unsuitable.',
    ].join('\n\n'),
  },
  {
    heading: '10. Private AI Memory',
    body: [
      'Chai\'s profile record includes a private AI memory opt-in flag and private AI memory text (up to 2,000 characters). If present, this information is private to your account and is readable only through your own authenticated account access and Chai\'s restricted server-side administration. The current app does not provide a screen to view or edit this field.',
      'Private AI memory is never shown to connected people or in share-link previews. It is not sent to the AI About Me feature. The current call flow does not read private AI memory or include it in call prompts, and call summaries do not use it.',
    ].join('\n\n'),
  },
  {
    heading: '11. Calls and Call Metadata',
    body: [
      'Contact Connection calls are AI-generated voice calls between connected people. They are not direct human-to-human calls. A call can start only when the server verifies the connection, voice permission, voice availability, account state, block state, plan requirements, and remaining calling minutes.',
      'For each call, we store metadata such as the call identifier, connection, call type, voice owner, participants and caller, timestamps, duration, status, end reason, safety state, and the daily or extension minutes used. This metadata is used to provide call history, enforce limits, generate summaries, and support safety enforcement. Call history is not used to train AI models.',
      'During a call, audio is sent to third-party speech and AI services as needed to transcribe your speech, generate a reply, and produce audio for playback. Chai does not store call audio recordings or full call transcripts.',
    ].join('\n\n'),
  },
  {
    heading: '12. Call Summaries and Summary Retention',
    body: [
      'After an AI call ends, Chai can generate a summary for your account from the call\'s transcript while it is held in memory. The transcript is sent to Google Gemini to produce a summary, topic list, topic details, and a detected mood. The summary is saved privately to your account. A summary is not automatically created for the other participant. You can read and delete only your own summaries, and the other participant cannot read your copy. The full transcript is not stored with the summary or in the app database.',
      'Your summary retention setting is in Settings. The default is 30 days. You can choose 30 days, 60 days, or "Keep until deleted". The setting applies to summaries created after you choose it; each summary keeps the retention period that was in effect when it was created.',
      'Expired summaries are hidden from you immediately. Chai attempts to purge expired summaries on a best-effort basis when new summaries are generated; an expired row may remain in storage until that cleanup runs. You can delete an individual summary at any time in the Connection summaries screen. If your retention setting is "Keep until deleted", a summary stays until you delete it or it is removed by account cleanup after a permanent block.',
    ].join('\n\n'),
  },
  {
    heading: '13. Safety Alerts and Appeals',
    body: [
      'Chai can issue safety alerts to your account. You can see only your own alerts in the Safety Alerts screen. Alerts can be issued, appealed, upheld, or overturned. Alerts numbered 1 and 2 can each be appealed once by submitting appeal notes. Alert number 3 cannot be appealed and triggers a permanent block of the account.',
      'A generic call safety notice can appear on the call-ended screen or in the connection\'s call history when an alert is linked to a call. It does not reveal who received the alert, the alert number, the moderation category, or any evidence. Users never see moderation categories, reviewer notes, raw conversation text, or another user\'s data through safety alerts. Appeal notes are stored for server-side review of the alert. The app has no reviewer screen.',
    ].join('\n\n'),
  },
  {
    heading: '14. Reports, Blocking, and Moderation',
    body: [
      'A party to a connection can report the other person. A report stores the reporter, the reported account, the connection, a category, any description you add, and a status. Available categories are inappropriate content, harassment, impersonation, unwanted contact, spam, and other. Reports are kept for review and are not shown to the reported person in the app.',
      'Blocking a connection ends active calls, revokes voice permissions in both directions, blocks the connection, and prevents new requests with that person. Unblocking a user-initiated block restores the previous connection state (for example, active) but does not restore voice access; the voice owner must grant access again. A system permanent block cannot be lifted by a user.',
      'Moderation records are kept in restricted server-side tables that the app cannot read. Only Chai\'s server-side service role can read or change them. Moderation records do not store raw conversation text; they can hold an opaque evidence reference instead. The current app does not automatically scan calls or turn reports into moderation records, and it has no moderation review screen. Moderation review is handled through restricted server-side database functions. A confirmed moderation event can lead to a safety alert.',
    ].join('\n\n'),
  },
  {
    heading: '15. Voice Deletion',
    body: [
      'You can delete your voice at any time in My Voice. Chai asks ElevenLabs to delete your voice model and attempts to remove your stored sample file. It then marks the voice record as deleted, which revokes voice access to your voice and ends active calls that depend on it. If a provider deletion request fails, the voice still cannot be used in Chai, but the provider may keep its copy until its own process removes it. Deletion cannot be undone. To have a voice again, you must record or upload a new sample and confirm consent again.',
      'Deleting your voice does not delete your profile, connections, call history, or call summaries. Those follow the rules in this policy and your summary retention setting. Disabling your voice is different: it keeps your sample and model, pauses availability, and ends active calls, but you can re-enable it later.',
    ].join('\n\n'),
  },
  {
    heading: '16. Account Deletion and Other Data Deletion',
    body: [
      'The current app does not provide a self-service way to delete your entire Chai account, and it does not provide a support form or support email for account-deletion requests. Signing out, removing a connection, blocking a person, or deleting your voice, photo, or summaries does not delete your account or all account records.',
      'You can currently delete or remove the following from the app:\n\n' +
        '• Your voice, in My Voice, as described in Section 15.\n' +
        '• Your profile photo, in Edit Profile.\n' +
        '• Individual call summaries, in Connection summaries.\n' +
        '• A connection, by removing it, or by blocking the person.\n' +
        '• Voice access, by revoking a grant or withdrawing a request.\n' +
        '• Push access, through your device settings.',
      'A full account purge currently happens only through a safety permanent block (when an account reaches alert number 3). When an account is permanently blocked, Chai\'s server immediately ends active calls, revokes voice permissions in both directions, blocks the account\'s connections, revokes share links, deletes the voice record and queues removal of the voice sample and provider voice model, scrubs profile fields (name, photo, About Me, About Character, private memory, push token, and replaces the Contact ID), deletes the account\'s own call summaries, deletes user settings, clears connection request messages, and queues removal of any stored profile photo and a login ban. A cleanup worker retries these external deletions and records a pending, completed, or failed deletion log.',
      'After a permanent-block purge, Chai retains the following categories for safety, legal, and integrity reasons: safety alerts, moderation events, call session and participant metadata, user reports, revoked voice permissions, connections and blocks, subscription and usage records, and the deletion audit log. If the other participant has an existing summary of their own, your purge does not delete it; it remains under their account and retention setting.',
      'The current app has no normal account-deletion flow. If we add one, we will update this policy and the Terms.',
    ].join('\n\n'),
  },
  {
    heading: '17. Subscription and ₹25 AI-Call Extension Data',
    body: [
      'Chai stores the plan on your account, subscription status and period end, AI-call extension orders, minute credits, daily usage, and related records to apply plan rules. The plan rules are:\n\n' +
        '• Free: ₹0; one-time trial; 0 connected contacts; no Contact Connection calling; no daily AI-call minutes.\n' +
        '• Pro: ₹149 per month; 10 connected contacts; 15 minutes of AI calling per day.\n' +
        '• Premium: ₹349 per month; 15 connected contacts; 30 minutes of AI calling per day.',
      'A Contact Connection call needs an active Pro or Premium plan for both people, a voice access grant, and a ready, enabled, non-deleted voice for the voice owner. A connected contact counts when an active connection has a granted voice permission in either direction. Daily plan minutes reset each day and do not carry over.',
      'The ₹25 extension gives 10 additional AI-call minutes. It is available to all users. Pro and Premium accounts are eligible at any time; Free accounts are eligible once per calendar month. A pending, paid, or refunded extension order counts as the Free account\'s extension for that month. Purchased minutes do not expire and stay until used. Daily plan minutes are used first, and extension minutes cover time above them. The extension applies to AI calls only and does not increase your daily Contact Connection allowance or give voice access. A refund or chargeback voids the remaining extension credit.',
      'The current app has no connected payment provider. Selecting a plan does not charge you and does not change your plan. The extension purchase option cannot complete a payment: it does not charge you, does not mark an extension order paid, and does not add minutes. Extension orders remain pending until a verified server-side payment confirmation marks them paid and creates the credit. The app cannot mark an order paid, activate a paid plan, or add minutes by itself. The app does not currently collect payment card details or payment provider reference identifiers. We will update this policy before a payment provider is connected.',
    ].join('\n\n'),
  },
  {
    heading: '18. Third-Party Services and Data Sharing',
    body: [
      'We do not sell your personal data. We share data with service providers to operate Chai:\n\n' +
        '• Supabase provides authentication, database, and file storage services. Account credentials, profile data, connection data, voice records, call metadata, summaries, safety records, subscription records, and stored files are kept there with access controls.\n' +
        '• Google Gemini processes call audio to transcribe speech, and processes call text to generate replies and call summaries. It also processes your name, About Me, and About Character when you request an AI About Me draft.\n' +
        '• ElevenLabs processes your voice sample to create your voice model and processes text to generate speech audio. It also receives a voice identifier when speech is generated or a voice model is deleted.\n' +
        '• Expo is used for push notifications. A push token and the notification content are sent to Expo\'s push service.',
      'Other users receive only the connection-visible information described in Section 8 and the voice access state described in Section 5. We may disclose information when required by law, to respond to valid legal process, or to protect the safety, rights, or security of users or Chai. Service providers may process data in other countries and handle it under their own terms and privacy policies. We cannot guarantee that a third-party provider never retains data under its own policies.',
    ].join('\n\n'),
  },
  {
    heading: '19. Security',
    body: [
      'We use technical and organisational measures intended to protect your information, including authentication handled by Supabase Auth, row-level security that limits each account to its own profile and records, connection views that omit email addresses, internal user IDs, and voice secrets, private storage for voice samples, SHA-256 hashing of share tokens, and server-side storage of API keys and provider voice identifiers. Voice permissions and call eligibility are enforced by the database and backend, not only by app screens.',
      'No method of transmission or storage is completely secure. We cannot guarantee absolute security of your data.',
    ].join('\n\n'),
  },
  {
    heading: '20. Your Choices and Rights',
    body: [
      'You can control your profile text and photo, delete your voice, enable or disable your voice, manage voice access requests and grants, remove connections, block users, delete individual call summaries, choose your summary retention setting, and sign out from the app. You can also manage microphone, notification, photo, and file permissions through your device settings.',
      'The current app does not provide a self-service copy or export of your data, a support form, or a formal privacy request channel. Some laws give you rights to access, correct, delete, or restrict processing of your data. Chai will update this policy and provide a request channel when one is available.',
    ].join('\n\n'),
  },
  {
    heading: '21. Children\'s Privacy',
    body: [
      'Chai is not directed at children under 13. We do not knowingly collect personal information from children under 13. If we learn that we have collected personal information from a child under 13, we will take steps to delete it. Users between 13 and 17 should use Chai only with parental or guardian consent.',
    ].join('\n\n'),
  },
  {
    heading: '22. International Users',
    body: [
      'Chai is operated from India. Our service providers, including Supabase, Google Gemini, ElevenLabs, and Expo, may process and store information in India or in other countries where they operate. By using Chai, you acknowledge that your information may be transferred to, stored, and processed in those locations.',
    ].join('\n\n'),
  },
  {
    heading: '23. Changes to This Policy',
    body: [
      'We may update this Privacy Policy from time to time. When we make material changes, we will update the "Last updated" date at the top of this document and notify you through the app or by email where required by applicable law. Your continued use of Chai after the revised policy is posted means you accept the updated policy.',
    ].join('\n\n'),
  },
  {
    heading: '24. Contact Us',
    body: [
      'The current app has a Legal & Support section with links to this Privacy Policy and the Terms of Service, but it does not provide a support form, support email address, or phone number. Chai does not currently have an official privacy-request or account-deletion contact channel. We will update this policy when a contact channel is added.',
    ].join('\n\n'),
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
            This Privacy Policy describes how Chai handles personal information for its voice-first
            AI calling and connection service, where each person owns their profile and voice and
            chooses who can connect and who can access their voice.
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
