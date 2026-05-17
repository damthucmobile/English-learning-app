import messaging from '@react-native-firebase/messaging';
import notifee, {
  AlarmType,
  AndroidImportance,
  EventType,
  TriggerType,
} from '@notifee/react-native';
import type { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { Logger } from '@utils/logger';
import { Platform } from 'react-native';
import type { ScheduledReviewReminder } from '@services/firebase';

export type NotificationPayload = {
  title: string;
  body: string;
  data?: Record<string, string>;
};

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

    await this.requestPermission();
    await this.createAndroidChannels();
    this.registerBackgroundHandler();
    this.registerForegroundHandler();
    this.registerQuitStateHandler();
    await this.ensureRemoteMessagesRegistered();
    await this.getToken();
    this.isInitialised = true;
    Logger.info('NotificationService initialised', null, 'Notifications');
  }

  // ---------------------------------------------------------------------------
  // Permissions
  // ---------------------------------------------------------------------------
  async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      const authStatus = await messaging().requestPermission();
      const granted =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;
      Logger.info(
        `iOS notification permission: ${granted ? 'granted' : 'denied'}`,
        null,
        'Notifications',
      );
      return granted;
    }

    // Android 13+ requires runtime permission (handled automatically by notifee on API 33+)
    const notifeeStatus = await notifee.requestPermission();
    return notifeeStatus.authorizationStatus >= 1; // 1 = AUTHORIZED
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
      id: 'default',
      name: 'Default Channel',
      importance: AndroidImportance.HIGH,
      vibration: true,
      sound: 'default',
    });

    await notifee.createChannel({
      id: 'vocabulary-reminders',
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
      title: payload.title,
      body: payload.body,
      data: payload.data,
      android: {
        channelId: 'default',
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
        // Navigate to the relevant screen based on detail.notification.data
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
          // Navigate based on remoteMessage.data once navigator is ready
        }
      });

    notifee.getInitialNotification().then(initialNotification => {
      if (initialNotification) {
        Logger.info(
          'App opened from quit state via notifee',
          initialNotification.notification.id,
          'Notifications',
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
    const managedIds = (await notifee.getTriggerNotificationIds()).filter(id =>
      id.startsWith('review-reminder-'),
    );

    if (managedIds.length > 0) {
      await notifee.cancelTriggerNotifications(managedIds);
    }

    const upcomingReminders = reminders
      .filter(reminder => new Date(reminder.nextReviewAt).getTime() > Date.now())
      .slice(0, 32);

    await Promise.all(
      upcomingReminders.map(reminder =>
        notifee.createTriggerNotification(
          {
            id: `review-reminder-${reminder.reviewId}`,
            title: 'Vocabulary reminder',
            body: `Review "${reminder.word}" before you forget it.`,
            data: {
              vocabularyId: reminder.vocabularyId,
              reviewId: reminder.reviewId,
              type: 'vocabulary-review',
            },
            android: {
              channelId: 'vocabulary-reminders',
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
              Platform.OS === 'android'
                ? { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE }
                : undefined,
          },
        ),
      ),
    );
  }
}

export const notificationService = new NotificationService();
