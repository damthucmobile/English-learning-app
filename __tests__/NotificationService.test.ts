const mockOpenVocabularyDetail = jest.fn();

let mockForegroundEventHandler:
  | ((event: {
      type: number;
      detail: { notification?: { data?: Record<string, string> } };
    }) => void)
  | undefined;

jest.mock('../src/navigation/navigationService', () => ({
  openVocabularyDetail: (...args: unknown[]) => mockOpenVocabularyDetail(...args),
}));

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    ENVIRONMENT: 'development',
  },
}));

jest.mock('@react-native-firebase/messaging', () => {
  const mockInstance = {
    isDeviceRegisteredForRemoteMessages: true,
    registerDeviceForRemoteMessages: jest.fn(),
    getToken: jest.fn(async () => 'token-1'),
    onTokenRefresh: jest.fn(() => jest.fn()),
    requestPermission: jest.fn(async () => 1),
    onMessage: jest.fn(() => jest.fn()),
    getInitialNotification: jest.fn(async () => null),
  };
  const messaging = () => mockInstance;
  return {
    __esModule: true,
    default: messaging,
    __mock: mockInstance,
  };
});

jest.mock('@notifee/react-native', () => {
  const mockModule = {
    getNotificationSettings: jest.fn(),
    getTriggerNotificationIds: jest.fn(),
    getDisplayedNotifications: jest.fn(),
    cancelTriggerNotifications: jest.fn(),
    createTriggerNotification: jest.fn(),
    displayNotification: jest.fn(),
    createChannel: jest.fn(),
    requestPermission: jest.fn(),
    onForegroundEvent: jest.fn((handler: typeof mockForegroundEventHandler) => {
      mockForegroundEventHandler = handler;
    }),
    onBackgroundEvent: jest.fn(),
    getInitialNotification: jest.fn(async () => null),
    setBadgeCount: jest.fn(),
    openNotificationSettings: jest.fn(),
    openAlarmPermissionSettings: jest.fn(),
  };

  return {
    __esModule: true,
    default: mockModule,
    __mock: mockModule,
    AlarmType: { SET_EXACT_AND_ALLOW_WHILE_IDLE: 'SET_EXACT_AND_ALLOW_WHILE_IDLE' },
    AndroidNotificationSetting: { DISABLED: 0, ENABLED: 1 },
    AndroidImportance: { HIGH: 4 },
    AuthorizationStatus: { DENIED: 0, AUTHORIZED: 1 },
    EventType: { PRESS: 1 },
    TriggerType: { TIMESTAMP: 'TIMESTAMP' },
  };
});

import { notificationService } from '../src/services/notification';

const mockNotifeeModule = jest.requireMock('@notifee/react-native').__mock;
const mockMessagingInstance = jest.requireMock('@react-native-firebase/messaging').__mock;

describe('NotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockForegroundEventHandler = undefined;
    (notificationService as unknown as { isInitialised: boolean }).isInitialised = false;

    mockNotifeeModule.getNotificationSettings.mockResolvedValue({
      authorizationStatus: 1,
      android: { alarm: 1 },
      ios: {},
      web: {},
    });
    mockNotifeeModule.getTriggerNotificationIds.mockResolvedValue([]);
    mockNotifeeModule.getDisplayedNotifications.mockResolvedValue([]);
    mockNotifeeModule.cancelTriggerNotifications.mockResolvedValue(undefined);
    mockNotifeeModule.createTriggerNotification.mockResolvedValue(undefined);
    mockNotifeeModule.displayNotification.mockResolvedValue(undefined);
    mockNotifeeModule.createChannel.mockResolvedValue(undefined);
    mockNotifeeModule.requestPermission.mockResolvedValue({ authorizationStatus: 1 });
    mockNotifeeModule.setBadgeCount.mockResolvedValue(undefined);
    mockMessagingInstance.getInitialNotification.mockResolvedValue(null);
  });

  it('reports reminder delivery health from notification settings', async () => {
    mockNotifeeModule.getNotificationSettings.mockResolvedValue({
      authorizationStatus: 0,
      android: { alarm: 0 },
      ios: {},
      web: {},
    });

    await expect(notificationService.getReminderDeliveryHealth()).resolves.toEqual({
      notificationsEnabled: false,
      exactAlarmsEnabled: true,
    });
  });

  it('displays due reminders immediately and schedules future reminders', async () => {
    mockNotifeeModule.getTriggerNotificationIds.mockResolvedValue(['review-reminder-old']);

    await notificationService.syncReviewReminders([
      {
        reviewId: 'due-1',
        vocabularyId: 'vocab-due',
        word: 'resilient',
        nextReviewAt: new Date(Date.now() - 60_000).toISOString(),
        stage: 'review_1',
      },
      {
        reviewId: 'future-1',
        vocabularyId: 'vocab-future',
        word: 'steady',
        nextReviewAt: new Date(Date.now() + 60_000).toISOString(),
        stage: 'review_2',
      },
    ]);

    expect(mockNotifeeModule.cancelTriggerNotifications).toHaveBeenCalledWith([
      'review-reminder-old',
    ]);
    expect(mockNotifeeModule.displayNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'review-reminder-due-1',
        title: 'Vocabulary reminder',
        data: expect.objectContaining({ vocabularyId: 'vocab-due' }),
      }),
    );
    expect(mockNotifeeModule.createTriggerNotification).toHaveBeenCalledTimes(1);
    expect(mockNotifeeModule.createTriggerNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'review-reminder-future-1',
        data: expect.objectContaining({ vocabularyId: 'vocab-future' }),
      }),
      expect.objectContaining({ type: 'TIMESTAMP' }),
    );
  });

  it('opens vocabulary detail when a reminder notification is pressed', async () => {
    await notificationService.init();

    expect(mockForegroundEventHandler).toBeDefined();

    mockForegroundEventHandler?.({
      type: 1,
      detail: {
        notification: {
          data: {
            type: 'vocabulary-review',
            vocabularyId: 'vocab-pressed',
          },
        },
      },
    });

    expect(mockOpenVocabularyDetail).toHaveBeenCalledWith('vocab-pressed');
  });
});
