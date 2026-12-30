'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'fr' | 'en';

interface LanguageContextType {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (fr: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'fr',
  setLang: () => {},
  t: (fr) => fr,
});

const STORAGE_KEY = 'cashplay_lang';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>('fr');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as AppLanguage | null;
      if (saved === 'fr' || saved === 'en') {
        setLangState(saved);
        document.documentElement.lang = saved;
        return;
      }
      const browserLang = (navigator.language || 'fr').toLowerCase();
      const detected: AppLanguage = browserLang.startsWith('en') ? 'en' : 'fr';
      setLangState(detected);
      document.documentElement.lang = detected;
    } catch {
      // Ignore
    }
  }, []);

  const setLang = (next: AppLanguage) => {
    setLangState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
