import { create } from 'zustand/react';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_LANGUAGE, type AppLanguage } from '@src/i18n/translations';

interface LanguageState {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    set => ({
      language: DEFAULT_LANGUAGE,
      setLanguage: language => set({ language }),
    }),
    {
      name: 'language-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
