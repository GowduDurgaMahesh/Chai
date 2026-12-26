import { useLang, LangCode } from './LocalizationContext';

// Strings for safety alerts (Settings entry, alerts list, appeal form and the
// call safety notice). English is the base. Other languages use English unless
// a translation is defined here.

export interface SafetyStrings {
  safetyAlertsTitle: string;
  settingsSub: string;
  alertTitle: string;
  alertBody: string;
  alertCount: (n: number) => string;
  stateIssued: string;
  stateAppealed: string;
  stateUpheld: string;
  stateOverturned: string;
  appeal: string;
  appealTitle: string;
  appealHint: string;
  appealPlaceholder: string;
  submitAppeal: string;
  appealSent: string;
  appealPending: string;
  appealApproved: string;
  appealRejected: string;
  appealNotAllowed: string;
  appealAlreadySubmitted: string;
  appealNotesRequired: string;
  appealFailed: string;
  noAlertsTitle: string;
  noAlertsHint: string;
  loadFailed: string;
  thirdAlertBlocked: string;
  appealInfo: string;
}

const en: SafetyStrings = {
  safetyAlertsTitle: 'Safety Alerts',
  settingsSub: 'Alerts and appeals',
  alertTitle: 'Safety Alert',
  alertBody: 'Chai detected potentially prohibited content during this call.',
  alertCount: (n: number) => `Alert ${n} of 3`,
  stateIssued: 'Active',
  stateAppealed: 'Under review',
  stateUpheld: 'Appeal rejected',
  stateOverturned: 'Appeal approved',
  appeal: 'Appeal',
  appealTitle: 'Appeal this alert',
  appealHint: 'Tell us why this alert is not correct. Do not include private conversation text.',
  appealPlaceholder: 'Write your reason',
  submitAppeal: 'Submit appeal',
  appealSent: 'Your appeal was sent for review.',
  appealPending: 'Appeal under review',
  appealApproved: 'Appeal approved. This alert was removed from your record.',
  appealRejected: 'Appeal rejected. This alert stays on your record.',
  appealNotAllowed: 'You cannot appeal this alert.',
  appealAlreadySubmitted: 'You already submitted an appeal for this alert.',
  appealNotesRequired: 'Write a reason for your appeal.',
  appealFailed: 'Could not send the appeal. Try again.',
  noAlertsTitle: 'No safety alerts',
  noAlertsHint: 'There are no safety alerts on your account.',
  loadFailed: 'Could not load safety alerts.',
  thirdAlertBlocked: 'This is your third alert. Your account is permanently blocked.',
  appealInfo: 'You can appeal alerts 1 and 2. A third alert permanently blocks your account.',
};

const hi: SafetyStrings = {
  safetyAlertsTitle: 'सुरक्षा अलर्ट',
  settingsSub: 'अलर्ट और अपील',
  alertTitle: 'सुरक्षा अलर्ट',
  alertBody: 'इस कॉल के दौरान Chai को संभावित रूप से प्रतिबंधित सामग्री मिली।',
  alertCount: (n: number) => `अलर्ट ${n} / 3`,
  stateIssued: 'सक्रिय',
  stateAppealed: 'समीक्षा में',
  stateUpheld: 'अपील अस्वीकृत',
  stateOverturned: 'अपील स्वीकृत',
  appeal: 'अपील करें',
  appealTitle: 'इस अलर्ट के खिलाफ अपील करें',
  appealHint: 'बताएं कि यह अलर्ट सही क्यों नहीं है। निजी बातचीत का पाठ शामिल न करें।',
  appealPlaceholder: 'अपना कारण लिखें',
  submitAppeal: 'अपील भेजें',
  appealSent: 'आपकी अपील समीक्षा के लिए भेज दी गई है।',
  appealPending: 'अपील की समीक्षा चल रही है।',
  appealApproved: 'अपील स्वीकृत हुई। यह अलर्ट आपके रिकॉर्ड से हटा दिया गया है।',
  appealRejected: 'अपील अस्वीकृत हुई। यह अलर्ट आपके रिकॉर्ड में रहेगा।',
  appealNotAllowed: 'आप इस अलर्ट के खिलाफ अपील नहीं कर सकते।',
  appealAlreadySubmitted: 'आप इस अलर्ट के लिए अपील पहले ही भेज चुके हैं।',
  appealNotesRequired: 'अपील का कारण लिखें।',
  appealFailed: 'अपील नहीं भेजी जा सकी। फिर कोशिश करें।',
  noAlertsTitle: 'कोई सुरक्षा अलर्ट नहीं',
  noAlertsHint: 'आपके खाते पर कोई सुरक्षा अलर्ट नहीं है।',
  loadFailed: 'सुरक्षा अलर्ट लोड नहीं हो सके।',
  thirdAlertBlocked: 'यह तीसरा अलर्ट है। आपका खाता स्थायी रूप से ब्लॉक कर दिया गया है।',
  appealInfo: 'आप पहले और दूसरे अलर्ट के खिलाफ अपील कर सकते हैं। तीसरे अलर्ट से खाता स्थायी रूप से ब्लॉक हो जाता है।',
};

const T: Record<LangCode, SafetyStrings> = {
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

export function useSafetyStrings(): SafetyStrings {
  const { lang } = useLang();
  return T[lang] ?? T.en;
}
