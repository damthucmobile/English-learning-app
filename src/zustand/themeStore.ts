import { create } from 'zustand/react';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from '@themes/colors';
import type { ThemeColors } from '@themes/colors';

type ColorScheme = 'light' | 'dark' | 'system';

interface ThemeState {
  colorScheme: ColorScheme;
  colors: ThemeColors;
  isDark: boolean;
  /** Toggle between light and dark explicitly, or revert to system. */
  setColorScheme: (scheme: ColorScheme) => void;
  /** Call on mount with the device's current system preference. */
  applySystemScheme: (systemIsDark: boolean) => void;
}

/**
 * Global theme store (Zustand).
 * Persisted to AsyncStorage so the user's preference survives app restarts.
 *
 * Coexists with Redux — Zustand handles UI-only state (theme, loading),
 * Redux handles business/domain state (auth, data).
 */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      colorScheme: 'system',
      colors: lightColors,
      isDark: false,

      setColorScheme: (scheme: ColorScheme) => {
        // When explicitly setting light/dark, ignore the system preference
        const isDark = scheme === 'dark';
        set({
          colorScheme: scheme,
          isDark: scheme === 'system' ? get().isDark : isDark,
          colors: scheme === 'system' ? get().colors : isDark ? darkColors : lightColors,
        });
      },

      applySystemScheme: (systemIsDark: boolean) => {
        const { colorScheme } = get();
        if (colorScheme !== 'system') return; // User has overridden the system setting
        set({
          isDark: systemIsDark,
          colors: systemIsDark ? darkColors : lightColors,
        });
      },
    }),
    {
      name: 'theme-store',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist the user's explicit choice, not derived state
      partialize: state => ({ colorScheme: state.colorScheme }),
    },
  ),
);
