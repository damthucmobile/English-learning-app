import React, { memo } from 'react';
import { View, ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { useAppSelector } from '@hooks/useAppSelector';
import { AppText } from '@components/Text';
import { Button } from '@components/Button';
import { logoutAsync } from '@store/slices/authSlice';
import { useThemeStore } from '@zustand/themeStore';
import { scale, verticalScale } from '@utils/scale';

const ProfileScreen = memo(() => {
  const { colors, spacing, borderRadius, shadows } = useTheme();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  const { colorScheme, setColorScheme } = useThemeStore();

  const handleLogout = () => {
    dispatch(logoutAsync());
  };

  const cycleTheme = () => {
    const next = colorScheme === 'system' ? 'light' : colorScheme === 'light' ? 'dark' : 'system';
    setColorScheme(next);
  };

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar placeholder */}
      <View
        style={[
          styles.avatar,
          { backgroundColor: colors.primaryLight, borderRadius: borderRadius.full },
        ]}
      >
        <AppText variant="h2" color={colors.primary} align="center">
          {user?.name?.charAt(0).toUpperCase() ?? '?'}
        </AppText>
      </View>

      {/* User info */}
      <AppText
        variant="h4"
        align="center"
        color={colors.textPrimary}
        style={{ marginTop: spacing[4] }}
      >
        {user?.name ?? 'Guest'}
      </AppText>
      <AppText variant="body" align="center" color={colors.textSecondary}>
        {user?.email ?? ''}
      </AppText>

      {/* Settings card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius.xl,
            padding: spacing[4],
            marginTop: spacing[8],
            ...shadows.sm,
          },
        ]}
      >
        <AppText variant="label" color={colors.textPrimary} style={{ marginBottom: spacing[3] }}>
          Appearance
        </AppText>
        <Button label={`Theme: ${colorScheme}`} onPress={cycleTheme} variant="outline" fullWidth />
      </View>

      {/* Logout */}
      <Button
        label="Sign Out"
        onPress={handleLogout}
        variant="danger"
        fullWidth
        style={{ marginTop: spacing[6] }}
        testID="logout-button"
      />
    </ScrollView>
  );
});

ProfileScreen.displayName = 'ProfileScreen';

const styles = StyleSheet.create({
  flex: { flex: 1 } as ViewStyle,
  content: {
    paddingHorizontal: scale(24),
    paddingTop: verticalScale(80),
    paddingBottom: verticalScale(40),
    alignItems: 'center',
  } as ViewStyle,
  avatar: {
    width: scale(88),
    height: scale(88),
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  card: {} as ViewStyle,
});

export default ProfileScreen;
