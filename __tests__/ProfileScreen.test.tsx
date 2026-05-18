import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

const mockDispatch = jest.fn();
const mockShowToast = jest.fn();
const mockGetReminderDeliveryHealth = jest.fn();
const mockOpenNotificationSettings = jest.fn();
const mockOpenExactAlarmSettings = jest.fn();
const mockAddEventListener = jest.fn();

jest.mock('react-native', () => ({
  __esModule: true,
  AppState: {
    addEventListener: (...args: unknown[]) => mockAddEventListener(...args),
  },
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(styles: T) => styles },
  TouchableOpacity: ({ children, onPress, testID }: any) => {
    const mockReact = jest.requireActual('react');
    return mockReact.createElement('TouchableOpacity', { onPress, testID }, children);
  },
  View: ({ children }: any) => {
    const mockReact = jest.requireActual('react');
    return mockReact.createElement('View', null, children);
  },
}));

jest.mock('@hooks/useTheme', () => ({
  useTheme: () => ({
    colors: {
      background: '#fff',
      surface: '#fff',
      surfaceSecondary: '#f5f5f5',
      border: '#ddd',
      primary: '#123',
      primaryLight: '#def',
      infoLight: '#cdf',
      textPrimary: '#111',
      textSecondary: '#666',
      textInverse: '#fff',
      success: '#0a0',
      warning: '#fa0',
      info: '#09f',
    },
    spacing: { 4: 16, 5: 20, 6: 24 },
    borderRadius: { xl: 16, full: 999, '2xl': 24 },
    shadows: { lg: {}, md: {} },
  }),
}));

jest.mock('@hooks/useAppDispatch', () => ({
  useAppDispatch: () => mockDispatch,
}));

jest.mock('@hooks/useAppSelector', () => ({
  useAppSelector: (selector: (state: any) => unknown) =>
    selector({ auth: { user: { name: 'Demo User', email: 'demo@example.com' } } }),
}));

jest.mock('@components/Text', () => ({
  AppText: ({ children }: any) => {
    const mockReact = jest.requireActual('react');
    return mockReact.createElement('Text', null, children);
  },
}));

jest.mock('@components/Button', () => ({
  Button: ({ label, onPress, testID }: any) => {
    const mockReact = jest.requireActual('react');
    return mockReact.createElement('Button', { onPress, testID }, label);
  },
}));

jest.mock('@src/components', () => ({
  Screen: ({ children }: any) => {
    const mockReact = jest.requireActual('react');
    return mockReact.createElement('Screen', null, children);
  },
  useToast: () => ({ showToast: mockShowToast }),
}));

jest.mock('@store/slices/authSlice', () => ({
  logoutAsync: () => ({ type: 'auth/logout' }),
}));

jest.mock('@src/i18n', () => ({
  useI18n: () => ({
    language: 'en',
    setLanguage: jest.fn(),
    t: (key: string) => key,
    getLanguageLabel: () => 'English',
    getThemeLabel: () => 'System',
  }),
}));

jest.mock('@services/notification', () => ({
  notificationService: {
    getReminderDeliveryHealth: (...args: unknown[]) => mockGetReminderDeliveryHealth(...args),
    openNotificationSettings: (...args: unknown[]) => mockOpenNotificationSettings(...args),
    openExactAlarmSettings: (...args: unknown[]) => mockOpenExactAlarmSettings(...args),
  },
}));

jest.mock('@zustand/themeStore', () => ({
  useThemeStore: () => ({
    colorScheme: 'system',
    setColorScheme: jest.fn(),
  }),
}));

jest.mock('@utils/logger', () => ({
  Logger: {
    error: jest.fn(),
  },
}));

jest.mock('@utils/scale', () => ({
  scale: (value: number) => value,
  verticalScale: (value: number) => value,
}));

const { default: ProfileScreen } = jest.requireActual(
  '../src/features/profile/screens/ProfileScreen',
);

describe('ProfileScreen', () => {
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

    mockGetReminderDeliveryHealth.mockResolvedValue({
      notificationsEnabled: false,
      exactAlarmsEnabled: false,
    });
    mockOpenNotificationSettings.mockResolvedValue(undefined);
    mockOpenExactAlarmSettings.mockResolvedValue(undefined);
  });

  it('renders dynamic disabled reminder copy from health state', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(React.createElement(ProfileScreen));
    });

    const textNodes = renderer!.root.findAllByType('Text');
    const textContent = textNodes.map(node => String(node.props.children)).join(' ');

    expect(textContent).toContain('profile_notificationPermissionDescriptionDisabled');
    expect(textContent).toContain('profile_notificationExactAlarmDescriptionDisabled');
    expect(textContent).toContain('profile_notificationDisabled');
  });

  it('refreshes reminder health after opening settings and when the app becomes active', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(React.createElement(ProfileScreen));
    });

    const touchables = renderer!.root.findAllByType('TouchableOpacity');

    await ReactTestRenderer.act(async () => {
      await touchables[2].props.onPress();
    });

    expect(mockOpenNotificationSettings).toHaveBeenCalledTimes(1);
    expect(mockGetReminderDeliveryHealth).toHaveBeenCalledTimes(2);

    await ReactTestRenderer.act(async () => {
      appStateHandler?.('active');
    });

    expect(mockGetReminderDeliveryHealth).toHaveBeenCalledTimes(3);
  });
});
