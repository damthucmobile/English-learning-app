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
import { clearError, setUser } from '@store/slices/authSlice';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { AppInput } from '@components/Input';
import { Loader } from '@components/Loader';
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
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(state => state.auth);
  const passwordRef = useRef<TextInput>(null);

  const { values, errors, handleChange, handleSubmit } = useForm({
    onSubmit: async ({ email, password: _password }) => {
      dispatch(clearError());
      //   await dispatch(loginAsync({ email, password }));
      dispatch(
        setUser({
          id: '123',
          name: 'John Doe',
          email,
        }),
      );
    },
  });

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
            Welcome back
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={{ marginTop: spacing[2] }}>
            Sign in to continue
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
            label="Email"
            value={values.email}
            onChangeText={text => handleChange('email', text)}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            placeholder="you@example.com"
            testID="email-input"
          />

          <AppInput
            ref={passwordRef}
            label="Password"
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
            label="Sign In"
            onPress={handleSubmit}
            isLoading={isLoading}
            fullWidth
            size="lg"
            style={{ marginTop: spacing[2] }}
            testID="login-button"
          />
        </View>
      </ScrollView>

      <Loader visible={isLoading} message="Signing in…" />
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
});

export default LoginScreen;
