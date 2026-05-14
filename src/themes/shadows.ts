import type { ViewStyle } from 'react-native';
import { Platform } from 'react-native';

/**
 * Cross-platform shadow presets.
 * iOS uses shadow* props; Android uses elevation.
 */

const createShadow = (elevation: number, opacity = 0.15): ViewStyle =>
  Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: elevation / 2 },
      shadowOpacity: opacity,
      shadowRadius: elevation,
    },
    android: { elevation },
  }) ?? {};

export const shadows = {
  none: {},
  xs: createShadow(2, 0.1),
  sm: createShadow(4, 0.12),
  md: createShadow(8, 0.15),
  lg: createShadow(12, 0.18),
  xl: createShadow(20, 0.2),
} as const;
