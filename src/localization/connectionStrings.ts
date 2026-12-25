import { useLang, LangCode } from './LocalizationContext';

// Strings for the connection screens (Home, Contacts, Connection details,
// Setup and call screens). English is the base. Other languages spread English
// and override what is translated. Existing LocalizationContext strings stay
// unchanged and are still used for shared labels.

export interface ConnectionStrings {
  // Lists
  connectionsTitle: string;
  addConnectionTitle: string;
  searchConnections: string;
  requestsSection: string;
  sentSection: string;
  activeSection: string;
  blockedSection: string;
  incomingRequest: string;
  waitingApproval: string;
  blockedLabel: string;
  rejectedLabel: string;
  cancelledLabel: string;
  revokedLabel: string;
  approve: string;
  reject: string;
  rejectTitle: string;
  rejectMsg: string;
  cancelRequest: string;
  cancelRequestTitle: string;
  cancelRequestMsg: string;
  requestNotPending: string;
  requestExists: string;
  onlyOwnerRespond: string;
  onlyRequesterCancel: string;
  userBlocked: string;
  accountUnavailable: string;
  noConnectionsYet: string;
  noConnectionsHint: string;
  addConnectionsForQuickDial: string;
  voiceGranted: string;
  voiceNotShared: string;
  voiceUnavailable: string;
  voiceRequestPending: string;
  incomingCall: string;
  outgoingCall: string;
  peerRequestedMyVoice: string;
  requestFailed: string;

  // Connection details
  connectionDetailsTitle: string;
  connectionNotFound: string;
  connectionNotFoundMsg: string;
  voiceAccessSection: string;
  theirVoiceLabel: string;
  theirVoiceAvailable: string;
  theirVoiceUnavailable: string;
  theirVoiceGranted: string;
  theirVoiceNotShared: string;
  theirVoicePending: string;
  requestVoice: string;
  requestVoiceHint: string;
  myVoiceLabel: string;
  myVoiceShared: string;
  myVoiceNotShared: string;
  shareMyVoice: string;
  stopSharingVoice: string;
  detailsSection: string;
  contactIdField: string;
  ringtoneField: string;
  aboutCharacterField: string;
  aboutMeField: string;
  connectedOn: string;
  totalCalls: string;
  lastCalled: string;
  removeConnection: string;
  removeConnectionTitle: string;
  removeConnectionMsg: string;
  blockPerson: string;
  blockTitle: string;
  blockMsg: string;
  unblockPerson: string;
  actionFailed: string;

  // Call setup and errors
  newCallTitle: string;
  whoIsCalling: string;
  setupNoConnections: string;
  setupNoConnectionsHint: string;
  voiceNeededBadge: string;
  cannotCallNoGrant: string;
  cannotCallNoVoice: string;
  callErrorPlan: string;
  callErrorVoiceDenied: string;
  callErrorNotActive: string;
  callErrorAlreadyActive: string;
  callErrorVoiceUnavailable: string;
  callErrorGeneric: string;

  // Calls
  callAgain: string;
  viewProfile: string;
}

const en: ConnectionStrings = {
  connectionsTitle: 'Connections',
  addConnectionTitle: 'Connections',
  searchConnections: 'Search connections...',
  requestsSection: 'REQUESTS',
  sentSection: 'SENT REQUESTS',
  activeSection: 'CONNECTIONS',
  blockedSection: 'BLOCKED',
  incomingRequest: 'Wants to connect with you',
  waitingApproval: 'Waiting for their approval',
  blockedLabel: 'Blocked',
  rejectedLabel: 'Request rejected',
  cancelledLabel: 'Request cancelled',
  revokedLabel: 'Connection ended',
  approve: 'Approve',
  reject: 'Reject',
  rejectTitle: 'Reject request?',
  rejectMsg: 'This person will not be added to your connections.',
  cancelRequest: 'Cancel request',
  cancelRequestTitle: 'Cancel request?',
  cancelRequestMsg: 'This request is removed. The other person will not see it. You can send a new request later if you get a new link.',
  requestNotPending: 'This request is no longer open.',
  requestExists: 'A request or connection already exists with this person.',
  onlyOwnerRespond: 'Only the person who received the request can approve or reject it.',
  onlyRequesterCancel: 'Only the sender can cancel this request.',
  userBlocked: 'You cannot interact with this person.',
  accountUnavailable: 'This account is not available right now.',
  noConnectionsYet: 'No connections yet',
  noConnectionsHint: 'Each person owns their own profile and voice. Connected people show here after you both agree to connect.',
  addConnectionsForQuickDial: 'Connect with someone to quick dial',
  voiceGranted: 'Voice shared with you',
  voiceNotShared: 'Voice not shared',
  voiceUnavailable: 'Voice not available',
  voiceRequestPending: 'Voice request pending',
  incomingCall: 'Incoming call',
  outgoingCall: 'Outgoing call',
  peerRequestedMyVoice: 'They asked to use your voice.',
  requestFailed: 'Could not complete the action. Try again.',

  connectionDetailsTitle: 'Connection',
  connectionNotFound: 'Connection not found',
  connectionNotFoundMsg: 'This connection may have been removed.',
  voiceAccessSection: 'VOICE ACCESS',
  theirVoiceLabel: 'THEIR VOICE',
  theirVoiceAvailable: 'Their voice is available.',
  theirVoiceUnavailable: 'Their voice is not available right now.',
  theirVoiceGranted: 'They shared their voice with you. You can call them.',
  theirVoiceNotShared: 'They did not share their voice with you.',
  theirVoicePending: 'Voice access requested. Wait for their approval.',
  requestVoice: 'Request voice access',
  requestVoiceHint: 'They must approve the request before you can call.',
  myVoiceLabel: 'MY VOICE',
  myVoiceShared: 'Your voice is shared with this person.',
  myVoiceNotShared: 'Your voice is not shared with this person.',
  shareMyVoice: 'Share my voice',
  stopSharingVoice: 'Stop sharing my voice',
  detailsSection: 'DETAILS',
  contactIdField: 'Contact ID',
  ringtoneField: 'Ringtone',
  aboutCharacterField: 'About Character',
  aboutMeField: 'About Me',
  connectedOn: 'Connected on',
  totalCalls: 'Total calls',
  lastCalled: 'Last called',
  removeConnection: 'Remove connection',
  removeConnectionTitle: 'Remove connection?',
  removeConnectionMsg: 'This ends the connection and stops voice access in both directions.',
  blockPerson: 'Block person',
  blockTitle: 'Block this person?',
  blockMsg: 'Blocking ends the connection and stops all calls and voice access.',
  unblockPerson: 'Unblock person',
  actionFailed: 'Could not complete the action. Try again.',

  newCallTitle: 'New Call',
  whoIsCalling: "WHO'S CALLING",
  setupNoConnections: 'No active connections',
  setupNoConnectionsHint: 'You can call only active connections that shared their voice with you.',
  voiceNeededBadge: 'Voice',
  cannotCallNoGrant: 'You need their voice access to call.',
  cannotCallNoVoice: 'Their voice is not available right now.',
  callErrorPlan: 'Your plan does not include connection calls.',
  callErrorVoiceDenied: 'You need voice access to call this person.',
  callErrorNotActive: 'This connection is not active.',
  callErrorAlreadyActive: 'You already have an active call.',
  callErrorVoiceUnavailable: 'Their voice is not available right now.',
  callErrorGeneric: 'Could not start the call. Try again.',

  callAgain: 'Call Again',
  viewProfile: 'View connection profile',
};

const hi: ConnectionStrings = {
  ...en,
  connectionsTitle: 'कनेक्शन',
  addConnectionTitle: 'कनेक्शन',
  searchConnections: 'कनेक्शन खोजें...',
  requestsSection: 'अनुरोध',
  sentSection: 'भेजे गए अनुरोध',
  activeSection: 'कनेक्शन',
  blockedSection: 'ब्लॉक किए गए',
  incomingRequest: 'आपसे जुड़ना चाहते हैं',
  waitingApproval: 'उनकी स्वीकृति का इंतजार',
  blockedLabel: 'ब्लॉक किया गया',
  rejectedLabel: 'अनुरोध अस्वीकार हुआ',
  cancelledLabel: 'अनुरोध रद्द हुआ',
  revokedLabel: 'कनेक्शन खत्म हुआ',
  approve: 'स्वीकारें',
  reject: 'अस्वीकारें',
  rejectTitle: 'अनुरोध अस्वीकार करें?',
  rejectMsg: 'यह व्यक्ति आपके कनेक्शन में नहीं जुड़ेगा।',
  cancelRequest: 'अनुरोध रद्द करें',
  cancelRequestTitle: 'अनुरोध रद्द करें?',
  cancelRequestMsg: 'यह अनुरोध हट जाएगा। दूसरा व्यक्ति इसे नहीं देखेगा। नया लिंक मिलने पर आप फिर अनुरोध भेज सकते हैं।',
  requestNotPending: 'यह अनुरोध अब खुला नहीं है।',
  requestExists: 'इस व्यक्ति के साथ अनुरोध या कनेक्शन पहले से है।',
  onlyOwnerRespond: 'केवल अनुरोध पाने वाला व्यक्ति इसे स्वीकार या अस्वीकार कर सकता है।',
  onlyRequesterCancel: 'केवल भेजने वाला इन अनुरोध को रद्द कर सकता है।',
  userBlocked: 'आप इस व्यक्ति के साथ नहीं जुड़ सकते।',
  accountUnavailable: 'यह खाता अभी उपलब्ध नहीं है।',
  noConnectionsYet: 'अभी कोई कनेक्शन नहीं',
  noConnectionsHint: 'हर व्यक्ति अपनी प्रोफ़ाइल और आवाज़ का मालिक है। दोनों की सहमति के बाद कनेक्शन यहाँ दिखते हैं।',
  addConnectionsForQuickDial: 'क्विक डायल के लिए किसी से जुड़ें',
  voiceGranted: 'आवाज़ आपके साथ साझा',
  voiceNotShared: 'आवाज़ साझा नहीं',
  voiceUnavailable: 'आवाज़ उपलब्ध नहीं',
  voiceRequestPending: 'आवाज़ अनुरोध लंबित',
  incomingCall: 'आने वाली कॉल',
  outgoingCall: 'जाने वाली कॉल',
  peerRequestedMyVoice: 'उन्होंने आपकी आवाज़ मांगी है।',
  requestFailed: 'कार्रवाई पूरी नहीं हुई। फिर कोशिश करें।',
  connectionDetailsTitle: 'कनेक्शन',
  connectionNotFound: 'कनेक्शन नहीं मिला',
  connectionNotFoundMsg: 'यह कनेक्शन हटाया गया हो सकता है।',
  voiceAccessSection: 'आवाज़ की अनुमति',
  theirVoiceLabel: 'उनकी आवाज़',
  theirVoiceAvailable: 'उनकी आवाज़ उपलब्ध है।',
  theirVoiceUnavailable: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  theirVoiceGranted: 'उन्होंने आपके साथ अपनी आवाज़ साझा की है। आप कॉल कर सकते हैं।',
  theirVoiceNotShared: 'उन्होंने आपके साथ अपनी आवाज़ साझा नहीं की है।',
  theirVoicePending: 'आवाज़ अनुरोध भेजा गया। उनकी स्वीकृति का इंतजार करें।',
  requestVoice: 'आवाज़ की अनुमति मांगें',
  requestVoiceHint: 'कॉल करने से पहले उन्हें अनुरोध स्वीकार करना होगा।',
  myVoiceLabel: 'मेरी आवाज़',
  myVoiceShared: 'आपकी आवाज़ इस व्यक्ति के साथ साझा है।',
  myVoiceNotShared: 'आपकी आवाज़ इस व्यक्ति के साथ साझा नहीं है।',
  shareMyVoice: 'मेरी आवाज़ साझा करें',
  stopSharingVoice: 'आवाज़ साझा करना रोकें',
  detailsSection: 'विवरण',
  contactIdField: 'कॉन्टैक्ट आईडी',
  ringtoneField: 'रिंगटोन',
  aboutCharacterField: 'स्वभाव के बारे में',
  aboutMeField: 'मेरे बारे में',
  connectedOn: 'कनेक्शन की तारीख',
  totalCalls: 'कुल कॉल',
  lastCalled: 'पिछली कॉल',
  removeConnection: 'कनेक्शन हटाएं',
  removeConnectionTitle: 'कनेक्शन हटाएं?',
  removeConnectionMsg: 'इससे कनेक्शन खत्म हो जाता है और दोनों तरफ आवाज़ की अनुमति रुकती है।',
  blockPerson: 'व्यक्ति को ब्लॉक करें',
  blockTitle: 'इस व्यक्ति को ब्लॉक करें?',
  blockMsg: 'ब्लॉक करने से कनेक्शन खत्म हो जाता है, सभी कॉल और आवाज़ की अनुमति रुक जाती है।',
  unblockPerson: 'ब्लॉक हटाएं',
  actionFailed: 'कार्रवाई पूरी नहीं हुई। फिर कोशिश करें।',
  newCallTitle: 'नई कॉल',
  whoIsCalling: 'कौन कॉल कर रहा है',
  setupNoConnections: 'कोई सक्रिय कनेक्शन नहीं',
  setupNoConnectionsHint: 'आप केवल उन सक्रिय कनेक्शन को कॉल कर सकते हैं जिन्होंने अपनी आवाज़ साझा की है।',
  voiceNeededBadge: 'आवाज़',
  cannotCallNoGrant: 'कॉल के लिए उनकी आवाज़ की अनुमति चाहिए।',
  cannotCallNoVoice: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  callErrorPlan: 'आपके प्लान में कनेक्शन कॉल शामिल नहीं है।',
  callErrorVoiceDenied: 'इस व्यक्ति को कॉल करने के लिए आवाज़ की अनुमति चाहिए।',
  callErrorNotActive: 'यह कनेक्शन सक्रिय नहीं है।',
  callErrorAlreadyActive: 'आपकी पहले से एक कॉल चल रही है।',
  callErrorVoiceUnavailable: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  callErrorGeneric: 'कॉल शुरू नहीं हो सकी। फिर कोशिश करें।',
  callAgain: 'फिर कॉल करें',
  viewProfile: 'कनेक्शन प्रोफ़ाइल देखें',
};

const T: Record<LangCode, ConnectionStrings> = {
  en,
  hi,
  te: { ...en },
  ta: { ...en },
  kn: { ...en },
  ml: { ...en },
  zh: { ...en },
  ko: { ...en },
  ja: { ...en },
  fr: { ...en },
  es: { ...en },
  de: { ...en },
};

export function useConnectionStrings(): ConnectionStrings {
  const { lang } = useLang();
  return T[lang] ?? T.en;
}

// Map an RPC error code to a local message.
export function callErrorMessage(code: string | undefined, c: ConnectionStrings): string {
  switch (code) {
    case 'PLAN_REQUIRED':
    case 'CONNECTION_LIMIT_REACHED':
      return c.callErrorPlan;
    case 'VOICE_ACCESS_DENIED':
      return c.callErrorVoiceDenied;
    case 'CONNECTION_NOT_ACTIVE':
    case 'CONNECTION_NOT_FOUND':
      return c.callErrorNotActive;
    case 'CALL_ALREADY_ACTIVE':
      return c.callErrorAlreadyActive;
    case 'VOICE_UNAVAILABLE':
      return c.callErrorVoiceUnavailable;
    default:
      return c.callErrorGeneric;
  }
}

// Map an RPC error code from a connection request action to a local message.
export function connectionActionError(code: string | undefined, c: ConnectionStrings): string {
  switch (code) {
    case 'PLAN_REQUIRED':
    case 'CONNECTION_LIMIT_REACHED':
      return c.callErrorPlan;
    case 'CONNECTION_ALREADY_EXISTS':
      return c.requestExists;
    case 'CONNECTION_NOT_PENDING':
      return c.requestNotPending;
    case 'NOT_CONNECTION_OWNER':
      return c.onlyOwnerRespond;
    case 'NOT_CONNECTION_REQUESTER':
      return c.onlyRequesterCancel;
    case 'USER_BLOCKED':
      return c.userBlocked;
    case 'ACCOUNT_UNAVAILABLE':
      return c.accountUnavailable;
    case 'CONNECTION_NOT_FOUND':
      return c.connectionNotFoundMsg;
    default:
      return c.actionFailed;
  }
}
