import { useMemo } from 'react';
import { useLanguageStore } from '@zustand/languageStore';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_LABELS,
  LOCALE_BY_LANGUAGE,
  translations,
  type AppLanguage,
  type TranslationKey,
} from './translations';

type TranslationParams = Record<string, string | number>;

const interpolate = (template: string, params?: TranslationParams) => {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? `{${key}}`));
};

export const useI18n = () => {
  const language = useLanguageStore(state => state.language);
  const setLanguage = useLanguageStore(state => state.setLanguage);

  const dictionary = translations[language] ?? translations[DEFAULT_LANGUAGE];

  const helpers = useMemo(
    () => ({
      t: (key: TranslationKey, params?: TranslationParams) => interpolate(dictionary[key], params),
      getLanguageLabel: (value: AppLanguage) =>
        value === 'vi' ? dictionary.common_languageVietnamese : dictionary.common_languageEnglish,
      getThemeLabel: (value: 'light' | 'dark' | 'system') => {
        if (value === 'light') return dictionary.common_themeLight;
        if (value === 'dark') return dictionary.common_themeDark;
        return dictionary.common_themeSystem;
      },
      locale: LOCALE_BY_LANGUAGE[language],
      availableLanguages: Object.keys(LANGUAGE_LABELS) as AppLanguage[],
    }),
    [dictionary, language],
  );

  return {
    language,
    setLanguage,
    ...helpers,
  };
};
