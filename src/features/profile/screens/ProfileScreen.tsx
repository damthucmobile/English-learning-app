import React, { memo, useEffect, useState } from 'react';
import {
  AppState,
  Platform,
  View,
  StyleSheet,
  TouchableOpacity,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { useAppSelector } from '@hooks/useAppSelector';
import { AppText } from '@components/Text';
import { Button } from '@components/Button';
import { Screen, useToast } from '@src/components';
import { logoutAsync } from '@store/slices/authSlice';
import { useI18n } from '@src/i18n';
import { notificationService, type ReminderDeliveryHealth } from '@services/notification';
import { useThemeStore } from '@zustand/themeStore';
import { Logger } from '@utils/logger';
import { scale, verticalScale } from '@utils/scale';

interface PreferenceRowProps {
  title: string;
  description: string;
  value: string;
  onPress: () => void;
  accentColor: string;
  actionLabel: string;
}

const PreferenceRow = ({
  title,
  description,
  value,
  onPress,
  accentColor,
  actionLabel,
}: PreferenceRowProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.preferenceRow,
        {
          backgroundColor: colors.surfaceSecondary,
          borderColor: colors.border,
          borderRadius: borderRadius.xl,
          padding: spacing[4],
        },
      ]}
    >
      <View style={styles.preferenceContent}>
        <View style={[styles.preferenceAccent, { backgroundColor: accentColor }]} />
        <View style={styles.preferenceTextBlock}>
          <AppText variant="label" color={colors.textPrimary}>
            {title}
          </AppText>
          <AppText
            variant="bodySm"
            color={colors.textSecondary}
            style={styles.preferenceDescription}
          >
            {description}
          </AppText>
        </View>
      </View>

      <View style={styles.preferenceActionBlock}>
        <AppText variant="labelSm" color={colors.textSecondary}>
          {value}
        </AppText>
        <View
          style={[
            styles.preferenceAction,
            { backgroundColor: colors.surface, borderRadius: borderRadius.full },
          ]}
        >
          <AppText variant="labelSm" color={accentColor}>
            {actionLabel}
          </AppText>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const ProfileScreen = memo(() => {
  const { colors, spacing, borderRadius, shadows } = useTheme();
  const { language, setLanguage, t, getLanguageLabel, getThemeLabel } = useI18n();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  const { colorScheme, setColorScheme } = useThemeStore();
  const { showToast } = useToast();
  const [reminderHealth, setReminderHealth] = useState<ReminderDeliveryHealth | null>(null);

  const loadReminderHealth = async (): Promise<void> => {
    try {
      const health = await notificationService.getReminderDeliveryHealth();
      setReminderHealth(health);
    } catch (error) {
      Logger.error('Failed to load reminder delivery health', error, 'Profile');
    }
  };

  const handleLogout = () => {
    dispatch(logoutAsync());
  };

  const cycleTheme = () => {
    const next = colorScheme === 'system' ? 'light' : colorScheme === 'light' ? 'dark' : 'system';
    setColorScheme(next);
  };

  const cycleLanguage = () => {
    setLanguage(language === 'vi' ? 'en' : 'vi');
  };

  useEffect(() => {
    let mounted = true;

    const syncReminderHealth = async () => {
      if (!mounted) {
        return;
      }

      await loadReminderHealth();
    };

    syncReminderHealth().catch(error => {
      Logger.error('Reminder health bootstrap failed', error, 'Profile');
    });

    const appStateSubscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState !== 'active') {
        return;
      }

      syncReminderHealth().catch(error => {
        Logger.error('Reminder health refresh failed', error, 'Profile');
      });
    });

    return () => {
      mounted = false;
      appStateSubscription.remove();
    };
  }, []);

  const handleSettingsError = (error: unknown) => {
    Logger.error('Failed to open reminder settings', error, 'Profile');
    showToast({
      tone: 'warning',
      title: t('notification_settingsErrorTitle'),
      message: t('notification_settingsErrorMessage'),
    });
  };

  const openReminderSettings = async (openSettings: () => Promise<void>): Promise<void> => {
    try {
      await openSettings();
      await loadReminderHealth();
    } catch (error) {
      handleSettingsError(error);
    }
  };

  const openNotificationSettings = () => {
    openReminderSettings(() => notificationService.openNotificationSettings()).catch(error => {
      Logger.error('Opening notification settings flow failed', error, 'Profile');
    });
  };

  const openExactAlarmSettings = () => {
    openReminderSettings(() => notificationService.openExactAlarmSettings()).catch(error => {
      Logger.error('Opening exact alarm settings flow failed', error, 'Profile');
    });
  };

  const displayName = user?.name ?? t('profile_guest');
  const displayEmail = user?.email ?? 'guest@basern.app';
  const initialsSource = user?.name?.trim() || user?.email?.trim() || t('profile_guest');
  const initials = initialsSource
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');
  const themeLabel = getThemeLabel(colorScheme);
  const languageLabel = getLanguageLabel(language);
  const notificationsStatus =
    reminderHealth === null
      ? t('profile_notificationChecking')
      : reminderHealth.notificationsEnabled
        ? t('profile_notificationEnabled')
        : t('profile_notificationDisabled');
  const exactAlarmStatus =
    reminderHealth === null
      ? t('profile_notificationChecking')
      : reminderHealth.exactAlarmsEnabled
        ? t('profile_notificationEnabled')
        : t('profile_notificationDisabled');
  const notificationPermissionDescription =
    reminderHealth === null
      ? t('profile_notificationPermissionDescriptionChecking')
      : reminderHealth.notificationsEnabled
        ? t('profile_notificationPermissionDescriptionEnabled')
        : t('profile_notificationPermissionDescriptionDisabled');
  const exactAlarmDescription =
    reminderHealth === null
      ? t('profile_notificationExactAlarmDescriptionChecking')
      : reminderHealth.exactAlarmsEnabled
        ? t('profile_notificationExactAlarmDescriptionEnabled')
        : t('profile_notificationExactAlarmDescriptionDisabled');
  const notificationAccentColor =
    reminderHealth === null
      ? colors.info
      : reminderHealth.notificationsEnabled
        ? colors.success
        : colors.warning;
  const exactAlarmAccentColor =
    reminderHealth === null
      ? colors.info
      : reminderHealth.exactAlarmsEnabled
        ? colors.success
        : colors.warning;

  return (
    <Screen
      scrollable
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(36), padding: verticalScale(12) },
        bottom: { mode: 'tab-bar', min: verticalScale(20), padding: verticalScale(20) },
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            ...shadows.lg,
          },
        ]}
      >
        <View style={[styles.heroGlowPrimary, { backgroundColor: colors.primaryLight }]} />
        <View style={[styles.heroGlowSecondary, { backgroundColor: colors.infoLight }]} />

        <AppText variant="labelSm" color={colors.primary} style={styles.heroEyebrow}>
          {t('profile_eyebrow')}
        </AppText>
        <AppText variant="h4" color={colors.textPrimary} style={styles.heroTitle}>
          {t('profile_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('profile_subtitle')}
        </AppText>

        <View style={styles.identityRow}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: colors.primary,
                borderRadius: borderRadius.full,
                ...shadows.md,
              },
            ]}
          >
            <AppText variant="h4" color={colors.textInverse} align="center">
              {initials || '?'}
            </AppText>
          </View>

          <View style={styles.identityContent}>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {t('profile_signedInAs')}
            </AppText>
            <AppText variant="h5" color={colors.textPrimary} style={styles.identityName}>
              {displayName}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {displayEmail}
            </AppText>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            marginTop: spacing[5],
            ...shadows.md,
          },
        ]}
      >
        <AppText variant="h6" color={colors.textPrimary}>
          {t('profile_preferences')}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionDescription}>
          {t('profile_preferencesHint')}
        </AppText>
        <View style={{ gap: spacing[4] }}>
          <PreferenceRow
            title={t('profile_appearance')}
            description={t('profile_appearanceDescription')}
            value={themeLabel}
            onPress={cycleTheme}
            accentColor={colors.primary}
            actionLabel={t('profile_switchAction')}
          />
          <PreferenceRow
            title={t('profile_language')}
            description={t('profile_languageDescription')}
            value={languageLabel}
            onPress={cycleLanguage}
            accentColor={colors.info}
            actionLabel={t('profile_switchAction')}
          />
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            marginTop: spacing[5],
            ...shadows.md,
          },
        ]}
      >
        <AppText variant="h6" color={colors.textPrimary}>
          {t('profile_notificationsSection')}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionDescription}>
          {t('profile_notificationsHint')}
        </AppText>
        <View style={{ gap: spacing[4] }}>
          <PreferenceRow
            title={t('profile_notificationPermission')}
            description={notificationPermissionDescription}
            value={notificationsStatus}
            onPress={openNotificationSettings}
            accentColor={notificationAccentColor}
            actionLabel={t('profile_manageAction')}
          />
          {Platform.OS === 'android' ? (
            <PreferenceRow
              title={t('profile_notificationExactAlarm')}
              description={exactAlarmDescription}
              value={exactAlarmStatus}
              onPress={openExactAlarmSettings}
              accentColor={exactAlarmAccentColor}
              actionLabel={t('profile_manageAction')}
            />
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.accountCard,
          {
            backgroundColor: colors.surfaceSecondary,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            marginTop: spacing[6],
          },
        ]}
      >
        <AppText variant="h6" color={colors.textPrimary}>
          {t('profile_accountSection')}
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionDescription}>
          {t('profile_accountHint')}
        </AppText>
        <View
          style={[
            styles.currentPill,
            { backgroundColor: colors.surface, borderRadius: borderRadius.full },
          ]}
        >
          <AppText variant="labelSm" color={colors.textSecondary}>
            {t('profile_currentLabel')}
          </AppText>
          <AppText variant="labelSm" color={colors.textPrimary} style={styles.currentPillValue}>
            {displayEmail}
          </AppText>
        </View>

        <Button
          label={t('profile_signOut')}
          onPress={handleLogout}
          variant="danger"
          fullWidth
          style={styles.logoutButton}
          testID="logout-button"
        />
      </View>
    </Screen>
  );
});

ProfileScreen.displayName = 'ProfileScreen';

const styles = StyleSheet.create({
  flex: { flex: 1 } as ViewStyle,
  content: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  } as ViewStyle,
  heroGlowPrimary: {
    position: 'absolute',
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    top: -scale(56),
    right: -scale(40),
    opacity: 0.85,
  } as ViewStyle,
  heroGlowSecondary: {
    position: 'absolute',
    width: scale(140),
    height: scale(140),
    borderRadius: scale(70),
    bottom: -scale(36),
    left: -scale(32),
    opacity: 0.65,
  } as ViewStyle,
  heroEyebrow: {
    marginBottom: scale(10),
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  } as TextStyle,
  heroTitle: {
    maxWidth: '82%',
  } as TextStyle,
  heroSubtitle: {
    marginTop: scale(10),
    maxWidth: '88%',
  } as TextStyle,
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: scale(24),
  } as ViewStyle,
  avatar: {
    width: scale(76),
    height: scale(76),
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  identityContent: {
    marginLeft: scale(16),
    flex: 1,
  } as ViewStyle,
  identityName: {
    marginTop: scale(2),
    marginBottom: scale(2),
  } as TextStyle,
  card: {
    borderWidth: 1,
  } as ViewStyle,
  sectionDescription: {
    marginTop: scale(8),
    marginBottom: scale(18),
  } as TextStyle,
  preferenceRow: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as ViewStyle,
  preferenceContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    paddingRight: scale(12),
  } as ViewStyle,
  preferenceAccent: {
    width: scale(12),
    height: scale(12),
    borderRadius: scale(6),
    marginTop: scale(4),
    marginRight: scale(12),
  } as ViewStyle,
  preferenceTextBlock: {
    flex: 1,
  } as ViewStyle,
  preferenceDescription: {
    marginTop: scale(4),
  } as TextStyle,
  preferenceActionBlock: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  } as ViewStyle,
  preferenceAction: {
    marginTop: scale(8),
    paddingHorizontal: scale(12),
    paddingVertical: scale(6),
  } as ViewStyle,
  accountCard: {
    borderWidth: 1,
  } as ViewStyle,
  currentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: scale(14),
    paddingVertical: scale(8),
  } as ViewStyle,
  currentPillValue: {
    marginLeft: scale(8),
  } as TextStyle,
  logoutButton: {
    marginTop: scale(18),
  } as ViewStyle,
});

export default ProfileScreen;
