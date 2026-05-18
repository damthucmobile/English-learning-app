import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

const mockAlert = jest.fn();
const mockShowToast = jest.fn();
const mockAddEventListener = jest.fn();
const mockGetReminderDeliveryHealth = jest.fn();
const mockOpenNotificationSettings = jest.fn();
const mockOpenExactAlarmSettings = jest.fn();
const mockInit = jest.fn();
const mockListScheduledReviewReminders = jest.fn();

jest.mock('react-native', () => {
  return {
    Alert: {
      alert: (...args: unknown[]) => mockAlert(...args),
    },
    AppState: {
      currentState: 'active',
      addEventListener: (...args: unknown[]) => mockAddEventListener(...args),
    },
  };
});

jest.mock('@src/components', () => ({
  useToast: () => ({
    showToast: mockShowToast,
  }),
}));

jest.mock('@src/i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('@services/firebase', () => ({
  firebaseAuthService: {
    currentUserId: 'user-1',
  },
}));

jest.mock('@services/localdb', () => ({
  localDatabaseService: {
    init: (...args: unknown[]) => mockInit(...args),
    listScheduledReviewReminders: (...args: unknown[]) => mockListScheduledReviewReminders(...args),
  },
}));

jest.mock('@services/notification', () => ({
  notificationService: {
    getReminderDeliveryHealth: (...args: unknown[]) => mockGetReminderDeliveryHealth(...args),
    openNotificationSettings: (...args: unknown[]) => mockOpenNotificationSettings(...args),
    openExactAlarmSettings: (...args: unknown[]) => mockOpenExactAlarmSettings(...args),
  },
}));

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    ENVIRONMENT: 'development',
  },
}));

const { useNotificationReminderGuard } = jest.requireActual(
  '../src/hooks/useNotificationReminderGuard',
);

const TestComponent = () => {
  useNotificationReminderGuard();
  return null;
};

describe('useNotificationReminderGuard', () => {
  let appStateHandler: ((state: string) => void) | undefined;
  let subscriptionRemove: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    subscriptionRemove = jest.fn();
    appStateHandler = undefined;

    mockAddEventListener.mockImplementation(
      (eventName: string, handler: (state: string) => void) => {
        if (eventName === 'change') {
          appStateHandler = handler;
        }

        return { remove: subscriptionRemove };
      },
    );

    mockInit.mockResolvedValue(undefined);
    mockListScheduledReviewReminders.mockResolvedValue([
      {
        reviewId: 'review-1',
        vocabularyId: 'vocab-1',
        word: 'steady',
        nextReviewAt: new Date().toISOString(),
        stage: 'review_1',
      },
    ]);
    mockGetReminderDeliveryHealth.mockResolvedValue({
      notificationsEnabled: false,
      exactAlarmsEnabled: true,
    });
    mockOpenNotificationSettings.mockResolvedValue(undefined);
    mockOpenExactAlarmSettings.mockResolvedValue(undefined);
  });

  it('prompts to enable notifications when reminders exist but notifications are disabled', async () => {
    await ReactTestRenderer.act(async () => {
      ReactTestRenderer.create(<TestComponent />);
    });

    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockListScheduledReviewReminders).toHaveBeenCalledWith('user-1');
    expect(mockAlert).toHaveBeenCalledWith(
      'notification_permissionTitle',
      'notification_permissionMessage',
      expect.arrayContaining([
        expect.objectContaining({ text: 'common_close' }),
        expect.objectContaining({ text: 'notification_openSettings' }),
      ]),
    );

    const openSettingsAction = mockAlert.mock.calls[0][2][1];
    await ReactTestRenderer.act(async () => {
      await openSettingsAction.onPress();
    });

    expect(mockOpenNotificationSettings).toHaveBeenCalledTimes(1);
  });

  it('re-checks on app active and does not prompt the same reason twice in one session', async () => {
    await ReactTestRenderer.act(async () => {
      ReactTestRenderer.create(<TestComponent />);
    });

    expect(mockAlert).toHaveBeenCalledTimes(1);

    await ReactTestRenderer.act(async () => {
      appStateHandler?.('background');
      appStateHandler?.('active');
    });

    expect(mockGetReminderDeliveryHealth).toHaveBeenCalledTimes(2);
    expect(mockAlert).toHaveBeenCalledTimes(1);
  });
});
