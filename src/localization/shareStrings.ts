import { useLang, LangCode } from './LocalizationContext';
import type { ShareErrorCode } from '../services/share';

// Strings for the Phase 41 Share Contact screens.
// English is the base. Other languages spread English and override what is
// translated, the same way profileStrings.ts and connectionStrings.ts do.

export interface ShareStrings {
  // Entrance
  shareContactTitle: string;
  shareContactRowSub: string;
  shareContactCta: string;

  // What the recipient sees
  whatPeopleSee: string;
  shareNoPhoto: string;
  shareNoCharacter: string;
  shareContactIdLabel: string;

  // Rules
  rulesTitle: string;
  shareRuleExpiry: string;
  shareRuleProfile: string;
  shareRulePrivate: string;
  shareRuleNoVoice: string;
  shareRuleSingle: string;

  // Owner: last link status
  lastLinkTitle: string;
  lastLinkNone: string;
  lastLinkActive: string;
  lastLinkUsed: string;
  lastLinkExpired: string;
  lastLinkRevoked: string;
  lastLinkHidden: string;

  // Owner: create + share
  generateLink: string;
  generateNewLink: string;
  generatingLink: string;
  regenerateTitle: string;
  regenerateMsg: string;
  regenerateConfirm: string;
  linkReadyTitle: string;
  linkExpiresAt: (time: string) => string;
  linkTimeLeft: (time: string) => string;
  linkExpiredNote: string;
  shareLinkBtn: string;
  shareSheetTitle: string;
  shareSheetMessage: string;
  loadFailed: string;

  // Recipient: connect screen
  connectTitle: string;
  connectLoading: string;
  connectSignInTitle: string;
  connectSignInBody: string;
  connectSignInBtn: string;
  connectSignUpBtn: string;
  connectGuestNote: string;
  connectInvalidTitle: string;
  connectInvalidBody: string;
  connectInvalidHint: string;
  connectBackBtn: string;
  connectRequestTitle: string;
  connectAboutLabel: string;
  connectRequestNote: string;
  connectMessageLabel: string;
  connectMessagePlaceholder: string;
  connectSendBtn: string;
  connectSending: string;
  connectNote: string;
  connectSentTitle: string;
  connectSentBody: string;
  connectGoConnections: string;
  connectGoHome: string;

  // Errors
  errorNotFound: string;
  errorExpired: string;
  errorUsed: string;
  errorRevoked: string;
  errorSelf: string;
  errorExists: string;
  errorBlocked: string;
  errorUnavailable: string;
  errorPlan: string;
  errorAuth: string;
  errorGeneric: string;
}

const en: ShareStrings = {
  shareContactTitle: 'Share Contact',
  shareContactRowSub: 'Make a private link that works for 1 hour',
  shareContactCta: 'Share Contact',

  whatPeopleSee: 'What the other person sees',
  shareNoPhoto: 'No photo',
  shareNoCharacter: 'No About Character yet. Add one in Edit Profile so the person knows you.',
  shareContactIdLabel: 'Contact ID',

  rulesTitle: 'Link rules',
  shareRuleExpiry: 'The link works for 1 hour. After that it stops working.',
  shareRuleProfile: 'Opening the link shows your name, photo, Contact ID and About Character.',
  shareRulePrivate: 'Your About Me, email, personal AI memory and voice are not shown.',
  shareRuleNoVoice: 'The link cannot give voice access. The person must send a request, and you must accept it.',
  shareRuleSingle: 'You can make a new link at any time. A new link cancels your old open link.',

  lastLinkTitle: 'Your last link',
  lastLinkNone: 'You have not made a link yet.',
  lastLinkActive: 'Your last link is active now. It stops 1 hour after it was made.',
  lastLinkUsed: 'Your last link was used. A link works one time only.',
  lastLinkExpired: 'Your last link expired after 1 hour.',
  lastLinkRevoked: 'Your last link was replaced. Only the newest link works.',
  lastLinkHidden: 'For your safety, the full link shows only when you make it. Make a new link to share again.',

  generateLink: 'Generate secure link',
  generateNewLink: 'Generate new link',
  generatingLink: 'Making link…',
  regenerateTitle: 'Make a new link?',
  regenerateMsg: 'Your old open link stops working at once. Anyone who has the old link cannot use it.',
  regenerateConfirm: 'Make new link',
  linkReadyTitle: 'Your link is ready',
  linkExpiresAt: time => `Stops at ${time}.`,
  linkTimeLeft: time => `Time left: ${time}`,
  linkExpiredNote: 'This link expired. Make a new link to share again.',
  shareLinkBtn: 'Share link',
  shareSheetTitle: 'Share Chai contact link',
  shareSheetMessage: 'Let us connect on Chai. Open this link:',
  loadFailed: 'Could not load your share link. Try again.',

  connectTitle: 'Connect on Chai',
  connectLoading: 'Checking link…',
  connectSignInTitle: 'Sign in to continue',
  connectSignInBody: 'Sign in or create an account to see the profile and send a connection request.',
  connectSignInBtn: 'Sign in',
  connectSignUpBtn: 'Create account',
  connectGuestNote: 'The link only starts a connection request. It gives no voice access.',
  connectInvalidTitle: 'This link does not work',
  connectInvalidBody: 'The link is not valid, or it expired, was already used, or was replaced. Ask the person for a new link.',
  connectInvalidHint: 'Chai has no public user search. You can only connect with a link that a person sends you.',
  connectBackBtn: 'Go home',
  connectRequestTitle: 'Send a connection request',
  connectAboutLabel: 'About Character',
  connectRequestNote: 'No voice access is given. A connection starts only after this person accepts your request.',
  connectMessageLabel: 'Add a short message (optional)',
  connectMessagePlaceholder: 'Hi, I am …',
  connectSendBtn: 'Send connection request',
  connectSending: 'Sending…',
  connectNote: 'This link works one time only.',
  connectSentTitle: 'Request sent',
  connectSentBody: 'Your request is on the way. You can see it in Connections. It becomes a connection when the other person accepts.',
  connectGoConnections: 'View Connections',
  connectGoHome: 'Go home',

  errorNotFound: 'This link is not valid. Ask the person for a new link.',
  errorExpired: 'This link expired after 1 hour. Ask the person for a new link.',
  errorUsed: 'This link was already used. A link works one time only. Ask for a new link.',
  errorRevoked: 'This link was replaced by a newer link. Ask the person for the newest link.',
  errorSelf: 'This is your own link. Share it with another person.',
  errorExists: 'You already have a request or connection with this person.',
  errorBlocked: 'You cannot connect with this person.',
  errorUnavailable: 'This account is not available right now.',
  errorPlan: 'This action needs an active plan.',
  errorAuth: 'Sign in to continue.',
  errorGeneric: 'Could not send the request. Try again.',
};

const hi: ShareStrings = {
  ...en,
  shareContactTitle: 'संपर्क साझा करें',
  shareContactRowSub: '1 घंटे तक चलने वाला निजी लिंक बनाएं',
  shareContactCta: 'संपर्क साझा करें',
  whatPeopleSee: 'दूसरा व्यक्ति क्या देखता है',
  shareNoPhoto: 'फ़ोटो नहीं',
  shareNoCharacter: 'अभी स्वभाव नहीं लिखा है। प्रोफ़ाइल संपादित करें और जोड़ें।',
  shareContactIdLabel: 'कॉन्टैक्ट आईडी',
  rulesTitle: 'लिंक के नियम',
  shareRuleExpiry: 'लिंक 1 घंटे तक चलता है। उसके बाद यह काम नहीं करता।',
  shareRuleProfile: 'लिंक खोलने पर आपका नाम, फ़ोटो, कॉन्टैक्ट आईडी और स्वभाव दिखता है।',
  shareRulePrivate: 'आपका "मेरे बारे में", ईमेल, निजी AI मेमोरी और आवाज़ नहीं दिखती।',
  shareRuleNoVoice: 'लिंक से आवाज़ की अनुमति नहीं मिलती। व्यक्ति को अनुरोध भेजना होगा, और आपको स्वीकार करना होगा।',
  shareRuleSingle: 'आप कभी भी नया लिंक बना सकते हैं। नया लिंक पुराने चालू लिंक को बंद कर देता है।',
  lastLinkTitle: 'आपका पिछला लिंक',
  lastLinkNone: 'आपने अभी कोई लिंक नहीं बनाया है।',
  lastLinkActive: 'आपका पिछला लिंक अभी चालू है। बनने के 1 घंटे बाद बंद हो जाएगा।',
  lastLinkUsed: 'आपका पिछला लिंक इस्तेमाल हो गया। लिंक एक ही बार चलता है।',
  lastLinkExpired: 'आपका पिछला लिंक 1 घंटे बाद खत्म हो गया।',
  lastLinkRevoked: 'आपका पिछला लिंक बदल गया। केवल नया लिंक चलता है।',
  lastLinkHidden: 'सुरक्षा के लिए पूरा लिंक केवल बनाते समय दिखता है। दोबारा साझा करने के लिए नया लिंक बनाएं।',
  generateLink: 'सुरक्षित लिंक बनाएं',
  generateNewLink: 'नया लिंक बनाएं',
  generatingLink: 'लिंक बन रहा है…',
  regenerateTitle: 'नया लिंक बनाएं?',
  regenerateMsg: 'पुराना चालू लिंक तुरंत बंद हो जाएगा। पुराने लिंक से कोई नहीं जुड़ सकेगा।',
  regenerateConfirm: 'नया लिंक बनाएं',
  linkReadyTitle: 'आपका लिंक तैयार है',
  linkExpiresAt: time => `${time} पर बंद होगा।`,
  linkTimeLeft: time => `बाकी समय: ${time}`,
  linkExpiredNote: 'यह लिंक खत्म हो गया। दोबारा साझा करने के लिए नया लिंक बनाएं।',
  shareLinkBtn: 'लिंक साझा करें',
  shareSheetTitle: 'Chai संपर्क लिंक साझा करें',
  shareSheetMessage: 'Chai पर जुड़ते हैं। यह लिंक खोलें:',
  loadFailed: 'लिंक लोड नहीं हुआ। फिर कोशिश करें।',
  connectTitle: 'Chai पर जुड़ें',
  connectLoading: 'लिंक जांच रहे हैं…',
  connectSignInTitle: 'जारी रखने के लिए साइन इन करें',
  connectSignInBody: 'प्रोफ़ाइल देखने और अनुरोध भेजने के लिए साइन इन करें या खाता बनाएं।',
  connectSignInBtn: 'साइन इन',
  connectSignUpBtn: 'खाता बनाएं',
  connectGuestNote: 'लिंक केवल कनेक्शन अनुरोध शुरू करता है। इससे आवाज़ की अनुमति नहीं मिलती।',
  connectInvalidTitle: 'यह लिंक काम नहीं करता',
  connectInvalidBody: 'लिंक सही नहीं है, या खत्म हो गया, या इस्तेमाल हो गया, या बदल गया। व्यक्ति से नया लिंक मांगें।',
  connectInvalidHint: 'Chai में सार्वजनिक खोज नहीं है। आप केवल किसी व्यक्ति के भेजे लिंक से जुड़ सकते हैं।',
  connectBackBtn: 'होम पर जाएं',
  connectRequestTitle: 'कनेक्शन अनुरोध भेजें',
  connectAboutLabel: 'स्वभाव',
  connectRequestNote: 'आवाज़ की अनुमति नहीं मिलती। व्यक्ति के स्वीकार करने के बाद ही कनेक्शन बनता है।',
  connectMessageLabel: 'छोटा संदेश जोड़ें (वैकल्पिक)',
  connectMessagePlaceholder: 'नमस्ते, मैं …',
  connectSendBtn: 'कनेक्शन अनुरोध भेजें',
  connectSending: 'भेज रहे हैं…',
  connectNote: 'यह लिंक केवल एक बार चलता है।',
  connectSentTitle: 'अनुरोध भेजा गया',
  connectSentBody: 'आपका अनुरोध भेज दिया गया। इसे कनेक्शन में देखें। दूसरा व्यक्ति स्वीकार करेगा, तब कनेक्शन बनेगा।',
  connectGoConnections: 'कनेक्शन देखें',
  connectGoHome: 'होम पर जाएं',
  errorNotFound: 'यह लिंक सही नहीं है। नया लिंक मांगें।',
  errorExpired: 'यह लिंक 1 घंटे बाद खत्म हो गया। नया लिंक मांगें।',
  errorUsed: 'यह लिंक पहले ही इस्तेमाल हो गया। लिंक एक ही बार चलता है। नया लिंक मांगें।',
  errorRevoked: 'यह लिंक नए लिंक से बदल गया। नवीनतम लिंक मांगें।',
  errorSelf: 'यह आपका अपना लिंक है। इसे किसी दूसरे व्यक्ति को भेजें।',
  errorExists: 'इस व्यक्ति के साथ आपका अनुरोध या कनेक्शन पहले से है।',
  errorBlocked: 'आप इस व्यक्ति से नहीं जुड़ सकते।',
  errorUnavailable: 'यह खाता अभी उपलब्ध नहीं है।',
  errorPlan: 'इसके लिए सक्रिय प्लान चाहिए।',
  errorAuth: 'जारी रखने के लिए साइन इन करें।',
  errorGeneric: 'अनुरोध नहीं भेजा जा सका। फिर कोशिश करें।',
};

const T: Record<LangCode, ShareStrings> = {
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

export function useShareStrings(): ShareStrings {
  const { lang } = useLang();
  return T[lang] ?? T.en;
}

export function shareErrorText(code: ShareErrorCode | string, s: ShareStrings): string {
  switch (code) {
    case 'TOKEN_NOT_FOUND': return s.errorNotFound;
    case 'TOKEN_EXPIRED': return s.errorExpired;
    case 'TOKEN_ALREADY_USED': return s.errorUsed;
    case 'TOKEN_REVOKED': return s.errorRevoked;
    case 'CANNOT_CONNECT_TO_SELF': return s.errorSelf;
    case 'CONNECTION_ALREADY_EXISTS': return s.errorExists;
    case 'USER_BLOCKED': return s.errorBlocked;
    case 'ACCOUNT_UNAVAILABLE': return s.errorUnavailable;
    case 'PLAN_REQUIRED': return s.errorPlan;
    case 'NOT_AUTHENTICATED': return s.errorAuth;
    default: return s.errorGeneric;
  }
}
