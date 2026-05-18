import messaging from '@react-native-firebase/messaging';
import notifee, {
  AlarmType,
  AndroidNotificationSetting,
  AndroidImportance,
  AuthorizationStatus,
  EventType,
  TriggerType,
} from '@notifee/react-native';
import type { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { Logger } from '@utils/logger';
import { Platform } from 'react-native';
import type { ScheduledReviewReminder } from '@services/firebase';
import { openVocabularyDetail } from '../../navigation/navigationService';

export type NotificationPayload = {
  id?: string;
  title: string;
  body: string;
  channelId?: string;
  data?: Record<string, string>;
};

export type ReminderDeliveryHealth = {
  notificationsEnabled: boolean;
  exactAlarmsEnabled: boolean;
};

const DEFAULT_CHANNEL_ID = 'default';
const VOCABULARY_REMINDER_CHANNEL_ID = 'vocabulary-reminders';
const REVIEW_REMINDER_ID_PREFIX = 'review-reminder-';
const MAX_TRIGGER_REMINDERS = 32;

/**
 * Centralised push notification service.
 *
 * Setup checklist:
 *  iOS  — Add GoogleService-Info.plist to ios/baseRN/
 *  Android — Add google-services.json to android/app/
 *  Android — Add `apply plugin: 'com.google.gms.google-services'` to android/app/build.gradle
 *  iOS  — Enable Push Notification & Background Modes capabilities in Xcode
 */
class NotificationService {
  private fcmToken: string | null = null;
  private isInitialised = false;

  private buildReviewReminderId(reviewId: string): string {
    return `${REVIEW_REMINDER_ID_PREFIX}${reviewId}`;
  }

  private buildReviewReminderPayload(reminder: ScheduledReviewReminder): NotificationPayload {
    return {
      id: this.buildReviewReminderId(reminder.reviewId),
      title: 'Vocabulary reminder',
      body: `Review "${reminder.word}" before you forget it.`,
      channelId: VOCABULARY_REMINDER_CHANNEL_ID,
      data: {
        vocabularyId: reminder.vocabularyId,
        reviewId: reminder.reviewId,
        type: 'vocabulary-review',
      },
    };
  }

  private async getNotificationSettings() {
    return notifee.getNotificationSettings();
  }

  private async hasNotificationPermission(): Promise<boolean> {
    const settings = await this.getNotificationSettings();
    return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
  }

  private async canScheduleExactAlarms(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    const settings = await this.getNotificationSettings();
    return settings.android.alarm === AndroidNotificationSetting.ENABLED;
  }

  private async getManagedReminderIds(): Promise<string[]> {
    return (await notifee.getTriggerNotificationIds()).filter(id =>
      id.startsWith(REVIEW_REMINDER_ID_PREFIX),
    );
  }

  private async getDisplayedReminderIds(): Promise<Set<string>> {
    const displayedNotifications = await notifee.getDisplayedNotifications();

    return new Set(
      displayedNotifications
        .map(({ notification }) => notification.id)
        .filter((id): id is string => Boolean(id?.startsWith(REVIEW_REMINDER_ID_PREFIX))),
    );
  }

  private handleNotificationNavigation(data?: Record<string, string>): void {
    if (!data || data.type !== 'vocabulary-review' || !data.vocabularyId) {
      return;
    }

    const opened = openVocabularyDetail(data.vocabularyId);

    if (!opened) {
      Logger.info(
        'Vocabulary detail navigation queued until app navigator is available',
        data.vocabularyId,
        'Notifications',
      );
    }
  }

  private async ensureRemoteMessagesRegistered(): Promise<void> {
    if (Platform.OS !== 'ios') {
      return;
    }

    if (messaging().isDeviceRegisteredForRemoteMessages) {
      return;
    }

    await messaging().registerDeviceForRemoteMessages();
    Logger.info('Registered device for remote messages', null, 'Notifications');
  }

  // ---------------------------------------------------------------------------
  // Initialise
  // ---------------------------------------------------------------------------
  async init(): Promise<void> {
    if (this.isInitialised) {
      return;
    }

    const permissionGranted = await this.requestPermission();
    await this.createAndroidChannels();
    this.registerBackgroundHandler();
    this.registerForegroundHandler();
    this.registerQuitStateHandler();
    await this.ensureRemoteMessagesRegistered();
    await this.getToken();
    this.isInitialised = true;
    if (!permissionGranted) {
      Logger.warn(
        'Notifications are not authorized; reminder delivery is limited',
        null,
        'Notifications',
      );
    }
    Logger.info('NotificationService initialised', null, 'Notifications');
  }

  // ---------------------------------------------------------------------------
  // Permissions
  // ---------------------------------------------------------------------------
  async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      await messaging().requestPermission();
      const granted = await this.hasNotificationPermission();
      Logger.info(
        `iOS notification permission: ${granted ? 'granted' : 'denied'}`,
        null,
        'Notifications',
      );
      return granted;
    }

    // Android 13+ requires runtime permission (handled automatically by notifee on API 33+)
    await notifee.requestPermission();
    const granted = await this.hasNotificationPermission();

    if (!granted) {
      Logger.warn('Android notification permission denied', null, 'Notifications');
    }

    return granted;
  }

  async getReminderDeliveryHealth(): Promise<ReminderDeliveryHealth> {
    const [notificationsEnabled, exactAlarmsEnabled] = await Promise.all([
      this.hasNotificationPermission(),
      this.canScheduleExactAlarms(),
    ]);

    return {
      notificationsEnabled,
      exactAlarmsEnabled,
    };
  }

  async openNotificationSettings(channelId?: string): Promise<void> {
    await notifee.openNotificationSettings(channelId);
  }

  async openExactAlarmSettings(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }

    await notifee.openAlarmPermissionSettings();
  }

  // ---------------------------------------------------------------------------
  // FCM token
  // ---------------------------------------------------------------------------
  async getToken(): Promise<string | null> {
    try {
      await this.ensureRemoteMessagesRegistered();
      this.fcmToken = await messaging().getToken();
      Logger.info('FCM token obtained', null, 'Notifications');
      return this.fcmToken;
    } catch (error) {
      Logger.error('Failed to get FCM token', error, 'Notifications');
      return null;
    }
  }

  get currentToken(): string | null {
    return this.fcmToken;
  }

  onTokenRefresh(callback: (token: string) => void): () => void {
    return messaging().onTokenRefresh(token => {
      this.fcmToken = token;
      callback(token);
    });
  }

  // ---------------------------------------------------------------------------
  // Android notification channel
  // ---------------------------------------------------------------------------
  private async createAndroidChannels(): Promise<void> {
    if (Platform.OS !== 'android') return;

    await notifee.createChannel({
      id: DEFAULT_CHANNEL_ID,
      name: 'Default Channel',
      importance: AndroidImportance.HIGH,
      vibration: true,
      sound: 'default',
    });

    await notifee.createChannel({
      id: VOCABULARY_REMINDER_CHANNEL_ID,
      name: 'Vocabulary Reminders',
      importance: AndroidImportance.HIGH,
      vibration: true,
      sound: 'default',
    });
  }

  // ---------------------------------------------------------------------------
  // Display a local notification (used for foreground messages)
  // ---------------------------------------------------------------------------
  async displayNotification(payload: NotificationPayload): Promise<void> {
    await notifee.displayNotification({
      id: payload.id,
      title: payload.title,
      body: payload.body,
      data: payload.data,
      android: {
        channelId: payload.channelId ?? DEFAULT_CHANNEL_ID,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'default' },
        importance: AndroidImportance.HIGH,
      },
      ios: {
        sound: 'default',
        foregroundPresentationOptions: {
          alert: true,
          badge: true,
          sound: true,
        },
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Foreground messages (app is open)
  // ---------------------------------------------------------------------------
  private registerForegroundHandler(): void {
    messaging().onMessage(async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
      Logger.info('Foreground FCM message received', remoteMessage.messageId, 'Notifications');
      const { notification } = remoteMessage;
      if (notification?.title && notification?.body) {
        await this.displayNotification({
          title: notification.title,
          body: notification.body,
          data: remoteMessage.data as Record<string, string>,
        });
      }
    });

    // Handle notifee foreground events (tap, dismiss, action button press)
    notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        Logger.info('Notification pressed', detail.notification?.id, 'Notifications');
        this.handleNotificationNavigation(detail.notification?.data as Record<string, string>);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Background handler (app in background/killed)
  // ---------------------------------------------------------------------------
  private registerBackgroundHandler(): void {
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      if (type === EventType.PRESS) {
        Logger.info('Background notification pressed', detail.notification?.id, 'Notifications');
        const notificationId = detail.notification?.id;

        this.handleNotificationNavigation(detail.notification?.data as Record<string, string>);

        if (notificationId) {
          await notifee.cancelNotification(notificationId);
        }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Quit state (app was closed when notification arrived)
  // ---------------------------------------------------------------------------
  private registerQuitStateHandler(): void {
    messaging()
      .getInitialNotification()
      .then((remoteMessage: FirebaseMessagingTypes.RemoteMessage | null) => {
        if (remoteMessage) {
          Logger.info(
            'App opened from quit state via notification',
            remoteMessage.messageId,
            'Notifications',
          );
          this.handleNotificationNavigation(remoteMessage.data as Record<string, string>);
        }
      });

    notifee.getInitialNotification().then(initialNotification => {
      if (initialNotification) {
        Logger.info(
          'App opened from quit state via notifee',
          initialNotification.notification.id,
          'Notifications',
        );
        this.handleNotificationNavigation(
          initialNotification.notification.data as Record<string, string>,
        );
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Badge (iOS)
  // ---------------------------------------------------------------------------
  async setBadgeCount(count: number): Promise<void> {
    await notifee.setBadgeCount(count);
  }

  async clearBadge(): Promise<void> {
    await notifee.setBadgeCount(0);
  }

  async syncReviewReminders(reminders: ScheduledReviewReminder[]): Promise<void> {
    const notificationsEnabled = await this.hasNotificationPermission();
    const managedIds = await this.getManagedReminderIds();

    if (managedIds.length > 0) {
      await notifee.cancelTriggerNotifications(managedIds);
    }

    if (!notificationsEnabled) {
      Logger.warn(
        'Skipping review reminder sync because notifications are disabled',
        null,
        'Notifications',
      );
      return;
    }

    const now = Date.now();
    const displayedReminderIds = await this.getDisplayedReminderIds();
    const dueReminders = reminders.filter(
      reminder => new Date(reminder.nextReviewAt).getTime() <= now,
    );
    const upcomingReminders = reminders
      .filter(reminder => new Date(reminder.nextReviewAt).getTime() > now)
      .slice(0, MAX_TRIGGER_REMINDERS);

    const exactAlarmsEnabled = await this.canScheduleExactAlarms();

    if (Platform.OS === 'android' && !exactAlarmsEnabled && upcomingReminders.length > 0) {
      Logger.warn(
        'Exact alarm permission is disabled; reminder timing may be delayed by the OS',
        null,
        'Notifications',
      );
    }

    const remindersToDisplay = dueReminders.filter(
      reminder => !displayedReminderIds.has(this.buildReviewReminderId(reminder.reviewId)),
    );

    if (remindersToDisplay.length > 0) {
      await Promise.all(
        remindersToDisplay.map(reminder =>
          this.displayNotification(this.buildReviewReminderPayload(reminder)),
        ),
      );
    }

    await Promise.all(
      upcomingReminders.map(reminder =>
        notifee.createTriggerNotification(
          {
            ...this.buildReviewReminderPayload(reminder),
            android: {
              channelId: VOCABULARY_REMINDER_CHANNEL_ID,
              pressAction: { id: 'default' },
              importance: AndroidImportance.HIGH,
              smallIcon: 'ic_launcher',
            },
            ios: {
              sound: 'default',
            },
          },
          {
            type: TriggerType.TIMESTAMP,
            timestamp: new Date(reminder.nextReviewAt).getTime(),
            alarmManager:
              Platform.OS === 'android' && exactAlarmsEnabled
                ? { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE }
                : undefined,
          },
        ),
      ),
    );
  }
}

export const notificationService = new NotificationService();
