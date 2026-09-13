import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, Strings, LangCode } from './strings';

const LANG_KEY = 'app_language';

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
    AsyncStorage.getItem(LANG_KEY).then(saved => {
      if (saved && saved in translations) {
        setLangState(saved as LangCode);
      }
      setLoaded(true);
    });
  }, []);

  const setLang = useCallback((newLang: LangCode) => {
    setLangState(newLang);
    AsyncStorage.setItem(LANG_KEY, newLang);
  }, []);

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

export function useLang(): { lang: LangCode; setLang: (l: LangCode) => void } {
  const { lang, setLang } = useContext(LocalizationContext);
  return { lang, setLang };
}