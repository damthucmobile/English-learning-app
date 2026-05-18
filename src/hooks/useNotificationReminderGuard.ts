import { useEffect, useRef } from 'react';
import { Alert, AppState, type AppStateStatus } from 'react-native';
import { useToast } from '@src/components';
import { useI18n } from '@src/i18n';
import { firebaseAuthService } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { notificationService } from '@services/notification';
import { Logger } from '@utils/logger';

export const useNotificationReminderGuard = () => {
  const { t } = useI18n();
  const { showToast } = useToast();
  const promptedReasonsRef = useRef<Set<'notifications' | 'exact-alarm'>>(new Set());
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    let mounted = true;

    const openSettings = async (reason: 'notifications' | 'exact-alarm') => {
      try {
        if (reason === 'notifications') {
          await notificationService.openNotificationSettings();
          return;
        }

        await notificationService.openExactAlarmSettings();
      } catch (error) {
        Logger.error('Failed to open notification settings', error, 'NotificationGuard');
        showToast({
          tone: 'warning',
          title: t('notification_settingsErrorTitle'),
          message: t('notification_settingsErrorMessage'),
        });
      }
    };

    const promptForReason = (reason: 'notifications' | 'exact-alarm') => {
      if (promptedReasonsRef.current.has(reason)) {
        return;
      }

      promptedReasonsRef.current.add(reason);

      const title =
        reason === 'notifications'
          ? t('notification_permissionTitle')
          : t('notification_exactAlarmTitle');
      const message =
        reason === 'notifications'
          ? t('notification_permissionMessage')
          : t('notification_exactAlarmMessage');

      Alert.alert(title, message, [
        {
          text: t('common_close'),
          style: 'cancel',
        },
        {
          text: t('notification_openSettings'),
          onPress: () => {
            openSettings(reason).catch(error => {
              Logger.error('Opening settings action failed', error, 'NotificationGuard');
            });
          },
        },
      ]);
    };

    const checkReminderDeliveryHealth = async () => {
      const userId = firebaseAuthService.currentUserId;
      if (!userId) {
        return;
      }

      await localDatabaseService.init();
      const reminders = await localDatabaseService.listScheduledReviewReminders(userId);

      if (reminders.length === 0 || !mounted) {
        return;
      }

      const health = await notificationService.getReminderDeliveryHealth();

      if (!mounted) {
        return;
      }

      if (!health.notificationsEnabled) {
        promptForReason('notifications');
        return;
      }

      if (!health.exactAlarmsEnabled) {
        promptForReason('exact-alarm');
      }
    };

    checkReminderDeliveryHealth().catch(error => {
      Logger.error('Reminder delivery health check failed', error, 'NotificationGuard');
    });

    const subscription = AppState.addEventListener('change', nextAppState => {
      const becameActive =
        appStateRef.current.match(/inactive|background/) && nextAppState === 'active';
      appStateRef.current = nextAppState;

      if (!becameActive) {
        return;
      }

      checkReminderDeliveryHealth().catch(error => {
        Logger.error('Reminder delivery re-check failed', error, 'NotificationGuard');
      });
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [showToast, t]);
};
