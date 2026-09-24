import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type LangCode =
  | 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'ml'
  | 'zh' | 'ko' | 'ja' | 'fr' | 'es' | 'de';

const LANG_KEY = 'app_language';

// ─── String definitions ───────────────────────────────────────────────────────
interface Strings {
  // Greetings
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
  // Nav
  home: string;
  contacts: string;
  settings: string;
  back: string;
  // Actions
  call: string;
  cancel: string;
  save: string;
  add: string;
  edit: string;
  delete: string;
  retry: string;
  confirm: string;
  // Search
  searchCalls: string;
  searchContacts: string;
  noResultsFound: string;
  noCallsYet: string;
  noCallsMatching: (q: string) => string;
  callHistoryWillAppear: string;
  startACall: string;
  couldNotLoadHistory: string;
  // Contacts
  noContactsFound: string;
  noContactsYet: string;
  tapToAddContact: string;
  addContact: string;
  noResultsFor: (q: string) => string;
  // Quick dial
  quickDial: string;
  seeAll: string;
  recent: string;
  // Settings
  appLanguage: string;
  callLanguage: string;
  ringtoneTitle: string;
  saveSelection: string;
  // Delete
  deleteContactConfirm: (name: string) => string;
}

// ─── Translations ─────────────────────────────────────────────────────────────
const translations: Record<LangCode, Strings> = {
  en: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Good night',
    home: 'Home',
    contacts: 'Contacts',
    settings: 'Settings',
    back: 'Back',
    call: 'Call',
    cancel: 'Cancel',
    save: 'Save',
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    retry: 'Retry',
    confirm: 'Confirm',
    searchCalls: 'Search calls...',
    searchContacts: 'Search contacts...',
    noResultsFound: 'No results found',
    noCallsYet: 'No calls yet',
    noCallsMatching: (q) => `No calls matching "${q}"`,
    callHistoryWillAppear: 'Your call history will appear here',
    startACall: 'Start a call',
    couldNotLoadHistory: 'Could not load history',
    noContactsFound: 'No contacts found',
    noContactsYet: 'No contacts yet',
    tapToAddContact: 'Tap + to add your first contact',
    addContact: 'Add Contact',
    noResultsFor: (q) => `No results for "${q}"`,
    quickDial: 'Quick Dial',
    seeAll: 'See all',
    recent: 'Recent',
    appLanguage: 'App Language',
    callLanguage: 'Call Language',
    ringtoneTitle: 'Ringtone',
    saveSelection: 'Save Selection',
    deleteContactConfirm: (name) => `Delete ${name}?`,
  },
  hi: {
    morning: 'सुप्रभात',
    afternoon: 'नमस्ते',
    evening: 'शुभ संध्या',
    night: 'शुभ रात्रि',
    home: 'होम',
    contacts: 'संपर्क',
    settings: 'सेटिंग्स',
    back: 'वापस',
    call: 'कॉल',
    cancel: 'रद्द करें',
    save: 'सेव करें',
    add: 'जोड़ें',
    edit: 'संपादित करें',
    delete: 'हटाएं',
    retry: 'पुनः प्रयास',
    confirm: 'पुष्टि करें',
    searchCalls: 'कॉल खोजें...',
    searchContacts: 'संपर्क खोजें...',
    noResultsFound: 'कोई परिणाम नहीं',
    noCallsYet: 'अभी कोई कॉल नहीं',
    noCallsMatching: (q) => `"${q}" से मेल खाती कोई कॉल नहीं`,
    callHistoryWillAppear: 'आपका कॉल इतिहास यहाँ दिखेगा',
    startACall: 'कॉल शुरू करें',
    couldNotLoadHistory: 'इतिहास लोड नहीं हो सका',
    noContactsFound: 'कोई संपर्क नहीं मिला',
    noContactsYet: 'अभी कोई संपर्क नहीं',
    tapToAddContact: 'पहला संपर्क जोड़ने के लिए + दबाएं',
    addContact: 'संपर्क जोड़ें',
    noResultsFor: (q) => `"${q}" के लिए कोई परिणाम नहीं`,
    quickDial: 'त्वरित डायल',
    seeAll: 'सभी देखें',
    recent: 'हाल के',
    appLanguage: 'ऐप भाषा',
    callLanguage: 'कॉल भाषा',
    ringtoneTitle: 'रिंगटोन',
    saveSelection: 'चयन सेव करें',
    deleteContactConfirm: (name) => `${name} को हटाएं?`,
  },
  te: {
    morning: 'శుభోదయం',
    afternoon: 'శుభ మధ్యాహ్నం',
    evening: 'శుభ సాయంత్రం',
    night: 'శుభ రాత్రి',
    home: 'హోమ్',
    contacts: 'పరిచయాలు',
    settings: 'సెట్టింగ్స్',
    back: 'వెనక్కి',
    call: 'కాల్',
    cancel: 'రద్దు చేయి',
    save: 'సేవ్',
    add: 'జోడించు',
    edit: 'సవరించు',
    delete: 'తొలగించు',
    retry: 'మళ్ళీ ప్రయత్నించు',
    confirm: 'నిర్ధారించు',
    searchCalls: 'కాల్స్ వెతకండి...',
    searchContacts: 'పరిచయాలు వెతకండి...',
    noResultsFound: 'ఫలితాలు కనుగొనబడలేదు',
    noCallsYet: 'ఇంకా కాల్స్ లేవు',
    noCallsMatching: (q) => `"${q}" కి సరిపోలే కాల్స్ లేవు`,
    callHistoryWillAppear: 'మీ కాల్ చరిత్ర ఇక్కడ కనిపిస్తుంది',
    startACall: 'కాల్ ప్రారంభించండి',
    couldNotLoadHistory: 'చరిత్ర లోడ్ చేయలేకపోయాం',
    noContactsFound: 'పరిచయాలు కనుగొనబడలేదు',
    noContactsYet: 'ఇంకా పరిచయాలు లేవు',
    tapToAddContact: 'మొదటి పరిచయాన్ని జోడించడానికి + నొక్కండి',
    addContact: 'పరిచయం జోడించు',
    noResultsFor: (q) => `"${q}" కి ఫలితాలు లేవు`,
    quickDial: 'త్వరిత డయల్',
    seeAll: 'అన్నీ చూడు',
    recent: 'ఇటీవలి',
    appLanguage: 'యాప్ భాష',
    callLanguage: 'కాల్ భాష',
    ringtoneTitle: 'రింగ్‌టోన్',
    saveSelection: 'ఎంపిక సేవ్ చేయి',
    deleteContactConfirm: (name) => `${name}ని తొలగించాలా?`,
  },
  ta: {
    morning: 'காலை வணக்கம்',
    afternoon: 'மதிய வணக்கம்',
    evening: 'மாலை வணக்கம்',
    night: 'இரவு வணக்கம்',
    home: 'முகப்பு',
    contacts: 'தொடர்புகள்',
    settings: 'அமைப்புகள்',
    back: 'பின்',
    call: 'அழைப்பு',
    cancel: 'ரத்து செய்',
    save: 'சேமி',
    add: 'சேர்',
    edit: 'திருத்து',
    delete: 'நீக்கு',
    retry: 'மீண்டும் முயற்சி',
    confirm: 'உறுதிப்படுத்து',
    searchCalls: 'அழைப்புகளை தேடு...',
    searchContacts: 'தொடர்புகளை தேடு...',
    noResultsFound: 'முடிவுகள் இல்லை',
    noCallsYet: 'இன்னும் அழைப்புகள் இல்லை',
    noCallsMatching: (q) => `"${q}" பொருந்தும் அழைப்புகள் இல்லை`,
    callHistoryWillAppear: 'உங்கள் அழைப்பு வரலாறு இங்கே தோன்றும்',
    startACall: 'அழைப்பை தொடங்கு',
    couldNotLoadHistory: 'வரலாறை ஏற்ற முடியவில்லை',
    noContactsFound: 'தொடர்புகள் கிடைக்கவில்லை',
    noContactsYet: 'இன்னும் தொடர்புகள் இல்லை',
    tapToAddContact: 'முதல் தொடர்பை சேர்க்க + தட்டவும்',
    addContact: 'தொடர்பு சேர்',
    noResultsFor: (q) => `"${q}" க்கு முடிவுகள் இல்லை`,
    quickDial: 'விரைவு டயல்',
    seeAll: 'அனைத்தும் காண்',
    recent: 'சமீபத்திய',
    appLanguage: 'பயன்பாட்டு மொழி',
    callLanguage: 'அழைப்பு மொழி',
    ringtoneTitle: 'ரிங்டோன்',
    saveSelection: 'தேர்வை சேமி',
    deleteContactConfirm: (name) => `${name}ஐ நீக்கவா?`,
  },
  kn: {
    morning: 'ಶುಭೋದಯ',
    afternoon: 'ಶುಭ ಮಧ್ಯಾಹ್ನ',
    evening: 'ಶುಭ ಸಂಜೆ',
    night: 'ಶುಭ ರಾತ್ರಿ',
    home: 'ಮುಖಪುಟ',
    contacts: 'ಸಂಪರ್ಕಗಳು',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    back: 'ಹಿಂದೆ',
    call: 'ಕರೆ',
    cancel: 'ರದ್ದುಮಾಡು',
    save: 'ಉಳಿಸು',
    add: 'ಸೇರಿಸು',
    edit: 'ಸಂಪಾದಿಸು',
    delete: 'ಅಳಿಸು',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು',
    confirm: 'ದೃಢಪಡಿಸು',
    searchCalls: 'ಕರೆಗಳನ್ನು ಹುಡುಕಿ...',
    searchContacts: 'ಸಂಪರ್ಕಗಳನ್ನು ಹುಡುಕಿ...',
    noResultsFound: 'ಫಲಿತಾಂಶಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noCallsYet: 'ಇನ್ನೂ ಕರೆಗಳಿಲ್ಲ',
    noCallsMatching: (q) => `"${q}" ಹೊಂದಿಕೆಯ ಕರೆಗಳಿಲ್ಲ`,
    callHistoryWillAppear: 'ನಿಮ್ಮ ಕರೆ ಇತಿಹಾಸ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ',
    startACall: 'ಕರೆ ಪ್ರಾರಂಭಿಸಿ',
    couldNotLoadHistory: 'ಇತಿಹಾಸ ಲೋಡ್ ಆಗಲಿಲ್ಲ',
    noContactsFound: 'ಸಂಪರ್ಕಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noContactsYet: 'ಇನ್ನೂ ಸಂಪರ್ಕಗಳಿಲ್ಲ',
    tapToAddContact: 'ಮೊದಲ ಸಂಪರ್ಕ ಸೇರಿಸಲು + ಒತ್ತಿ',
    addContact: 'ಸಂಪರ್ಕ ಸೇರಿಸಿ',
    noResultsFor: (q) => `"${q}" ಗೆ ಫಲಿತಾಂಶಗಳಿಲ್ಲ`,
    quickDial: 'ತ್ವರಿತ ಡಯಲ್',
    seeAll: 'ಎಲ್ಲ ನೋಡಿ',
    recent: 'ಇತ್ತೀಚಿನ',
    appLanguage: 'ಅಪ್ಲಿಕೇಶನ್ ಭಾಷೆ',
    callLanguage: 'ಕರೆ ಭಾಷೆ',
    ringtoneTitle: 'ರಿಂಗ್‌ಟೋನ್',
    saveSelection: 'ಆಯ್ಕೆ ಉಳಿಸಿ',
    deleteContactConfirm: (name) => `${name} ಅಳಿಸಬೇಕೆ?`,
  },
  ml: {
    morning: 'സുപ്രഭാതം',
    afternoon: 'ഉച്ചയ്ക്ക് നമസ്കാരം',
    evening: 'സന്ധ്യ നമസ്കാരം',
    night: 'ശുഭ രാത്രി',
    home: 'ഹോം',
    contacts: 'കോൺടാക്ടുകൾ',
    settings: 'ക്രമീകരണങ്ങൾ',
    back: 'തിരികെ',
    call: 'കോൾ',
    cancel: 'റദ്ദാക്കുക',
    save: 'സേവ്',
    add: 'ചേർക്കുക',
    edit: 'എഡിറ്റ്',
    delete: 'ഇല്ലാതാക്കുക',
    retry: 'വീണ്ടും ശ്രമിക്കുക',
    confirm: 'സ്ഥിരീകരിക്കുക',
    searchCalls: 'കോളുകൾ തിരയുക...',
    searchContacts: 'കോൺടാക്ടുകൾ തിരയുക...',
    noResultsFound: 'ഫലങ്ങൾ കണ്ടെത്തിയില്ല',
    noCallsYet: 'ഇതുവരെ കോളുകൾ ഇല്ല',
    noCallsMatching: (q) => `"${q}" ഉള്ള കോളുകൾ ഇല്ല`,
    callHistoryWillAppear: 'നിങ്ങളുടെ കോൾ ചരിത്രം ഇവിടെ കാണിക്കും',
    startACall: 'കോൾ ആരംഭിക്കുക',
    couldNotLoadHistory: 'ചരിത്രം ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല',
    noContactsFound: 'കോൺടാക്ടുകൾ കണ്ടെത്തിയില്ല',
    noContactsYet: 'ഇതുവരെ കോൺടാക്ടുകൾ ഇല്ല',
    tapToAddContact: 'ആദ്യ കോൺടാക്ട് ചേർക്കാൻ + ടാപ്പ് ചെയ്യുക',
    addContact: 'കോൺടാക്ട് ചേർക്കുക',
    noResultsFor: (q) => `"${q}" നായി ഫലങ്ങൾ ഇല്ല`,
    quickDial: 'ദ്രുത ഡയൽ',
    seeAll: 'എല്ലാം കാണുക',
    recent: 'സമീപകാലം',
    appLanguage: 'ആപ്പ് ഭാഷ',
    callLanguage: 'കോൾ ഭാഷ',
    ringtoneTitle: 'റിംഗ്ടോൺ',
    saveSelection: 'തിരഞ്ഞെടുപ്പ് സേവ് ചെയ്യുക',
    deleteContactConfirm: (name) => `${name} ഇല്ലാതാക്കണോ?`,
  },
  zh: {
    morning: '早上好',
    afternoon: '下午好',
    evening: '晚上好',
    night: '晚安',
    home: '首页',
    contacts: '联系人',
    settings: '设置',
    back: '返回',
    call: '通话',
    cancel: '取消',
    save: '保存',
    add: '添加',
    edit: '编辑',
    delete: '删除',
    retry: '重试',
    confirm: '确认',
    searchCalls: '搜索通话...',
    searchContacts: '搜索联系人...',
    noResultsFound: '未找到结果',
    noCallsYet: '暂无通话',
    noCallsMatching: (q) => `未找到与"${q}"匹配的通话`,
    callHistoryWillAppear: '您的通话记录将显示在这里',
    startACall: '开始通话',
    couldNotLoadHistory: '无法加载历史记录',
    noContactsFound: '未找到联系人',
    noContactsYet: '暂无联系人',
    tapToAddContact: '点击+添加您的第一个联系人',
    addContact: '添加联系人',
    noResultsFor: (q) => `"${q}"无结果`,
    quickDial: '快速拨号',
    seeAll: '查看全部',
    recent: '最近',
    appLanguage: '应用语言',
    callLanguage: '通话语言',
    ringtoneTitle: '铃声',
    saveSelection: '保存选择',
    deleteContactConfirm: (name) => `删除${name}？`,
  },
  ko: {
    morning: '좋은 아침',
    afternoon: '안녕하세요',
    evening: '좋은 저녁',
    night: '잘 자요',
    home: '홈',
    contacts: '연락처',
    settings: '설정',
    back: '뒤로',
    call: '전화',
    cancel: '취소',
    save: '저장',
    add: '추가',
    edit: '편집',
    delete: '삭제',
    retry: '다시 시도',
    confirm: '확인',
    searchCalls: '통화 검색...',
    searchContacts: '연락처 검색...',
    noResultsFound: '결과 없음',
    noCallsYet: '아직 통화 없음',
    noCallsMatching: (q) => `"${q}" 일치하는 통화 없음`,
    callHistoryWillAppear: '통화 기록이 여기에 표시됩니다',
    startACall: '통화 시작',
    couldNotLoadHistory: '기록을 불러올 수 없음',
    noContactsFound: '연락처를 찾을 수 없음',
    noContactsYet: '아직 연락처 없음',
    tapToAddContact: '+를 눌러 첫 번째 연락처 추가',
    addContact: '연락처 추가',
    noResultsFor: (q) => `"${q}" 결과 없음`,
    quickDial: '빠른 전화',
    seeAll: '전체 보기',
    recent: '최근',
    appLanguage: '앱 언어',
    callLanguage: '통화 언어',
    ringtoneTitle: '벨소리',
    saveSelection: '선택 저장',
    deleteContactConfirm: (name) => `${name}을(를) 삭제하시겠습니까?`,
  },
  ja: {
    morning: 'おはようございます',
    afternoon: 'こんにちは',
    evening: 'こんばんは',
    night: 'おやすみなさい',
    home: 'ホーム',
    contacts: '連絡先',
    settings: '設定',
    back: '戻る',
    call: '電話',
    cancel: 'キャンセル',
    save: '保存',
    add: '追加',
    edit: '編集',
    delete: '削除',
    retry: '再試行',
    confirm: '確認',
    searchCalls: '通話を検索...',
    searchContacts: '連絡先を検索...',
    noResultsFound: '結果が見つかりません',
    noCallsYet: 'まだ通話はありません',
    noCallsMatching: (q) => `"${q}"に一致する通話はありません`,
    callHistoryWillAppear: '通話履歴がここに表示されます',
    startACall: '通話を開始',
    couldNotLoadHistory: '履歴を読み込めませんでした',
    noContactsFound: '連絡先が見つかりません',
    noContactsYet: 'まだ連絡先はありません',
    tapToAddContact: '+をタップして最初の連絡先を追加',
    addContact: '連絡先を追加',
    noResultsFor: (q) => `"${q}"の結果なし`,
    quickDial: 'クイックダイヤル',
    seeAll: 'すべて見る',
    recent: '最近',
    appLanguage: 'アプリの言語',
    callLanguage: '通話言語',
    ringtoneTitle: '着信音',
    saveSelection: '選択を保存',
    deleteContactConfirm: (name) => `${name}を削除しますか？`,
  },
  fr: {
    morning: 'Bonjour',
    afternoon: 'Bon après-midi',
    evening: 'Bonsoir',
    night: 'Bonne nuit',
    home: 'Accueil',
    contacts: 'Contacts',
    settings: 'Paramètres',
    back: 'Retour',
    call: 'Appel',
    cancel: 'Annuler',
    save: 'Enregistrer',
    add: 'Ajouter',
    edit: 'Modifier',
    delete: 'Supprimer',
    retry: 'Réessayer',
    confirm: 'Confirmer',
    searchCalls: 'Rechercher des appels...',
    searchContacts: 'Rechercher des contacts...',
    noResultsFound: 'Aucun résultat',
    noCallsYet: 'Pas encore d\'appels',
    noCallsMatching: (q) => `Aucun appel correspondant à "${q}"`,
    callHistoryWillAppear: 'Votre historique d\'appels apparaîtra ici',
    startACall: 'Passer un appel',
    couldNotLoadHistory: 'Impossible de charger l\'historique',
    noContactsFound: 'Aucun contact trouvé',
    noContactsYet: 'Pas encore de contacts',
    tapToAddContact: 'Appuyez sur + pour ajouter votre premier contact',
    addContact: 'Ajouter un contact',
    noResultsFor: (q) => `Aucun résultat pour "${q}"`,
    quickDial: 'Composition rapide',
    seeAll: 'Tout voir',
    recent: 'Récent',
    appLanguage: 'Langue de l\'application',
    callLanguage: 'Langue d\'appel',
    ringtoneTitle: 'Sonnerie',
    saveSelection: 'Enregistrer la sélection',
    deleteContactConfirm: (name) => `Supprimer ${name} ?`,
  },
  es: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    night: 'Buenas noches',
    home: 'Inicio',
    contacts: 'Contactos',
    settings: 'Ajustes',
    back: 'Atrás',
    call: 'Llamar',
    cancel: 'Cancelar',
    save: 'Guardar',
    add: 'Añadir',
    edit: 'Editar',
    delete: 'Eliminar',
    retry: 'Reintentar',
    confirm: 'Confirmar',
    searchCalls: 'Buscar llamadas...',
    searchContacts: 'Buscar contactos...',
    noResultsFound: 'Sin resultados',
    noCallsYet: 'Aún no hay llamadas',
    noCallsMatching: (q) => `Sin llamadas que coincidan con "${q}"`,
    callHistoryWillAppear: 'Tu historial de llamadas aparecerá aquí',
    startACall: 'Iniciar una llamada',
    couldNotLoadHistory: 'No se pudo cargar el historial',
    noContactsFound: 'No se encontraron contactos',
    noContactsYet: 'Aún no hay contactos',
    tapToAddContact: 'Toca + para añadir tu primer contacto',
    addContact: 'Añadir contacto',
    noResultsFor: (q) => `Sin resultados para "${q}"`,
    quickDial: 'Marcación rápida',
    seeAll: 'Ver todo',
    recent: 'Reciente',
    appLanguage: 'Idioma de la app',
    callLanguage: 'Idioma de llamada',
    ringtoneTitle: 'Tono de llamada',
    saveSelection: 'Guardar selección',
    deleteContactConfirm: (name) => `¿Eliminar ${name}?`,
  },
  de: {
    morning: 'Guten Morgen',
    afternoon: 'Guten Tag',
    evening: 'Guten Abend',
    night: 'Gute Nacht',
    home: 'Startseite',
    contacts: 'Kontakte',
    settings: 'Einstellungen',
    back: 'Zurück',
    call: 'Anruf',
    cancel: 'Abbrechen',
    save: 'Speichern',
    add: 'Hinzufügen',
    edit: 'Bearbeiten',
    delete: 'Löschen',
    retry: 'Wiederholen',
    confirm: 'Bestätigen',
    searchCalls: 'Anrufe suchen...',
    searchContacts: 'Kontakte suchen...',
    noResultsFound: 'Keine Ergebnisse',
    noCallsYet: 'Noch keine Anrufe',
    noCallsMatching: (q) => `Keine Anrufe für "${q}"`,
    callHistoryWillAppear: 'Ihr Anrufverlauf wird hier angezeigt',
    startACall: 'Anruf starten',
    couldNotLoadHistory: 'Verlauf konnte nicht geladen werden',
    noContactsFound: 'Keine Kontakte gefunden',
    noContactsYet: 'Noch keine Kontakte',
    tapToAddContact: 'Tippen Sie + um Ihren ersten Kontakt hinzuzufügen',
    addContact: 'Kontakt hinzufügen',
    noResultsFor: (q) => `Keine Ergebnisse für "${q}"`,
    quickDial: 'Kurzwahl',
    seeAll: 'Alle anzeigen',
    recent: 'Zuletzt',
    appLanguage: 'App-Sprache',
    callLanguage: 'Anrufsprache',
    ringtoneTitle: 'Klingelton',
    saveSelection: 'Auswahl speichern',
    deleteContactConfirm: (name) => `${name} löschen?`,
  },
};

export const LANGUAGE_NAMES: Record<LangCode, string> = {
  en: 'English',
  hi: 'हिंदी',
  te: 'తెలుగు',
  ta: 'தமிழ்',
  kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം',
  zh: '中文',
  ko: '한국어',
  ja: '日本語',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
};

// ─── Context ──────────────────────────────────────────────────────────────────
interface LocalizationContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: Strings;
}

const LocalizationContext = createContext<LocalizationContextValue>({
  lang: 'en',
  setLang: () => {},
  t: translations.en,
});

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then(saved => {
        if (saved && saved in translations) {
          setLangState(saved as LangCode);
        }
      })
      .catch(() => {
        // AsyncStorage failed — default to English
      })
      .finally(() => {
        setLoaded(true);
      });
  }, []);

  const setLang = async (newLang: LangCode) => {
    setLangState(newLang);
    try {
      await AsyncStorage.setItem(LANG_KEY, newLang);
    } catch {
      // Persist failure is non-fatal
    }
  };

  if (!loaded) return null;

  return (
    <LocalizationContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useStrings(): Strings {
  return useContext(LocalizationContext).t;
}

export function useLang() {
  const { lang, setLang } = useContext(LocalizationContext);
  return { lang, setLang };
}