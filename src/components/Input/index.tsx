import React, { memo, useState, forwardRef } from 'react';
import {
  TextInput,
  View,
  TouchableOpacity,
  StyleSheet,
  type TextInputProps,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  isPassword?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
/**
 * Accessible, theme-aware text input.
 * Forwards ref to the underlying TextInput for programmatic focus control.
 *
 * Usage:
 *   <AppInput label="Email" error={errors.email} keyboardType="email-address" />
 *   <AppInput label="Password" isPassword />
 */
export const AppInput = memo(
  forwardRef<TextInput, InputProps>(
    (
      {
        label,
        error,
        hint,
        leftIcon,
        rightIcon,
        containerStyle,
        inputStyle,
        isPassword = false,
        ...rest
      },
      ref,
    ) => {
      const { colors, borderRadius, spacing } = useTheme();
      const { t } = useI18n();
      const [isFocused, setIsFocused] = useState(false);
      const [secureText, setSecureText] = useState(isPassword);

      const borderColor = error ? colors.error : isFocused ? colors.borderFocused : colors.border;

      return (
        <View style={[styles.container, containerStyle]}>
          {label && (
            <AppText
              variant="labelSm"
              style={{ marginBottom: spacing[1], color: colors.textSecondary }}
            >
              {label}
            </AppText>
          )}

          <View
            style={[
              styles.inputContainer,
              {
                borderColor,
                borderRadius: borderRadius.md,
                backgroundColor: colors.surface,
                paddingHorizontal: spacing[3],
              },
            ]}
          >
            {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

            <TextInput
              ref={ref}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  paddingLeft: leftIcon ? spacing[2] : 0,
                  paddingRight: isPassword || rightIcon ? spacing[2] : 0,
                },
                inputStyle,
              ]}
              placeholderTextColor={colors.textTertiary}
              secureTextEntry={secureText}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              accessibilityLabel={label}
              accessibilityHint={hint}
              {...rest}
            />

            {isPassword && (
              <TouchableOpacity
                onPress={() => setSecureText(s => !s)}
                accessibilityLabel={
                  secureText
                    ? t('login_showPasswordAccessibility')
                    : t('login_hidePasswordAccessibility')
                }
              >
                <AppText variant="labelSm" color={colors.primary}>
                  {secureText ? t('login_showPassword') : t('login_hidePassword')}
                </AppText>
              </TouchableOpacity>
            )}

            {rightIcon && !isPassword && <View style={styles.iconRight}>{rightIcon}</View>}
          </View>

          {(error || hint) && (
            <AppText
              variant="caption"
              color={error ? colors.error : colors.textTertiary}
              style={{ marginTop: spacing[1] }}
            >
              {error ?? hint}
            </AppText>
          )}
        </View>
      );
    },
  ),
);

AppInput.displayName = 'AppInput';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    marginBottom: verticalScale(12),
  } as ViewStyle,
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    minHeight: verticalScale(48),
  } as ViewStyle,
  input: {
    flex: 1,
    fontSize: scale(15),
    paddingVertical: verticalScale(10),
  } as TextStyle,
  iconLeft: {
    marginRight: scale(4),
  } as ViewStyle,
  iconRight: {
    marginLeft: scale(4),
  } as ViewStyle,
});

export default AppInput;
