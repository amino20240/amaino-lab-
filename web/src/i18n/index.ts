import { ar, type TranslationDict } from './ar';
import { en } from './en';
import type { Language } from '@/types';

export const dictionaries: Record<Language, TranslationDict> = {
  ar,
  en,
};

export function getDictionary(lang: Language): TranslationDict {
  return dictionaries[lang] ?? ar;
}
