import { useLang, LangCode } from './LocalizationContext';

// Strings for the Subscription screen.
// English is the base. Other languages spread English and override what is
// translated, the same way profileStrings.ts and connectionStrings.ts do.

export interface SubscriptionStrings {
  // Header / current plan
  pageTitle: string;
  heroSubtitle: string;
  currentPlanLabel: string;
  statusLabel: string;
  statusActive: string;
  statusPastDue: string;
  statusCancelled: string;
  statusExpired: string;
  statusFree: string;
  renewsOn: (date: string) => string;
  periodEndedOn: (date: string) => string;
  noRenewal: string;
  renewalLabel: string;
  renewalUnknown: string;
  providerLabel: string;
  providerNotConnected: string;
  planIncludesLabel: string;
  contactLimitLabel: string;
  dailyLimitLabel: string;
  extensionRemainingLabel: string;

  // Payment state
  paymentNoticeTitle: string;
  paymentNoticeBody: string;

  // Plans + comparison
  perMonth: string;
  freePrice: string;
  priceNoteFree: string;
  priceNotePaid: string;
  planFreeTagline: string;
  planProTagline: string;
  planPremiumTagline: string;
  badgePopular: string;
  badgeBestValue: string;
  badgeCurrent: string;
  selectPlan: (name: string) => string;
  selectedSummary: (name: string, price: string) => string;
  plansTitle: string;
  compareTitle: string;
  compareSubtitle: string;
  colFeature: string;
  rowContacts: string;
  rowConnectionCalls: string;
  rowDailyMinutes: string;
  rowExtension: (price: number) => string;
  yes: string;
  no: string;
  none: string;
  extensionOnceMonthShort: string;
  extensionAnyTimeShort: string;
  minutesValue: (n: number) => string;
  contactsValue: (n: number) => string;
  contactsNoneValue: string;
  dailyValue: (n: number) => string;
  dailyNoneValue: string;

  // Contact Connection
  contactConnectionTitle: string;
  contactConnectionIntro: string;
  connectionPointVoiceAccess: string;
  connectionPointBothPlans: string;
  connectionPointCounting: string;
  contactConnectionFree: string;
  contactConnectionPro: string;
  contactConnectionPremium: string;

  // AI-call allowances
  aiAllowanceTitle: string;
  aiAllowanceIntro: string;
  aiAllowanceFree: string;
  aiAllowancePro: string;
  aiAllowancePremium: string;
  aiAllowanceReset: string;
  aiAllowanceOrder: string;

  // AI-call extension
  extensionTitle: string;
  extensionHeadline: (price: number, minutes: number) => string;
  extensionBody: string;
  extensionRuleAll: string;
  extensionRulePaid: string;
  extensionRuleFree: string;
  extensionRuleNoExpiry: string;
  extensionRuleAiOnly: string;
  extensionRemaining: string;
  remainingValue: (minutes: number, seconds: number) => string;
  extensionFreeEligible: string;
  extensionFreeUsed: string;
  extensionPaidEligible: string;
  extensionPlanNote: string;
  extensionPendingNote: string;
  extensionBuyBtn: (price: number, minutes: number) => string;
  extensionUsedBtn: string;
  extensionBuyLabel: (price: number, minutes: number) => string;

  // Manage / restore
  manageTitle: string;
  manageSubBtn: string;
  manageSubFree: string;
  manageSubProvider: (provider: string) => string;
  manageSubNotConnected: string;
  restoreBtn: string;
  restoreSub: string;

  // Legal
  legalBySubscribing: string;
  legalTerms: string;
  legalAnd: string;
  legalPrivacy: string;
  legalManageNote: string;

  // Sticky action
  ctaCurrent: string;
  ctaUpgrade: (name: string, price: string) => string;
  ctaSwitch: (name: string) => string;
  ctaDowngradeFree: string;

  // Alerts (no fake payment or plan change)
  alertOk: string;
  alertPaymentTitle: string;
  alertPaymentPlanBody: (name: string) => string;
  alertPaymentDowngradeBody: string;
  alertPaymentExtensionBody: string;
  alertFreeLimitTitle: string;
  alertFreeLimitBody: string;
  alertRestoreTitle: string;
  alertRestoreBody: string;
  alertManageTitle: string;
  alertManageFreeBody: string;
  alertManageNoProviderBody: string;
  alertManageProviderBody: (provider: string) => string;

  loading: string;
}

const en: SubscriptionStrings = {
  pageTitle: 'Subscription',
  heroSubtitle: 'Plans, calling minutes and extensions',
  currentPlanLabel: 'CURRENT PLAN',
  statusLabel: 'Billing status',
  statusActive: 'Active',
  statusPastDue: 'Payment past due',
  statusCancelled: 'Cancelled',
  statusExpired: 'Expired',
  statusFree: 'Free plan — one-time trial',
  renewsOn: date => `Renews on ${date}`,
  periodEndedOn: date => `Ended on ${date}`,
  noRenewal: 'No renewal. The Free plan does not renew.',
  renewalLabel: 'Renewal',
  renewalUnknown: 'No renewal date recorded.',
  providerLabel: 'Payment provider',
  providerNotConnected: 'Not connected yet',
  planIncludesLabel: 'YOUR PLAN INCLUDES',
  contactLimitLabel: 'Connected contacts',
  dailyLimitLabel: 'AI-call minutes per day',
  extensionRemainingLabel: 'Extension minutes left',

  paymentNoticeTitle: 'Payments are not connected yet',
  paymentNoticeBody:
    'You can compare plans here. No payment is taken, and your plan does not change until a payment provider is connected.',

  perMonth: 'per month',
  freePrice: '₹0',
  priceNoteFree: 'forever',
  priceNotePaid: 'billed monthly',
  planFreeTagline: 'Try Chai with a one-time trial',
  planProTagline: 'For regular calling',
  planPremiumTagline: 'For the most calling time',
  badgePopular: 'POPULAR',
  badgeBestValue: 'BEST VALUE',
  badgeCurrent: 'CURRENT',
  selectPlan: name => `Select ${name} plan`,
  selectedSummary: (name, price) => `Selected: ${name} — ${price}/month`,
  plansTitle: 'Choose your plan',
  compareTitle: 'Compare plans',
  compareSubtitle: 'Monthly prices. Daily minutes reset every day.',
  colFeature: 'Feature',
  rowContacts: 'Connected contacts',
  rowConnectionCalls: 'Contact Connection calls',
  rowDailyMinutes: 'AI-call minutes per day',
  rowExtension: price => `₹${price} AI-call extension`,
  yes: 'Yes',
  no: 'No',
  none: '—',
  extensionOnceMonthShort: 'Once a month',
  extensionAnyTimeShort: 'Any time',
  minutesValue: n => `${n} min`,
  contactsValue: n => `${n} connected contacts`,
  contactsNoneValue: 'No connected contacts',
  dailyValue: n => `${n} min per day`,
  dailyNoneValue: 'No daily minutes',

  contactConnectionTitle: 'Contact Connection access',
  contactConnectionIntro:
    'Contact Connection lets you make an AI-generated call to a connected person. Calls currently use a built-in AI voice, not the voice they shared with you.',
  connectionPointVoiceAccess: 'Voice access must be granted before you can call.',
  connectionPointBothPlans: 'Both people need an active Pro or Premium plan.',
  connectionPointCounting:
    'A connected contact counts when an active connection has voice access granted in either direction.',
  contactConnectionFree: '0 connected contacts. Contact Connection calling is not included.',
  contactConnectionPro: 'Up to 10 connected contacts.',
  contactConnectionPremium: 'Up to 15 connected contacts.',

  aiAllowanceTitle: 'AI-call allowances',
  aiAllowanceIntro: 'Daily calling minutes depend on your plan:',
  aiAllowanceFree: 'No daily calling minutes.',
  aiAllowancePro: '15 minutes per day.',
  aiAllowancePremium: '30 minutes per day.',
  aiAllowanceReset: 'Daily minutes reset each day. Unused daily minutes do not carry over.',
  aiAllowanceOrder:
    'Daily plan minutes are used first. Purchased extension minutes cover the time above them.',

  extensionTitle: 'AI-call extension',
  extensionHeadline: (price, minutes) => `₹${price} = ${minutes} additional AI-call minutes`,
  extensionBody: 'Extra AI-call minutes for when your daily plan minutes are used up.',
  extensionRuleAll: 'Available to all users.',
  extensionRulePaid: 'Pro and Premium: buy whenever you need more minutes.',
  extensionRuleFree: 'Free: one extension per calendar month.',
  extensionRuleNoExpiry: 'Purchased minutes do not expire. They stay until used.',
  extensionRuleAiOnly:
    'Applies to AI calls only, including Contact Connection calls.',
  extensionRemaining: 'Minutes left',
  remainingValue: (minutes, seconds) => {
    if (minutes > 0) return seconds > 0 ? `${minutes} min ${seconds} sec` : `${minutes} min`;
    return `${seconds} sec`;
  },
  extensionFreeEligible: 'Free plan: you can buy one extension this month.',
  extensionFreeUsed: 'Free plan: used this month. You can buy again next month.',
  extensionPaidEligible: 'Your plan can buy an extension at any time.',
  extensionPlanNote: 'A Pro or Premium plan is still needed to start Contact Connection calls.',
  extensionPendingNote:
    'A ₹25 order is waiting for payment confirmation. Minutes are added only after payment is confirmed.',
  extensionBuyBtn: (price, minutes) => `Buy ${minutes} minutes — ₹${price}`,
  extensionUsedBtn: 'Used this month',
  extensionBuyLabel: (price, minutes) => `Buy ${minutes} AI-call minutes for ₹${price}`,

  manageTitle: 'Billing & subscription',
  manageSubBtn: 'Manage subscription',
  manageSubFree: 'You are on the Free plan. No paid subscription to manage.',
  manageSubProvider: provider => `Managed by ${provider}`,
  manageSubNotConnected: 'No payment provider is connected yet.',
  restoreBtn: 'Restore purchases',
  restoreSub: 'Check for purchases made with the payment provider.',

  legalBySubscribing: 'By subscribing you agree to our',
  legalTerms: 'Terms',
  legalAnd: 'and',
  legalPrivacy: 'Privacy Policy',
  legalManageNote: 'Payments are not connected yet. No subscription can be purchased, managed, or cancelled in the app.',

  ctaCurrent: 'This is your current plan',
  ctaUpgrade: (name, price) => `Upgrade to ${name} — ${price}/month`,
  ctaSwitch: name => `Switch to ${name} plan`,
  ctaDowngradeFree: 'Switch to Free plan',

  alertOk: 'OK',
  alertPaymentTitle: 'Payment Not Yet Connected',
  alertPaymentPlanBody: name =>
    `Payment is not connected yet. No payment was taken and your plan did not change to ${name}.`,
  alertPaymentDowngradeBody:
    'Payment is not connected yet. No payment was taken and your plan did not change.',
  alertPaymentExtensionBody:
    'Payment is not connected yet. No payment was taken and no AI-call minutes were added.',
  alertFreeLimitTitle: 'Monthly limit reached',
  alertFreeLimitBody:
    'Free users can buy the ₹25 AI-call extension once per month. Try again next month or upgrade to Pro.',
  alertRestoreTitle: 'Restore purchases',
  alertRestoreBody:
    'Purchases can be restored only after a payment provider is connected. No purchase was restored and your plan did not change.',
  alertManageTitle: 'Manage subscription',
  alertManageFreeBody: 'You are on the Free plan. There is no paid subscription to manage.',
  alertManageNoProviderBody:
    'No payment provider is connected yet. There is no subscription to manage.',
  alertManageProviderBody: provider =>
    `Your subscription is managed by ${provider}. Use that provider to manage or cancel it.`,

  loading: 'Loading your plan…',
};

const hi: SubscriptionStrings = {
  ...en,
  pageTitle: 'सदस्यता',
  heroSubtitle: 'योजनाएं, कॉल मिनट और एक्सटेंशन',
  currentPlanLabel: 'वर्तमान योजना',
  statusLabel: 'बिलिंग स्थिति',
  statusActive: 'सक्रिय',
  statusPastDue: 'भुगतान बाकी',
  statusCancelled: 'रद्द',
  statusExpired: 'समाप्त',
  statusFree: 'मुफ़्त योजना — एक बार की ट्रायल',
  renewsOn: date => `${date} को नवीनीकरण`,
  periodEndedOn: date => `${date} को समाप्त`,
  noRenewal: 'कोई नवीनीकरण नहीं। मुफ़्त योजना नवीनीकृत नहीं होती।',
  renewalLabel: 'नवीनीकरण',
  renewalUnknown: 'नवीनीकरण तिथि दर्ज नहीं है।',
  providerLabel: 'भुगतान प्रदाता',
  providerNotConnected: 'अभी जुड़ा नहीं है',
  planIncludesLabel: 'आपकी योजना में शामिल',
  contactLimitLabel: 'जुड़े हुए संपर्क',
  dailyLimitLabel: 'प्रति दिन AI-कॉल मिनट',
  extensionRemainingLabel: 'एक्सटेंशन मिनट शेष',

  paymentNoticeTitle: 'भुगतान अभी जुड़ा नहीं है',
  paymentNoticeBody:
    'आप यहाँ योजनाओं की तुलना कर सकते हैं। भुगतान प्रदाता जुड़ने तक कोई भुगतान नहीं लिया जाता और आपकी योजना नहीं बदलती।',

  perMonth: 'प्रति माह',
  freePrice: '₹0',
  priceNoteFree: 'हमेशा',
  priceNotePaid: 'मासिक बिल',
  planFreeTagline: 'एक बार की ट्रायल के साथ Chai आज़माएं',
  planProTagline: 'नियमित कॉल के लिए',
  planPremiumTagline: 'सबसे ज़्यादा कॉल समय के लिए',
  badgePopular: 'लोकप्रिय',
  badgeBestValue: 'सर्वोत्तम मूल्य',
  badgeCurrent: 'वर्तमान',
  selectPlan: name => `${name} योजना चुनें`,
  selectedSummary: (name, price) => `चुना गया: ${name} — ${price}/माह`,
  plansTitle: 'अपनी योजना चुनें',
  compareTitle: 'योजनाओं की तुलना',
  compareSubtitle: 'मासिक कीमतें। दैनिक मिनट हर दिन रीसेट होते हैं।',
  colFeature: 'सुविधा',
  rowContacts: 'जुड़े हुए संपर्क',
  rowConnectionCalls: 'कॉन्टैक्ट कनेक्शन कॉल',
  rowDailyMinutes: 'प्रति दिन AI-कॉल मिनट',
  rowExtension: price => `₹${price} AI-कॉल एक्सटेंशन`,
  yes: 'हाँ',
  no: 'नहीं',
  none: '—',
  extensionOnceMonthShort: 'महीने में एक बार',
  extensionAnyTimeShort: 'कभी भी',
  minutesValue: n => `${n} मिनट`,
  contactsValue: n => `${n} जुड़े हुए संपर्क`,
  contactsNoneValue: 'कोई जुड़ा हुआ संपर्क नहीं',
  dailyValue: n => `प्रति दिन ${n} मिनट`,
  dailyNoneValue: 'कोई दैनिक मिनट नहीं',

  contactConnectionTitle: 'कॉन्टैक्ट कनेक्शन की पहुंच',
  contactConnectionIntro:
    'कॉन्टैक्ट कनेक्शन से आप जुड़े हुए व्यक्ति को AI-जनित कॉल कर सकते हैं। कॉल में बिल्ट-इन AI आवाज़ बोलती है, उनकी साझा की गई आवाज़ नहीं।',
  connectionPointVoiceAccess: 'कॉल करने से पहले आवाज़ की अनुमति मिलनी चाहिए।',
  connectionPointBothPlans: 'दोनों लोगों की सक्रिय Pro या Premium योजना होनी चाहिए।',
  connectionPointCounting:
    'सक्रिय कनेक्शन पर किसी भी दिशा में आवाज़ की अनुमति हो, तो वह जुड़ा हुआ संपर्क गिना जाता है।',
  contactConnectionFree: '0 जुड़े हुए संपर्क। कॉन्टैक्ट कनेक्शन कॉल शामिल नहीं है।',
  contactConnectionPro: 'अधिकतम 10 जुड़े हुए संपर्क।',
  contactConnectionPremium: 'अधिकतम 15 जुड़े हुए संपर्क।',

  aiAllowanceTitle: 'AI-कॉल भत्ता',
  aiAllowanceIntro: 'दैनिक कॉल मिनट आपकी योजना पर निर्भर करते हैं:',
  aiAllowanceFree: 'कोई दैनिक कॉल मिनट नहीं।',
  aiAllowancePro: 'प्रति दिन 15 मिनट।',
  aiAllowancePremium: 'प्रति दिन 30 मिनट।',
  aiAllowanceReset: 'दैनिक मिनट हर दिन रीसेट होते हैं। बचे दैनिक मिनट अगले दिन नहीं जाते।',
  aiAllowanceOrder:
    'पहले दैनिक योजना मिनट इस्तेमाल होते हैं। खरीदे गए एक्सटेंशन मिनट उससे ऊपर का समय पूरा करते हैं।',

  extensionTitle: 'AI-कॉल एक्सटेंशन',
  extensionHeadline: (price, minutes) => `₹${price} = ${minutes} अतिरिक्त AI-कॉल मिनट`,
  extensionBody: 'जब दैनिक योजना मिनट खत्म हो जाएं, तब अतिरिक्त AI-कॉल मिनट।',
  extensionRuleAll: 'सभी उपयोगकर्ताओं के लिए उपलब्ध।',
  extensionRulePaid: 'Pro और Premium: जब भी और मिनट चाहिए, खरीद सकते हैं।',
  extensionRuleFree: 'Free: महीने में एक बार एक्सटेंशन।',
  extensionRuleNoExpiry: 'खरीदे गए मिनट खत्म नहीं होते। इस्तेमाल होने तक रहते हैं।',
  extensionRuleAiOnly:
    'केवल AI कॉल पर लागू होता है। इनमें कॉन्टैक्ट कनेक्शन कॉल भी शामिल हैं।',
  extensionRemaining: 'बचे मिनट',
  remainingValue: (minutes, seconds) => {
    if (minutes > 0) {
      return seconds > 0 ? `${minutes} मिनट ${seconds} सेकंड` : `${minutes} मिनट`;
    }
    return `${seconds} सेकंड`;
  },
  extensionFreeEligible: 'Free योजना: इस महीने एक एक्सटेंशन खरीद सकते हैं।',
  extensionFreeUsed: 'Free योजना: इस महीने इस्तेमाल हो गया। अगले महीने फिर खरीद सकते हैं।',
  extensionPaidEligible: 'आपकी योजना कभी भी एक्सटेंशन खरीद सकती है।',
  extensionPlanNote: 'कॉन्टैक्ट कनेक्शन कॉल शुरू करने के लिए Pro या Premium योजना फिर भी चाहिए।',
  extensionPendingNote:
    '₹25 का एक ऑर्डर भुगतान की पुष्टि का इंतजार कर रहा है। भुगतान की पुष्टि के बाद ही मिनट जुड़ते हैं।',
  extensionBuyBtn: (price, minutes) => `${minutes} मिनट खरीदें — ₹${price}`,
  extensionUsedBtn: 'इस महीने इस्तेमाल हुआ',
  extensionBuyLabel: (price, minutes) => `₹${price} में ${minutes} AI-कॉल मिनट खरीदें`,

  manageTitle: 'बिलिंग और सदस्यता',
  manageSubBtn: 'सदस्यता प्रबंधित करें',
  manageSubFree: 'आप Free योजना पर हैं। प्रबंधित करने के लिए कोई सशुल्क सदस्यता नहीं है।',
  manageSubProvider: provider => `${provider} द्वारा प्रबंधित`,
  manageSubNotConnected: 'भुगतान प्रदाता अभी जुड़ा नहीं है।',
  restoreBtn: 'खरीदारी बहाल करें',
  restoreSub: 'भुगतान प्रदाता से की गई खरीदारी जांचें।',

  legalBySubscribing: 'सदस्यता लेकर आप सहमत होते हैं',
  legalTerms: 'शर्तों',
  legalAnd: 'और',
  legalPrivacy: 'गोपनीयता नीति',
  legalManageNote: 'भुगतान अभी जुड़ा नहीं है। ऐप में कोई सदस्यता खरीदी, प्रबंधित या रद्द नहीं की जा सकती।',

  ctaCurrent: 'यह आपकी वर्तमान योजना है',
  ctaUpgrade: (name, price) => `${name} में अपग्रेड करें — ${price}/माह`,
  ctaSwitch: name => `${name} योजना पर जाएं`,
  ctaDowngradeFree: 'Free योजना पर जाएं',

  alertOk: 'ठीक है',
  alertPaymentTitle: 'भुगतान अभी जुड़ा नहीं है',
  alertPaymentPlanBody: name =>
    `भुगतान अभी जुड़ा नहीं है। कोई भुगतान नहीं लिया गया और आपकी योजना ${name} नहीं बदली।`,
  alertPaymentDowngradeBody:
    'भुगतान अभी जुड़ा नहीं है। कोई भुगतान नहीं लिया गया और आपकी योजना नहीं बदली।',
  alertPaymentExtensionBody:
    'भुगतान अभी जुड़ा नहीं है। कोई भुगतान नहीं लिया गया और कोई AI-कॉल मिनट नहीं जोड़े गए।',
  alertFreeLimitTitle: 'मासिक सीमा पूरी',
  alertFreeLimitBody:
    'Free उपयोगकर्ता ₹25 AI-कॉल एक्सटेंशन महीने में एक बार खरीद सकते हैं। अगले महीने कोशिश करें या Pro में अपग्रेड करें।',
  alertRestoreTitle: 'खरीदारी बहाल करें',
  alertRestoreBody:
    'भुगतान प्रदाता जुड़ने के बाद ही खरीदारी बहाल हो सकती है। कोई खरीदारी बहाल नहीं हुई और आपकी योजना नहीं बदली।',
  alertManageTitle: 'सदस्यता प्रबंधित करें',
  alertManageFreeBody: 'आप Free योजना पर हैं। प्रबंधित करने के लिए कोई सशुल्क सदस्यता नहीं है।',
  alertManageNoProviderBody:
    'भुगतान प्रदाता अभी जुड़ा नहीं है। प्रबंधित करने के लिए कोई सदस्यता नहीं है।',
  alertManageProviderBody: provider =>
    `आपकी सदस्यता ${provider} द्वारा प्रबंधित होती है। प्रबंधित या रद्द करने के लिए वहीं जाएं।`,

  loading: 'आपकी योजना लोड हो रही है…',
};

const T: Record<LangCode, SubscriptionStrings> = {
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

export function useSubscriptionStrings(): SubscriptionStrings {
  const { lang } = useLang();
  return T[lang] ?? T.en;
}
