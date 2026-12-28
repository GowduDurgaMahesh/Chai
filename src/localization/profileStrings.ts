import { useLang, LangCode } from './LocalizationContext';

// Strings for the Phase 40 profile and own-voice screens.
// English is the base. Other languages spread English and override what is
// translated, the same way strings.ts does. Existing LocalizationContext
// strings stay unchanged and are still used for shared labels.

export interface ProfileStrings {
  // Profile header / common
  myProfile: string;
  myVoice: string;
  profilePhoto: string;
  profilePhotoHint: string;
  changePhoto: string;
  removePhoto: string;
  photoTooLarge: string;
  photoUploadFailed: string;
  photoUpdated: string;
  photoRemoved: string;
  photoPickFailed: string;

  // Identity fields
  nameLabel: string;
  namePlaceholder: string;
  nameRequired: string;
  nameTooLong: string;
  contactIdLabel: string;
  contactIdHint: string;
  contactIdLocked: string;
  emailLabel: string;
  aboutMeLabel: string;
  aboutMePlaceholder: string;
  aboutMeHint: string;
  aboutCharacterLabel: string;
  aboutCharacterPlaceholder: string;
  aboutCharacterHint: string;

  // AI About Me expansion
  aiSectionTitle: string;
  aiToggleLabel: string;
  aiExplain: string;
  aiWriteBtn: string;
  aiWriting: string;
  aiDraftTitle: string;
  aiDraftNote: string;
  aiUseDraft: string;
  aiDiscardDraft: string;
  aiDraftFailed: string;
  aiRequiresName: string;

  // Voice status (owner view)
  voiceStatusTitle: string;
  voiceStatusNone: string;
  voiceStatusNoneHint: string;
  voiceStatusProcessing: string;
  voiceStatusProcessingHint: string;
  voiceStatusActive: string;
  voiceStatusActiveHint: string;
  voiceStatusDisabled: string;
  voiceStatusDisabledHint: string;
  voiceStatusFailed: string;
  voiceStatusFailedHint: string;
  voiceStatusDeleted: string;
  voiceStatusDeletedHint: string;
  voicePeersHint: string;

  // Voice setup actions
  voiceIntro: string;
  voiceOwnRule: string;
  recordSample: string;
  stopRecording: string;
  recordingHint: string;
  recordingTooShort: string;
  recordingFailed: string;
  micDenied: string;
  uploadSample: string;
  sampleFileHint: string;
  sampleReady: string;
  previewSample: string;
  stopPreview: string;
  previewClonedVoice: string;
  previewFailed: string;
  consentLabel: string;
  consentRequired: string;
  saveVoice: string;
  replaceVoice: string;
  replaceVoiceTitle: string;
  replaceVoiceMsg: string;
  replaceVoiceConfirm: string;
  changeSample: string;

  // Voice actions on a saved voice
  disableVoice: string;
  enableVoice: string;
  disableConfirmTitle: string;
  disableConfirmMsg: string;
  deleteVoice: string;
  deleteVoiceTitle: string;
  deleteVoiceMsg: string;
  deleteVoiceConfirm: string;

  // Feedback
  profileSaved: string;
  voiceSaved: string;
  voiceDeleted: string;
  voiceDisabled: string;
  voiceEnabled: string;
  voiceActionFailed: string;
  savingVoice: string;
  processingNote: string;
  voiceNotAvailable: string;

  // Retired contact voice setup
  contactSetupRetiredTitle: string;
  contactSetupRetiredBody: string;
  openMyVoice: string;
  profileLoadFailed: string;
}

const en: ProfileStrings = {
  myProfile: 'My Profile',
  myVoice: 'My Voice',
  profilePhoto: 'PROFILE PICTURE',
  profilePhotoHint: 'JPG, PNG or WebP. Max 5 MB. Shown on your share link and to active connections.',
  changePhoto: 'Change photo',
  removePhoto: 'Remove photo',
  photoTooLarge: 'Photo is too large.',
  photoUploadFailed: 'Could not upload photo. Try again.',
  photoUpdated: 'Photo updated',
  photoRemoved: 'Photo removed',
  photoPickFailed: 'Could not open the photo. Try again.',

  nameLabel: 'NAME',
  namePlaceholder: 'Your name',
  nameRequired: 'Name must be at least 2 characters.',
  nameTooLong: 'Name can have up to 60 characters.',
  contactIdLabel: 'CONTACT ID',
  contactIdHint: 'People see this ID on your share link. It is not used to log in or to find you.',
  contactIdLocked: 'Contact ID cannot be changed.',
  emailLabel: 'EMAIL ADDRESS',
  aboutMeLabel: 'ABOUT ME',
  aboutMePlaceholder: 'Tell people a little about yourself',
  aboutMeHint: 'Shown to people with an active connection. Up to 1000 characters.',
  aboutCharacterLabel: 'ABOUT CHARACTER',
  aboutCharacterPlaceholder: 'How should a call introduce you? For example: warm, calm, a good listener',
  aboutCharacterHint: 'Call-introduction context. Shown only to people with an active connection. Up to 300 characters.',

  aiSectionTitle: 'AI HELP FOR ABOUT ME',
  aiToggleLabel: 'Let AI help me write About Me',
  aiExplain:
    'When you ask for a draft, the AI gets only your name, About Me and About Character. It does not get your private AI memory, your email, your Contact ID or your voice. AI returns a draft. Nothing is saved or published until you use the draft and press Save.',
  aiWriteBtn: 'Write a draft with AI',
  aiWriting: 'Writing…',
  aiDraftTitle: 'AI draft',
  aiDraftNote: 'Review this text. It is not published yet. Use it, edit it if you want, then press Save.',
  aiUseDraft: 'Use this draft',
  aiDiscardDraft: 'Discard',
  aiDraftFailed: 'AI could not write a draft. Try again.',
  aiRequiresName: 'Add your name first.',

  voiceStatusTitle: 'VOICE STATUS',
  voiceStatusNone: 'No voice yet',
  voiceStatusNoneHint: 'Record or upload a sample of your own voice to set it up.',
  voiceStatusProcessing: 'Voice is processing',
  voiceStatusProcessingHint: 'Your sample is being prepared. You cannot use it yet.',
  voiceStatusActive: 'Active',
  voiceStatusActiveHint: 'Your voice is ready. Voice access is available only to connections you grant permission to.',
  voiceStatusDisabled: 'Disabled',
  voiceStatusDisabledHint: 'Your voice is kept, but voice access is off. No call can start or continue while it is off.',
  voiceStatusFailed: 'Setup failed',
  voiceStatusFailedHint: 'The voice was not created. Record or upload a new sample.',
  voiceStatusDeleted: 'Deleted',
  voiceStatusDeletedHint: 'Your voice model is removed. Record or upload a new sample to set up a new voice.',
  voicePeersHint: 'Connected people only see if your voice is available or not. They never see your sample, your status details or your voice ID.',

  voiceIntro: 'Your voice belongs to your profile. Only you can record, upload, preview, replace, disable or delete it.',
  voiceOwnRule: 'Use only your own voice. Do not upload or record another person.',
  recordSample: 'Record sample',
  stopRecording: 'Stop recording',
  recordingHint: 'Speak normally for 30 to 60 seconds.',
  recordingTooShort: 'Record at least 5 seconds.',
  recordingFailed: 'Recording failed. Try again.',
  micDenied: 'Microphone access is needed to record your voice.',
  uploadSample: 'Upload audio file',
  sampleFileHint: 'MP3, M4A, WAV, AAC, OGG or WebM. Max 10 MB.',
  sampleReady: 'Sample ready',
  previewSample: 'Preview sample',
  stopPreview: 'Stop',
  previewClonedVoice: 'Preview my voice',
  previewFailed: 'Could not play the preview.',
  consentLabel: 'I confirm this is my own voice, and I agree that Chai may clone it for my profile.',
  consentRequired: 'Tick the box to confirm the voice is yours.',
  saveVoice: 'Create my voice',
  replaceVoice: 'Replace voice',
  replaceVoiceTitle: 'Replace your voice?',
  replaceVoiceMsg: 'A new sample replaces the current voice. The old voice model is removed after the new one is ready.',
  replaceVoiceConfirm: 'Replace',
  changeSample: 'Choose another sample',

  disableVoice: 'Disable voice',
  enableVoice: 'Re-enable voice',
  disableConfirmTitle: 'Disable your voice?',
  disableConfirmMsg: 'Your voice is kept. Voice access becomes unavailable. Active calls that depend on it end now. You can re-enable it later.',
  deleteVoice: 'Delete voice',
  deleteVoiceTitle: 'Delete your voice?',
  deleteVoiceMsg: 'The voice model and your sample are removed. Connected people lose voice access to you. This cannot be undone.',
  deleteVoiceConfirm: 'Delete',

  profileSaved: 'Profile saved',
  voiceSaved: 'Voice is ready',
  voiceDeleted: 'Voice deleted',
  voiceDisabled: 'Voice disabled',
  voiceEnabled: 'Voice re-enabled',
  voiceActionFailed: 'Voice action failed. Try again.',
  savingVoice: 'Saving…',
  processingNote: 'This can take a few seconds.',
  voiceNotAvailable: 'Voice is not available.',

  contactSetupRetiredTitle: 'Contacts are retired',
  contactSetupRetiredBody:
    'You can no longer add another person as a contact with their voice. Each user owns their own profile and voice. Connected people show in Contacts after you both agree to connect. You choose when to grant voice access.',
  openMyVoice: 'Open My Voice',
  profileLoadFailed: 'Could not load your profile. Try again.',
};

const hi: ProfileStrings = {
  ...en,
  myProfile: 'मेरी प्रोफ़ाइल',
  myVoice: 'मेरी आवाज़',
  profilePhoto: 'प्रोफ़ाइल फ़ोटो',
  profilePhotoHint: 'JPG, PNG या WebP। अधिकतम 5 MB। आपके शेयर लिंक और सक्रिय कनेक्शन पर दिखती है।',
  changePhoto: 'फ़ोटो बदलें',
  removePhoto: 'फ़ोटो हटाएं',
  photoTooLarge: 'फ़ोटो बहुत बड़ी है।',
  photoUploadFailed: 'फ़ोटो अपलोड नहीं हो सकी। फिर कोशिश करें।',
  photoUpdated: 'फ़ोटो अपडेट हुई',
  photoRemoved: 'फ़ोटो हटाई गई',
  photoPickFailed: 'फ़ोटो नहीं खुल सकी। फिर कोशिश करें।',
  nameLabel: 'नाम',
  namePlaceholder: 'आपका नाम',
  nameRequired: 'नाम कम से कम 2 अक्षर का होना चाहिए।',
  nameTooLong: 'नाम अधिकतम 60 अक्षर का हो सकता है।',
  contactIdLabel: 'कॉन्टैक्ट आईडी',
  contactIdHint: 'लोग यह आईडी आपके शेयर लिंक पर देखते हैं। इससे लॉगिन या खोज नहीं होती।',
  contactIdLocked: 'कॉन्टैक्ट आईडी बदली नहीं जा सकती।',
  emailLabel: 'ईमेल पता',
  aboutMeLabel: 'मेरे बारे में',
  aboutMePlaceholder: 'अपने बारे में थोड़ा बताएं',
  aboutMeHint: 'सक्रिय कनेक्शन वाले लोगों को दिखता है। अधिकतम 1000 अक्षर।',
  aboutCharacterLabel: 'स्वभाव के बारे में',
  aboutCharacterPlaceholder: 'कॉल में आपका परिचय कैसा हो? जैसे: गर्मजोशी, शांत, अच्छे श्रोता',
  aboutCharacterHint: 'कॉल परिचय के लिए। केवल सक्रिय कनेक्शन वाले लोगों को दिखता है। अधिकतम 300 अक्षर।',
  aiSectionTitle: 'मेरे बारे में लिखने में AI मदद',
  aiToggleLabel: 'AI से "मेरे बारे में" लिखवाएं',
  aiExplain:
    'ड्राफ्ट मांगने पर AI को केवल आपका नाम, "मेरे बारे में" और "स्वभाव" मिलते हैं। इसे आपकी निजी AI मेमोरी, ईमेल, कॉन्टैक्ट आईडी या आवाज़ नहीं मिलती। AI एक ड्राफ्ट देता है। जब तक आप ड्राफ्ट नहीं चुनते और सेव नहीं दबाते, कुछ सेव या प्रकाशित नहीं होता।',
  aiWriteBtn: 'AI से ड्राफ्ट लिखवाएं',
  aiWriting: 'लिख रहा है…',
  aiDraftTitle: 'AI ड्राफ्ट',
  aiDraftNote: 'इस टेक्स्ट को देखें। यह अभी प्रकाशित नहीं है। इसे चुनें, चाहें तो बदलें, फिर सेव दबाएं।',
  aiUseDraft: 'यह ड्राफ्ट चुनें',
  aiDiscardDraft: 'हटाएं',
  aiDraftFailed: 'AI ड्राफ्ट नहीं लिख सका। फिर कोशिश करें।',
  aiRequiresName: 'पहले अपना नाम जोड़ें।',
  voiceStatusTitle: 'आवाज़ की स्थिति',
  voiceStatusNone: 'अभी कोई आवाज़ नहीं',
  voiceStatusNoneHint: 'सेटअप के लिए अपनी आवाज़ का सैंपल रिकॉर्ड या अपलोड करें।',
  voiceStatusProcessing: 'आवाज़ तैयार हो रही है',
  voiceStatusProcessingHint: 'आपका सैंपल तैयार हो रहा है। अभी उपयोग नहीं कर सकते।',
  voiceStatusActive: 'सक्रिय',
  voiceStatusActiveHint: 'आपकी आवाज़ तैयार है। आवाज़ की पहुंच केवल उन्हीं कनेक्शन को मिलती है जिन्हें आप अनुमति देते हैं।',
  voiceStatusDisabled: 'बंद',
  voiceStatusDisabledHint: 'आवाज़ सुरक्षित है, पर आवाज़ की पहुंच बंद है। जब तक यह बंद है, कोई कॉल शुरू या जारी नहीं रह सकती।',
  voiceStatusFailed: 'सेटअप विफल',
  voiceStatusFailedHint: 'आवाज़ नहीं बनी। नया सैंपल रिकॉर्ड या अपलोड करें।',
  voiceStatusDeleted: 'हटाई गई',
  voiceStatusDeletedHint: 'आवाज़ मॉडल हट गया। नई आवाज़ के लिए नया सैंपल रिकॉर्ड या अपलोड करें।',
  voicePeersHint: 'कनेक्टेड लोग केवल देखते हैं कि आपकी आवाज़ उपलब्ध है या नहीं। वे आपका सैंपल, स्थिति या वॉइस आईडी नहीं देखते।',
  voiceIntro: 'आवाज़ आपकी प्रोफ़ाइल की है। केवल आप इसे रिकॉर्ड, अपलोड, सुन, बदल, बंद या हटा सकते हैं।',
  voiceOwnRule: 'केवल अपनी आवाज़ उपयोग करें। दूसरे व्यक्ति की आवाज़ अपलोड या रिकॉर्ड न करें।',
  recordSample: 'सैंपल रिकॉर्ड करें',
  stopRecording: 'रिकॉर्डिंग रोकें',
  recordingHint: '30 से 60 सेकंड सामान्य रूप से बोलें।',
  recordingTooShort: 'कम से कम 5 सेकंड रिकॉर्ड करें।',
  recordingFailed: 'रिकॉर्डिंग विफल। फिर कोशिश करें।',
  micDenied: 'आवाज़ रिकॉर्ड करने के लिए माइक अनुमति चाहिए।',
  uploadSample: 'ऑडियो फ़ाइल अपलोड करें',
  sampleFileHint: 'MP3, M4A, WAV, AAC, OGG या WebM। अधिकतम 10 MB।',
  sampleReady: 'सैंपल तैयार',
  previewSample: 'सैंपल सुनें',
  stopPreview: 'रोकें',
  previewClonedVoice: 'मेरी आवाज़ सुनें',
  previewFailed: 'प्रीव्यू नहीं चल सका।',
  consentLabel: 'मैं पुष्टि करता/करती हूं कि यह मेरी अपनी आवाज़ है, और मैं Chai को अपनी प्रोफ़ाइल के लिए इसे क्लोन करने की अनुमति देता/देती हूं।',
  consentRequired: 'आवाज़ अपनी है, यह पुष्टि करने के लिए बॉक्स चुनें।',
  saveVoice: 'मेरी आवाज़ बनाएं',
  replaceVoice: 'आवाज़ बदलें',
  replaceVoiceTitle: 'आवाज़ बदलें?',
  replaceVoiceMsg: 'नया सैंपल मौजूदा आवाज़ को बदलता है। नई आवाज़ तैयार होने पर पुराना मॉडल हट जाता है।',
  replaceVoiceConfirm: 'बदलें',
  changeSample: 'दूसरा सैंपल चुनें',
  disableVoice: 'आवाज़ बंद करें',
  enableVoice: 'आवाज़ चालू करें',
  disableConfirmTitle: 'आवाज़ बंद करें?',
  disableConfirmMsg: 'आवाज़ सुरक्षित रहेगी। आवाज़ की पहुंच बंद हो जाती है। इस पर निर्भर चल रही कॉल अभी खत्म होंगी। बाद में चालू कर सकते हैं।',
  deleteVoice: 'आवाज़ हटाएं',
  deleteVoiceTitle: 'आवाज़ हटाएं?',
  deleteVoiceMsg: 'आवाज़ मॉडल और आपका सैंपल हट जाता है। कनेक्टेड लोगों की आपकी आवाज़ तक पहुंच खत्म हो जाती है। इसे वापस नहीं किया जा सकता।',
  deleteVoiceConfirm: 'हटाएं',
  profileSaved: 'प्रोफ़ाइल सेव हुई',
  voiceSaved: 'आवाज़ तैयार है',
  voiceDeleted: 'आवाज़ हटाई गई',
  voiceDisabled: 'आवाज़ बंद की गई',
  voiceEnabled: 'आवाज़ चालू की गई',
  voiceActionFailed: 'कार्रवाई विफल। फिर कोशिश करें।',
  savingVoice: 'सेव हो रहा है…',
  processingNote: 'इसमें कुछ सेकंड लग सकते हैं।',
  voiceNotAvailable: 'आवाज़ उपलब्ध नहीं है।',
  contactSetupRetiredTitle: 'संपर्क सेवा बंद है',
  contactSetupRetiredBody:
    'आप अब किसी दूसरे व्यक्ति को उनकी आवाज़ के साथ संपर्क के रूप में नहीं जोड़ सकते। हर उपयोगकर्ता अपनी प्रोफ़ाइल और आवाज़ का मालिक है। दोनों की सहमति के बाद कनेक्शन संपर्क सूची में दिखते हैं। आवाज़ की पहुंच कब दें, यह आप तय करते हैं।',
  openMyVoice: 'मेरी आवाज़ खोलें',
  profileLoadFailed: 'आपकी प्रोफ़ाइल लोड नहीं हो सकी। फिर कोशिश करें।',
};

const T: Record<LangCode, ProfileStrings> = {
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

export function useProfileStrings(): ProfileStrings {
  const { lang } = useLang();
  return T[lang] ?? T.en;
}
