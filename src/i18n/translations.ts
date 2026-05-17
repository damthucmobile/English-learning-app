import { en, vi } from './locales';
import type { AppLanguage, TranslationValue } from './types';

export type { AppLanguage } from './types';

export const DEFAULT_LANGUAGE: AppLanguage = 'vi';

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
};

export const LOCALE_BY_LANGUAGE: Record<AppLanguage, string> = {
  vi: 'vi-VN',
  en: 'en-GB',
};

export const translations = {
  vi,
  en,
} as const satisfies Record<AppLanguage, Record<string, TranslationValue>>;

export type TranslationDictionary = { [K in keyof typeof vi]: string };

export type TranslationKey = keyof typeof translations.vi;
