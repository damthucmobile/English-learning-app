import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { useThemeStore } from '@zustand/themeStore';
import type { ThemeColors } from '@themes/colors';
import { spacing, borderRadius, shadows, textVariants, fontSizes } from '@themes';

interface UseThemeReturn {
  colors: ThemeColors;
  isDark: boolean;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  shadows: typeof shadows;
  textVariants: typeof textVariants;
  fontSizes: typeof fontSizes;
}

/**
 * The primary theming hook.
 * Reads colors from Zustand (respects user preference + system setting),
 * and exposes all design tokens in one convenient object.
 *
 * Usage:
 *   const { colors, spacing, isDark } = useTheme();
 *   <View style={{ backgroundColor: colors.background, padding: spacing[4] }} />
 */
export const useTheme = (): UseThemeReturn => {
  const systemColorScheme = useColorScheme();
  const { colors, isDark, applySystemScheme } = useThemeStore();

  // Sync the system preference into the Zustand store on first render
  // and whenever the OS theme changes.
  useEffect(() => {
    applySystemScheme(systemColorScheme === 'dark');
  }, [systemColorScheme, applySystemScheme]);

  return { colors, isDark, spacing, borderRadius, shadows, textVariants, fontSizes };
};
