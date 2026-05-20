import { IPA_UNITS } from '@features/ipa/data';
import { ipaCoachService } from '@features/ipa/services/ipaCoachService';
import { aiFunctionsService } from '@services/ai';

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    API_URL: 'https://api.example.com',
    SOCKET_URL: 'wss://socket.example.com',
    FIREBASE_FUNCTIONS_BASE_URL: 'https://us-central1-learning-english-db6e6.cloudfunctions.net',
    GEMINI_API_KEY: 'test-key',
    ENVIRONMENT: 'development',
    APP_NAME: 'BaseRN',
    GOOGLE_IOS_CLIENT_ID: '',
    GOOGLE_WEB_CLIENT_ID: '',
    ENABLE_LOGS: 'true',
    SENTRY_DSN: '',
  },
}));

jest.mock('@services/ai', () => ({
  aiFunctionsService: {
    generateStructuredJson: jest.fn(),
  },
}));

describe('ipaCoachService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('falls back to local IPA practice data when Gemini is unavailable', async () => {
    jest
      .mocked(aiFunctionsService.generateStructuredJson)
      .mockRejectedValue(new Error('gemini unavailable'));

    const result = await ipaCoachService.getPracticePack(IPA_UNITS[0], 'en', true);

    expect(result.focusWords.length).toBeGreaterThanOrEqual(5);
    expect(result.coachNote).toContain(IPA_UNITS[0].symbol);
    expect(result.contrastPairs.length).toBeGreaterThan(0);
    expect(result.shadowingSentence.length).toBeGreaterThan(0);
  });
});
