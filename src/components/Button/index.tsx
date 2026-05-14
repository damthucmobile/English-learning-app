import React, { memo } from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { moderateScale, scale } from '@utils/scale';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  labelStyle?: TextStyle;
  testID?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export const Button = memo(
  ({
    label,
    onPress,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled = false,
    fullWidth = false,
    style,
    labelStyle,
    testID,
  }: ButtonProps) => {
    const { colors, borderRadius } = useTheme();

    const isDisabled = disabled || isLoading;

    const containerStyle: ViewStyle = {
      ...styles.base,
      ...sizeStyles[size],
      borderRadius: borderRadius.md,
      backgroundColor:
        variant === 'primary'
          ? colors.primary
          : variant === 'danger'
            ? colors.error
            : variant === 'secondary'
              ? colors.surfaceSecondary
              : 'transparent',
      borderWidth: variant === 'outline' ? 1.5 : 0,
      borderColor: variant === 'outline' ? colors.primary : undefined,
      opacity: isDisabled ? 0.5 : 1,
      width: fullWidth ? '100%' : undefined,
      alignSelf: fullWidth ? 'stretch' : 'auto',
    };

    const textColor =
      variant === 'primary' || variant === 'danger'
        ? colors.textInverse
        : variant === 'outline' || variant === 'ghost'
          ? colors.primary
          : colors.textPrimary;

    return (
      <TouchableOpacity
        style={[containerStyle, style]}
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.75}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      >
        {isLoading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' ? colors.textInverse : colors.primary}
          />
        ) : (
          <AppText variant="button" style={[{ color: textColor }, labelStyle]} numberOfLines={1}>
            {label}
          </AppText>
        )}
      </TouchableOpacity>
    );
  },
);

Button.displayName = 'Button';

// ---------------------------------------------------------------------------
// Size presets
// ---------------------------------------------------------------------------
const sizeStyles: Record<ButtonSize, ViewStyle> = {
  sm: { paddingVertical: scale(6), paddingHorizontal: scale(12), minHeight: scale(32) },
  md: { paddingVertical: scale(10), paddingHorizontal: scale(20), minHeight: scale(44) },
  lg: { paddingVertical: scale(14), paddingHorizontal: scale(28), minHeight: scale(52) },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  } as ViewStyle,
});

export default Button;
