/**
 * Design-token colour palette.
 * Prefer using theme colours from useTheme() hook rather than importing directly,
 * so dark-mode switching is handled automatically.
 */

const palette = {
  // Brand
  primary50: '#EFF6FF',
  primary100: '#DBEAFE',
  primary200: '#BFDBFE',
  primary300: '#93C5FD',
  primary400: '#60A5FA',
  primary500: '#3B82F6',
  primary600: '#2563EB',
  primary700: '#1D4ED8',
  primary800: '#1E40AF',
  primary900: '#1E3A8A',

  // Neutrals
  white: '#FFFFFF',
  black: '#000000',
  grey50: '#F9FAFB',
  grey100: '#F3F4F6',
  grey200: '#E5E7EB',
  grey300: '#D1D5DB',
  grey400: '#9CA3AF',
  grey500: '#6B7280',
  grey600: '#4B5563',
  grey700: '#374151',
  grey800: '#1F2937',
  grey900: '#111827',

  // Semantics
  success: '#22C55E',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',

  // Transparent
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export const lightColors = {
  // Backgrounds
  background: palette.white,
  backgroundSecondary: palette.grey50,
  surface: palette.white,
  surfaceSecondary: palette.grey100,
  overlay: palette.overlay,

  // Text
  textPrimary: palette.grey900,
  textSecondary: palette.grey600,
  textTertiary: palette.grey400,
  textDisabled: palette.grey300,
  textInverse: palette.white,
  textLink: palette.primary600,

  // Brand
  primary: palette.primary600,
  primaryLight: palette.primary100,
  primaryDark: palette.primary800,

  // Borders
  border: palette.grey200,
  borderFocused: palette.primary500,

  // Semantics
  success: palette.success,
  successLight: palette.successLight,
  warning: palette.warning,
  warningLight: palette.warningLight,
  error: palette.error,
  errorLight: palette.errorLight,
  info: palette.info,
  infoLight: palette.infoLight,

  // Misc
  transparent: palette.transparent,
  white: palette.white,
  black: palette.black,

  // Tab bar
  tabBarActive: palette.primary600,
  tabBarInactive: palette.grey400,
  tabBarBackground: palette.white,
};

export type ThemeColors = { [K in keyof typeof lightColors]: string };

export const darkColors: ThemeColors = {
  // Backgrounds
  background: palette.grey900,
  backgroundSecondary: palette.grey800,
  surface: palette.grey800,
  surfaceSecondary: palette.grey700,
  overlay: palette.overlay,

  // Text
  textPrimary: palette.white,
  textSecondary: palette.grey300,
  textTertiary: palette.grey500,
  textDisabled: palette.grey600,
  textInverse: palette.grey900,
  textLink: palette.primary400,

  // Brand
  primary: palette.primary500,
  primaryLight: palette.primary900,
  primaryDark: palette.primary300,

  // Borders
  border: palette.grey700,
  borderFocused: palette.primary400,

  // Semantics
  success: palette.success,
  successLight: '#14532D',
  warning: palette.warning,
  warningLight: '#451A03',
  error: palette.error,
  errorLight: '#450A0A',
  info: palette.info,
  infoLight: '#1E3A8A',

  // Misc
  transparent: palette.transparent,
  white: palette.white,
  black: palette.black,

  // Tab bar
  tabBarActive: palette.primary400,
  tabBarInactive: palette.grey500,
  tabBarBackground: palette.grey900,
};
