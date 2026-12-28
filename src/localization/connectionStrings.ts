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
  loadFailedHint: string;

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
  connectionLimitReached: string;
  callErrorVoiceDenied: string;
  callErrorNotActive: string;
  callErrorAlreadyActive: string;
  callErrorVoiceUnavailable: string;
  callErrorBlocked: string;
  callErrorGeneric: string;

  // Calls
  callAgain: string;
  viewProfile: string;

  // New Connections screen
  pendingSection: string;
  incomingSection: string;
  outgoingSection: string;
  connectedPeopleSection: string;
  previousSection: string;
  noIncomingRequests: string;
  noOutgoingRequests: string;
  noConnectedPeople: string;
  noPreviousConnections: string;
  aboutMeLabel: string;
  aboutCharacterLabel: string;
  voiceAvailabilityLabel: string;
  voiceAvailableLabel: string;
  voiceUnavailableLabel: string;
  relationshipStatusLabel: string;
  connectedStatus: string;
  voiceAccessStatusLabel: string;
  theirVoiceShared: string;
  theirVoiceNotSharedLabel: string;
  theirVoicePendingLabel: string;
  theirVoiceUnavailableLabel: string;
  yourVoiceLabel: string;
  yourVoiceSharedLabel: string;
  yourVoiceNotSharedLabel: string;
  theirVoiceRevokedLabel: string;
  theirVoiceRevokedDetails: string;
  yourVoiceRequestedLabel: string;
  yourVoiceRevokedLabel: string;
  yourVoiceUnavailableLabel: string;
  myVoiceUnavailableDetails: string;
  myVoiceRevokedDetails: string;
  approveVoiceRequest: string;
  successVoiceRequested: string;
  successVoiceApproved: string;
  successVoiceRevoked: string;
  moreActions: string;
  viewCallHistory: string;
  viewCallSummaries: string;
  manageVoiceAccess: string;
  revokeConnection: string;
  revokeConnectionTitle: string;
  revokeConnectionMsg: string;
  reportPerson: string;
  reportTitle: string;
  reportHint: string;
  reportCategoryLabel: string;
  reportCategoryInappropriate: string;
  reportCategoryHarassment: string;
  reportCategoryImpersonation: string;
  reportCategoryUnwanted: string;
  reportCategorySpam: string;
  reportCategoryOther: string;
  reportDescriptionLabel: string;
  reportDescriptionPlaceholder: string;
  reportSubmit: string;
  reportSuccess: string;
  reportFailed: string;
  successApproved: string;
  successRejected: string;
  successCancelled: string;
  successRevoked: string;
  successBlocked: string;
  successUnblocked: string;
  previousHint: string;
  callHistoryTitle: string;
  callHistoryEmpty: string;
  callHistoryEmptyHint: string;
  callSummariesTitle: string;
  callSummariesEmpty: string;
  callSummariesEmptyHint: string;
  callSummariesPrivate: string;
  callSummaryFrom: string;
  callSummaryTopics: string;
  callSummaryMood: string;
  hasSummaryBadge: string;
  callStatusInitiated: string;
  callStatusConnecting: string;
  callStatusActive: string;
  callStatusCompleted: string;
  callStatusMissed: string;
  callStatusRejected: string;
  callStatusFailed: string;
  callStatusCancelled: string;
  callVoiceOwnerMe: string;
  callVoiceOwnerThem: string;
  callSafetyBlocked: string;
  callSafetyFlagged: string;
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
  voiceGranted: 'Voice access granted',
  voiceNotShared: 'No voice access',
  voiceUnavailable: 'Voice not available',
  voiceRequestPending: 'Voice request pending',
  incomingCall: 'Incoming call',
  outgoingCall: 'Outgoing call',
  peerRequestedMyVoice: 'They asked for voice access.',
  requestFailed: 'Could not complete the action. Try again.',
  loadFailedHint: 'Check your internet connection and try again.',

  connectionDetailsTitle: 'Connection',
  connectionNotFound: 'Connection not found',
  connectionNotFoundMsg: 'This connection may have been removed.',
  voiceAccessSection: 'VOICE ACCESS',
  theirVoiceLabel: 'THEIR VOICE',
  theirVoiceAvailable: 'Their voice is available.',
  theirVoiceUnavailable: 'Their voice is not available right now.',
  theirVoiceGranted: 'They granted you voice access. You can call them.',
  theirVoiceNotShared: 'They did not grant you voice access.',
  theirVoicePending: 'Voice access requested. Wait for their approval.',
  requestVoice: 'Request voice access',
  requestVoiceHint: 'They must approve the request before you can call.',
  myVoiceLabel: 'MY VOICE',
  myVoiceShared: 'You have granted voice access to this person.',
  myVoiceNotShared: 'You have not granted voice access to this person.',
  shareMyVoice: 'Grant voice access',
  stopSharingVoice: 'Revoke voice access',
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
  setupNoConnectionsHint: 'You can call only active connections that granted you voice access.',
  voiceNeededBadge: 'Voice access',
  cannotCallNoGrant: 'You need their voice access to call.',
  cannotCallNoVoice: 'Their voice is not available right now.',
  callErrorPlan: 'Your plan does not include connection calls.',
  connectionLimitReached: 'You have reached the maximum number of connected contacts for your plan. Remove a connection or upgrade your plan to add more.',
  callErrorVoiceDenied: 'You need voice access to call this person.',
  callErrorNotActive: 'This connection is not active.',
  callErrorAlreadyActive: 'You already have an active call.',
  callErrorVoiceUnavailable: 'Their voice is not available right now.',
  callErrorBlocked: 'You cannot call this person right now.',
  callErrorGeneric: 'Could not start the call. Try again.',

  callAgain: 'Call Again',
  viewProfile: 'View connection profile',

  pendingSection: 'PENDING',
  incomingSection: 'Incoming requests',
  outgoingSection: 'Outgoing requests',
  connectedPeopleSection: 'Connected people',
  previousSection: 'REVOKED / PREVIOUS',
  noIncomingRequests: 'No incoming requests',
  noOutgoingRequests: 'No outgoing requests',
  noConnectedPeople: 'No connected people yet',
  noPreviousConnections: 'No previous connections',
  aboutMeLabel: 'About Me',
  aboutCharacterLabel: 'About Character',
  voiceAvailabilityLabel: 'Voice availability',
  voiceAvailableLabel: 'Voice available',
  voiceUnavailableLabel: 'Voice not available',
  relationshipStatusLabel: 'Relationship status',
  connectedStatus: 'Connected',
  voiceAccessStatusLabel: 'Voice access status',
  theirVoiceShared: 'Access granted',
  theirVoiceNotSharedLabel: 'No access',
  theirVoicePendingLabel: 'Request pending',
  theirVoiceUnavailableLabel: 'Not available',
  yourVoiceLabel: 'YOUR VOICE',
  yourVoiceSharedLabel: 'Access granted',
  yourVoiceNotSharedLabel: 'No access',
  theirVoiceRevokedLabel: 'Access revoked',
  theirVoiceRevokedDetails: 'They revoked your access. Ask again to get new approval.',
  yourVoiceRequestedLabel: 'Approval needed',
  yourVoiceRevokedLabel: 'Access revoked',
  yourVoiceUnavailableLabel: 'Your voice is off',
  myVoiceUnavailableDetails: 'Your voice is off. Turn it on in Settings to grant voice access.',
  myVoiceRevokedDetails: 'Sharing is stopped. They need your approval again.',
  approveVoiceRequest: 'Approve request',
  successVoiceRequested: 'Voice access requested.',
  successVoiceApproved: 'Voice access approved.',
  successVoiceRevoked: 'Voice access revoked.',
  moreActions: 'More actions',
  viewCallHistory: 'View call history',
  viewCallSummaries: 'View call summaries',
  manageVoiceAccess: 'Manage voice access',
  revokeConnection: 'Revoke connection',
  revokeConnectionTitle: 'Revoke connection?',
  revokeConnectionMsg: 'This ends the connection and stops voice access in both directions.',
  reportPerson: 'Report',
  reportTitle: 'Report this person',
  reportHint: 'Your report is private. The other person is not told.',
  reportCategoryLabel: 'Reason',
  reportCategoryInappropriate: 'Inappropriate content',
  reportCategoryHarassment: 'Harassment',
  reportCategoryImpersonation: 'Impersonation',
  reportCategoryUnwanted: 'Unwanted contact',
  reportCategorySpam: 'Spam',
  reportCategoryOther: 'Other',
  reportDescriptionLabel: 'More details (optional)',
  reportDescriptionPlaceholder: 'Tell us what happened...',
  reportSubmit: 'Send report',
  reportSuccess: 'Report sent. Our team will review it.',
  reportFailed: 'Could not send the report. Try again.',
  successApproved: 'Request approved. You are now connected.',
  successRejected: 'Request rejected.',
  successCancelled: 'Request cancelled.',
  successRevoked: 'Connection revoked.',
  successBlocked: 'Person blocked.',
  successUnblocked: 'Person unblocked.',
  previousHint: 'These connections ended. They have no access to your voice.',
  callHistoryTitle: 'Call history',
  callHistoryEmpty: 'No calls yet',
  callHistoryEmptyHint: 'Calls with this person will show here.',
  callSummariesTitle: 'Call summaries',
  callSummariesEmpty: 'No summaries yet',
  callSummariesEmptyHint: 'Summaries show here after a call ends and a summary is made.',
  callSummariesPrivate: 'Only you can read your summaries.',
  callSummaryFrom: 'From call on',
  callSummaryTopics: 'Topics',
  callSummaryMood: 'Mood',
  hasSummaryBadge: 'Summary',
  callStatusInitiated: 'Calling',
  callStatusConnecting: 'Connecting',
  callStatusActive: 'Ongoing',
  callStatusCompleted: 'Completed',
  callStatusMissed: 'Missed call',
  callStatusRejected: 'Call rejected',
  callStatusFailed: 'Call failed',
  callStatusCancelled: 'Call cancelled',
  callVoiceOwnerMe: 'Built-in AI voice',
  callVoiceOwnerThem: 'Built-in AI voice',
  callSafetyBlocked: 'Blocked call',
  callSafetyFlagged: 'Flagged call',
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
  voiceGranted: 'आवाज़ की पहुंच मिली',
  voiceNotShared: 'आवाज़ की पहुंच नहीं',
  voiceUnavailable: 'आवाज़ उपलब्ध नहीं',
  voiceRequestPending: 'आवाज़ अनुरोध लंबित',
  incomingCall: 'आने वाली कॉल',
  outgoingCall: 'जाने वाली कॉल',
  peerRequestedMyVoice: 'उन्होंने आवाज़ की पहुंच मांगी है।',
  requestFailed: 'कार्रवाई पूरी नहीं हुई। फिर कोशिश करें।',
  loadFailedHint: 'अपना इंटरनेट कनेक्शन जांचें और फिर से कोशिश करें।',
  theirVoiceRevokedLabel: 'पहुंच रद्द हुई',
  theirVoiceRevokedDetails: 'उन्होंने आपकी पहुंच रद्द कर दी। फिर मांगें, ताकि नई स्वीकृति मिल सके।',
  yourVoiceRequestedLabel: 'स्वीकृति चाहिए',
  yourVoiceRevokedLabel: 'पहुंच रद्द',
  yourVoiceUnavailableLabel: 'आपकी आवाज़ बंद है',
  myVoiceUnavailableDetails: 'आपकी आवाज़ बंद है। आवाज़ की पहुंच देने के लिए इसे सेटिंग्स में चालू करें।',
  myVoiceRevokedDetails: 'आवाज़ की पहुंच रद्द है। उन्हें आपकी नई स्वीकृति चाहिए।',
  approveVoiceRequest: 'अनुरोध स्वीकारें',
  successVoiceRequested: 'आवाज़ की पहुंच मांगी गई।',
  successVoiceApproved: 'आवाज़ की पहुंच स्वीकार हुई।',
  successVoiceRevoked: 'आवाज़ की पहुंच रद्द हुई।',
  connectionDetailsTitle: 'कनेक्शन',
  connectionNotFound: 'कनेक्शन नहीं मिला',
  connectionNotFoundMsg: 'यह कनेक्शन हटाया गया हो सकता है।',
  voiceAccessSection: 'आवाज़ की अनुमति',
  theirVoiceLabel: 'उनकी आवाज़',
  theirVoiceAvailable: 'उनकी आवाज़ उपलब्ध है।',
  theirVoiceUnavailable: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  theirVoiceGranted: 'उन्होंने आपको आवाज़ की पहुंच दी है। आप कॉल कर सकते हैं।',
  theirVoiceNotShared: 'उन्होंने आपको आवाज़ की पहुंच नहीं दी है।',
  theirVoicePending: 'आवाज़ अनुरोध भेजा गया। उनकी स्वीकृति का इंतजार करें।',
  requestVoice: 'आवाज़ की अनुमति मांगें',
  requestVoiceHint: 'कॉल करने से पहले उन्हें अनुरोध स्वीकार करना होगा।',
  myVoiceLabel: 'मेरी आवाज़',
  myVoiceShared: 'आपने इस व्यक्ति को आवाज़ की पहुंच दी है।',
  myVoiceNotShared: 'आपने इस व्यक्ति को आवाज़ की पहुंच नहीं दी है।',
  shareMyVoice: 'आवाज़ की पहुंच दें',
  stopSharingVoice: 'आवाज़ की पहुंच रद्द करें',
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
  setupNoConnectionsHint: 'आप केवल उन सक्रिय कनेक्शन को कॉल कर सकते हैं जिन्होंने आपको आवाज़ की पहुंच दी है।',
  voiceNeededBadge: 'आवाज़ की पहुंच',
  cannotCallNoGrant: 'कॉल के लिए उनकी आवाज़ की अनुमति चाहिए।',
  cannotCallNoVoice: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  callErrorPlan: 'आपके प्लान में कनेक्शन कॉल शामिल नहीं है।',
  connectionLimitReached: 'आपके प्लान की जुड़े हुए संपर्कों की अधिकतम सीमा पूरी हो गई है। नया संपर्क जोड़ने के लिए कोई कनेक्शन हटाएं या प्लान अपग्रेड करें।',
  callErrorVoiceDenied: 'इस व्यक्ति को कॉल करने के लिए आवाज़ की अनुमति चाहिए।',
  callErrorNotActive: 'यह कनेक्शन सक्रिय नहीं है।',
  callErrorAlreadyActive: 'आपकी पहले से एक कॉल चल रही है।',
  callErrorVoiceUnavailable: 'उनकी आवाज़ अभी उपलब्ध नहीं है।',
  callErrorBlocked: 'आप इस व्यक्ति को अभी कॉल नहीं कर सकते।',
  callErrorGeneric: 'कॉल शुरू नहीं हो सकी। फिर कोशिश करें।',
  callAgain: 'फिर कॉल करें',
  viewProfile: 'कनेक्शन प्रोफ़ाइल देखें',

  pendingSection: 'लंबित',
  incomingSection: 'आए हुए अनुरोध',
  outgoingSection: 'भेजे गए अनुरोध',
  connectedPeopleSection: 'जुड़े हुए लोग',
  previousSection: 'हटाए गए / पुराने',
  noIncomingRequests: 'कोई आया हुआ अनुरोध नहीं',
  noOutgoingRequests: 'कोई भेजा गया अनुरोध नहीं',
  noConnectedPeople: 'अभी कोई जुड़ा हुआ व्यक्ति नहीं',
  noPreviousConnections: 'कोई पुराना कनेक्शन नहीं',
  aboutMeLabel: 'मेरे बारे में',
  aboutCharacterLabel: 'स्वभाव के बारे में',
  voiceAvailabilityLabel: 'आवाज़ की उपलब्धता',
  voiceAvailableLabel: 'आवाज़ उपलब्ध',
  voiceUnavailableLabel: 'आवाज़ उपलब्ध नहीं',
  relationshipStatusLabel: 'रिश्ते की स्थिति',
  connectedStatus: 'जुड़े हुए',
  voiceAccessStatusLabel: 'आवाज़ की अनुमति की स्थिति',
  theirVoiceShared: 'पहुंच मिली',
  theirVoiceNotSharedLabel: 'पहुंच नहीं',
  theirVoicePendingLabel: 'अनुरोध लंबित',
  theirVoiceUnavailableLabel: 'उपलब्ध नहीं',
  yourVoiceLabel: 'आपकी आवाज़',
  yourVoiceSharedLabel: 'पहुंच दी',
  yourVoiceNotSharedLabel: 'पहुंच नहीं',
  moreActions: 'और विकल्प',
  viewCallHistory: 'कॉल इतिहास देखें',
  viewCallSummaries: 'कॉल सारांश देखें',
  manageVoiceAccess: 'आवाज़ की अनुमति प्रबंधित करें',
  revokeConnection: 'कनेक्शन रद्द करें',
  revokeConnectionTitle: 'कनेक्शन रद्द करें?',
  revokeConnectionMsg: 'इससे कनेक्शन खत्म हो जाता है और दोनों तरफ आवाज़ की अनुमति रुकती है।',
  reportPerson: 'रिपोर्ट करें',
  reportTitle: 'इस व्यक्ति की रिपोर्ट करें',
  reportHint: 'आपकी रिपोर्ट निजी है। दूसरे व्यक्ति को इसकी जानकारी नहीं दी जाती।',
  reportCategoryLabel: 'कारण',
  reportCategoryInappropriate: 'अनुचित सामग्री',
  reportCategoryHarassment: 'उत्पीड़न',
  reportCategoryImpersonation: 'किसी और का रूप धारण करना',
  reportCategoryUnwanted: 'अनचाहा संपर्क',
  reportCategorySpam: 'स्पैम',
  reportCategoryOther: 'अन्य',
  reportDescriptionLabel: 'और जानकारी (वैकल्पिक)',
  reportDescriptionPlaceholder: 'बताएं कि क्या हुआ...',
  reportSubmit: 'रिपोर्ट भेजें',
  reportSuccess: 'रिपोर्ट भेज दी गई। हमारी टीम इसे देखेगी।',
  reportFailed: 'रिपोर्ट नहीं भेजी जा सकी। फिर कोशिश करें।',
  successApproved: 'अनुरोध स्वीकार हुआ। अब आप जुड़े हुए हैं।',
  successRejected: 'अनुरोध अस्वीकार हुआ।',
  successCancelled: 'अनुरोध रद्द हुआ।',
  successRevoked: 'कनेक्शन रद्द हुआ।',
  successBlocked: 'व्यक्ति को ब्लॉक किया गया।',
  successUnblocked: 'व्यक्ति का ब्लॉक हटाया गया।',
  previousHint: 'ये कनेक्शन खत्म हो चुके हैं। इनके पास आपकी आवाज़ की अनुमति नहीं है।',
  callHistoryTitle: 'कॉल इतिहास',
  callHistoryEmpty: 'अभी कोई कॉल नहीं',
  callHistoryEmptyHint: 'इस व्यक्ति के साथ कॉल यहाँ दिखेंगी।',
  callSummariesTitle: 'कॉल सारांश',
  callSummariesEmpty: 'अभी कोई सारांश नहीं',
  callSummariesEmptyHint: 'कॉल खत्म होने और सारांश बनने के बाद सारांश यहाँ दिखते हैं।',
  callSummariesPrivate: 'आपके सारांश केवल आप पढ़ सकते हैं।',
  callSummaryFrom: 'कॉल की तारीख',
  callSummaryTopics: 'विषय',
  callSummaryMood: 'मूड',
  hasSummaryBadge: 'सारांश',
  callStatusInitiated: 'कॉल हो रही है',
  callStatusConnecting: 'कनेक्ट हो रही है',
  callStatusActive: 'चल रही है',
  callStatusCompleted: 'पूरी हुई',
  callStatusMissed: 'छूटी कॉल',
  callStatusRejected: 'कॉल अस्वीकार हुई',
  callStatusFailed: 'कॉल विफल',
  callStatusCancelled: 'कॉल रद्द हुई',
  callVoiceOwnerMe: 'बिल्ट-इन AI आवाज़',
  callVoiceOwnerThem: 'बिल्ट-इन AI आवाज़',
  callSafetyBlocked: 'ब्लॉक की गई कॉल',
  callSafetyFlagged: 'फ़्लैग की गई कॉल',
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

export function isUnansweredCallStatus(status: string): boolean {
  return status === 'missed' || status === 'rejected' ||
    status === 'failed' || status === 'cancelled';
}

export function callStatusLabel(status: string, c: ConnectionStrings): string {
  switch (status) {
    case 'initiated': return c.callStatusInitiated;
    case 'connecting': return c.callStatusConnecting;
    case 'active': return c.callStatusActive;
    case 'completed': return c.callStatusCompleted;
    case 'missed': return c.callStatusMissed;
    case 'rejected': return c.callStatusRejected;
    case 'failed': return c.callStatusFailed;
    case 'cancelled': return c.callStatusCancelled;
    default: return c.callStatusCompleted;
  }
}

// Map an RPC error code to a local message.
export function callErrorMessage(code: string | undefined, c: ConnectionStrings): string {
  switch (code) {
    case 'CONNECTION_LIMIT_REACHED':
      return c.connectionLimitReached;
    case 'PLAN_REQUIRED':
    case 'DAILY_LIMIT_REACHED':
      return c.callErrorPlan;
    case 'VOICE_ACCESS_DENIED':
    case 'PERMISSION_NOT_FOUND':
      return c.callErrorVoiceDenied;
    case 'CONNECTION_NOT_ACTIVE':
    case 'CONNECTION_NOT_FOUND':
      return c.callErrorNotActive;
    case 'CALL_ALREADY_ACTIVE':
      return c.callErrorAlreadyActive;
    case 'VOICE_UNAVAILABLE':
    case 'VOICE_DISABLED':
      return c.callErrorVoiceUnavailable;
    case 'USER_BLOCKED':
    case 'SAFETY_RESTRICTED':
    case 'ACCOUNT_UNAVAILABLE':
    case 'NOT_CONNECTION_PARTY':
      return c.callErrorBlocked;
    case 'INVALID_DIRECTION':
      return c.actionFailed;
    default:
      return c.callErrorGeneric;
  }
}

// Map an RPC error code from a connection request action to a local message.
export function connectionActionError(code: string | undefined, c: ConnectionStrings): string {
  switch (code) {
    case 'CONNECTION_LIMIT_REACHED':
      return c.connectionLimitReached;
    case 'PLAN_REQUIRED':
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
