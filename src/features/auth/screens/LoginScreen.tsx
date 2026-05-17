import React, { useRef, memo } from 'react';
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  type ViewStyle,
  type TextInput,
} from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { useAppSelector } from '@hooks/useAppSelector';
import { clearError, loginAsync, loginWithGoogleAsync } from '@store/slices/authSlice';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { AppInput } from '@components/Input';
import { Loader } from '@components/Loader';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';
import { useForm } from '@src/features/auth/screens/useLoginForm';

/**
 * LoginScreen
 * - Form validation (email + password)
 * - Dispatches loginAsync thunk
 * - Shows inline error from Redux state
 */
const LoginScreen = memo(() => {
  const { colors, spacing, borderRadius } = useTheme();
  const { t } = useI18n();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(state => state.auth);
  const passwordRef = useRef<TextInput>(null);

  const { values, errors, handleChange, handleSubmit } = useForm({
    onSubmit: async ({ email, password }) => {
      dispatch(clearError());
      try {
        await dispatch(loginAsync({ email, password })).unwrap();
      } catch {
        // Error state is handled in the auth slice.
      }
    },
    t,
  });

  const handleGoogleSignIn = async () => {
    dispatch(clearError());
    try {
      await dispatch(loginWithGoogleAsync()).unwrap();
    } catch {
      // Error state is handled in the auth slice.
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <AppText variant="h2" color={colors.textPrimary}>
            {t('login_title')}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={{ marginTop: spacing[2] }}>
            {t('login_subtitle')}
          </AppText>
        </View>

        {/* Form */}
        <View
          style={[styles.form, { backgroundColor: colors.surface, borderRadius: borderRadius.xl }]}
        >
          {error && (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.errorLight, borderRadius: borderRadius.md },
              ]}
            >
              <AppText variant="bodySm" color={colors.error}>
                {error}
              </AppText>
            </View>
          )}

          <AppInput
            label={t('login_email')}
            value={values.email}
            onChangeText={text => handleChange('email', text)}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            placeholder={t('login_emailPlaceholder')}
            testID="email-input"
          />

          <AppInput
            ref={passwordRef}
            label={t('login_password')}
            value={values.password}
            onChangeText={text => handleChange('password', text)}
            error={errors.password}
            isPassword
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            placeholder="••••••••"
            testID="password-input"
          />

          <Button
            label={t('login_signIn')}
            onPress={handleSubmit}
            isLoading={isLoading}
            fullWidth
            size="lg"
            style={{ marginTop: spacing[2] }}
            testID="login-button"
          />

          <View style={[styles.dividerRow, { marginVertical: spacing[4] }]}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.dividerLabel}>
              {t('login_orContinueWith')}
            </AppText>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            label={t('login_googleSignIn')}
            onPress={handleGoogleSignIn}
            variant="outline"
            disabled={isLoading}
            fullWidth
            size="lg"
            testID="google-login-button"
          />
        </View>
      </ScrollView>

      <Loader visible={isLoading} message={t('login_signingIn')} />
    </KeyboardAvoidingView>
  );
});

LoginScreen.displayName = 'LoginScreen';

const styles = StyleSheet.create({
  flex: { flex: 1 } as ViewStyle,
  scroll: {
    flexGrow: 1,
    paddingHorizontal: scale(24),
    paddingTop: verticalScale(80),
    paddingBottom: verticalScale(40),
  } as ViewStyle,
  header: {
    marginBottom: verticalScale(32),
  } as ViewStyle,
  form: {
    padding: scale(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  } as ViewStyle,
  errorBanner: {
    padding: scale(12),
    marginBottom: scale(12),
  } as ViewStyle,
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  } as ViewStyle,
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  } as ViewStyle,
  dividerLabel: {
    marginHorizontal: scale(12),
  } as ViewStyle,
});

export default LoginScreen;
