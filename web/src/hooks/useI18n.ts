import { useEffect } from 'react';
import { getDictionary, type TranslationDict } from '@/i18n';
import { useAppStore } from '@/stores/useAppStore';

export function useI18n(): {
  lang: 'ar' | 'en';
  isAr: boolean;
  t: TranslationDict;
  pick: (arText: string, enText: string) => string;
} {
  const lang = useAppStore((s) => s.profile.lang);
  const darkTheme = useAppStore((s) => s.profile.darkTheme);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    document.body.classList.toggle('light', !darkTheme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', darkTheme ? '#1A0A14' : '#FFF1E8');
    }
  }, [darkTheme]);

  return {
    lang,
    isAr: lang === 'ar',
    t: getDictionary(lang),
    pick: (arText: string, enText: string) => (lang === 'ar' ? arText : enText),
  };
}
