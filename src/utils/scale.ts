import { Dimensions, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * Figma design base dimensions (iPhone 14 Pro).
 * Update these to match the design system your team uses.
 */
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

/**
 * Scale a horizontal/width dimension relative to the design base width.
 * Use for widths, paddings, margins, and font sizes when you want
 * them to adapt proportionally across screen widths.
 */
export const scale = (size: number): number =>
  Math.round(PixelRatio.roundToNearestPixel((SCREEN_WIDTH / BASE_WIDTH) * size));

/**
 * Scale a vertical/height dimension relative to the design base height.
 * Use for heights and vertical spacing.
 */
export const verticalScale = (size: number): number =>
  Math.round(PixelRatio.roundToNearestPixel((SCREEN_HEIGHT / BASE_HEIGHT) * size));

/**
 * Moderate scale — a compromise between fixed and fully responsive.
 * `factor` controls how aggressive the scaling is (0 = fixed, 1 = full scale).
 * Default factor 0.5 is a good starting point for font sizes.
 */
export const moderateScale = (size: number, factor = 0.5): number =>
  Math.round(PixelRatio.roundToNearestPixel(size + (scale(size) - size) * factor));

export const screenWidth = SCREEN_WIDTH;
export const screenHeight = SCREEN_HEIGHT;

/** Shorthand aliases */
export const s = scale;
export const vs = verticalScale;
export const ms = moderateScale;
