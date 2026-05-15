import React, { memo } from 'react';
import { Text as RNText, StyleSheet } from 'react-native';
import type { StyleProp, TextProps as RNTextProps, TextStyle } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import type { textVariants } from '@themes/typography';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type TextVariant = keyof typeof textVariants;

interface AppTextProps extends RNTextProps {
  variant?: TextVariant;
  color?: string;
  align?: 'left' | 'center' | 'right' | 'justify';
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
/**
 * Design-system Text component.
 * Always prefer this over raw <Text> to enforce consistent typography.
 *
 * Usage:
 *   <AppText variant="h3" color={colors.primary}>Title</AppText>
 *   <AppText variant="body">Paragraph copy</AppText>
 */
export const AppText = memo(
  ({ variant = 'body', color, align = 'left', style, children, ...rest }: AppTextProps) => {
    const { colors, textVariants: variants } = useTheme();

    const textStyle: TextStyle = {
      ...variants[variant],
      color: color ?? colors.textPrimary,
      textAlign: align,
    };

    return (
      <RNText style={[textStyle, style]} {...rest}>
        {children}
      </RNText>
    );
  },
);

AppText.displayName = 'AppText';

export default AppText;
