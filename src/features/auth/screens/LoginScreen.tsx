import React, { useRef, memo, useState } from 'react';
import { View, StyleSheet, type ViewStyle, type TextInput } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { useAppSelector } from '@hooks/useAppSelector';
import {
  clearError,
  loginAnonymouslyAsync,
  loginAsync,
  loginWithGoogleAsync,
  sendPhoneVerificationCodeAsync,
  verifyPhoneCodeAsync,
} from '@store/slices/authSlice';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { AppInput } from '@components/Input';
import { Loader } from '@components/Loader';
import { AppHeader, Screen } from '@src/components';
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
  const phoneCodeRef = useRef<TextInput>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [phoneStepActive, setPhoneStepActive] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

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

  const handleAnonymousSignIn = async () => {
    dispatch(clearError());
    setPhoneError(null);
    try {
      await dispatch(loginAnonymouslyAsync()).unwrap();
    } catch {
      // Error state is handled in the auth slice.
    }
  };

  const handleSendPhoneCode = async () => {
    if (!phoneNumber.trim()) {
      setPhoneError(t('login_errorPhoneRequired'));
      return;
    }

    dispatch(clearError());
    setPhoneError(null);

    try {
      await dispatch(sendPhoneVerificationCodeAsync(phoneNumber)).unwrap();
      setPhoneStepActive(true);
      phoneCodeRef.current?.focus();
    } catch {
      // Error state is handled in the auth slice.
    }
  };

  const handleVerifyPhoneCode = async () => {
    if (!verificationCode.trim()) {
      setPhoneError(t('login_errorPhoneCodeRequired'));
      return;
    }

    dispatch(clearError());
    setPhoneError(null);

    try {
      await dispatch(verifyPhoneCodeAsync(verificationCode)).unwrap();
    } catch {
      // Error state is handled in the auth slice.
    }
  };

  const handleResetPhoneFlow = () => {
    setPhoneStepActive(false);
    setVerificationCode('');
    setPhoneError(null);
    dispatch(clearError());
  };

  return (
    <>
      <Screen
        scrollable
        edges={['top', 'left', 'right', 'bottom']}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
        contentInsets={{
          top: { mode: 'comfortable', min: verticalScale(40), padding: verticalScale(16) },
          bottom: { mode: 'safe', min: verticalScale(32), padding: verticalScale(16) },
        }}
        keyboardAvoiding
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title={t('login_title')}
          subtitle={t('login_subtitle')}
          containerStyle={styles.header}
          titleVariant="h2"
        />

        {/* Form */}
        <View
          style={[styles.form, { backgroundColor: colors.surface, borderRadius: borderRadius.xl }]}
        >
          {(error || phoneError) && (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.errorLight, borderRadius: borderRadius.md },
              ]}
            >
              <AppText variant="bodySm" color={colors.error}>
                {error ?? phoneError}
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

          <Button
            label={t('login_anonymousSignIn')}
            onPress={handleAnonymousSignIn}
            variant="ghost"
            disabled={isLoading}
            fullWidth
            size="lg"
            style={{ marginTop: spacing[2] }}
            testID="anonymous-login-button"
          />

          <View style={[styles.phoneSection, { marginTop: spacing[4] }]}>
            <AppText variant="label" color={colors.textPrimary} style={styles.phoneSectionTitle}>
              {t('login_phoneSectionTitle')}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.phoneSectionHint}>
              {t('login_phoneSectionHint')}
            </AppText>

            <AppInput
              label={t('login_phoneLabel')}
              value={phoneNumber}
              onChangeText={text => {
                setPhoneNumber(text);
                setPhoneError(null);
              }}
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t('login_phonePlaceholder')}
              testID="phone-input"
            />

            <Button
              label={t(phoneStepActive ? 'login_phoneResendCode' : 'login_phoneSendCode')}
              onPress={handleSendPhoneCode}
              variant="outline"
              disabled={isLoading}
              fullWidth
              size="lg"
              testID="phone-send-code-button"
            />

            {phoneStepActive && (
              <>
                <AppInput
                  ref={phoneCodeRef}
                  label={t('login_phoneCodeLabel')}
                  value={verificationCode}
                  onChangeText={text => {
                    setVerificationCode(text);
                    setPhoneError(null);
                  }}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder={t('login_phoneCodePlaceholder')}
                  testID="phone-code-input"
                />

                <Button
                  label={t('login_phoneVerifyCode')}
                  onPress={handleVerifyPhoneCode}
                  disabled={isLoading}
                  fullWidth
                  size="lg"
                  testID="phone-verify-code-button"
                />

                <Button
                  label={t('login_phoneReset')}
                  onPress={handleResetPhoneFlow}
                  variant="ghost"
                  disabled={isLoading}
                  fullWidth
                  size="md"
                  style={{ marginTop: spacing[2] }}
                  testID="phone-reset-button"
                />
              </>
            )}
          </View>
        </View>
      </Screen>

      <Loader visible={isLoading} message={t('login_signingIn')} />
    </>
  );
});

LoginScreen.displayName = 'LoginScreen';

const styles = StyleSheet.create({
  flex: { flex: 1 } as ViewStyle,
  scroll: {
    flexGrow: 1,
    paddingHorizontal: scale(24),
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
  phoneSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: verticalScale(16),
  } as ViewStyle,
  phoneSectionTitle: {
    marginBottom: verticalScale(4),
  } as ViewStyle,
  phoneSectionHint: {
    marginBottom: verticalScale(12),
  } as ViewStyle,
});

export default LoginScreen;
