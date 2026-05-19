import { grammarCorrectionService } from '@features/grammar/services/grammarCorrectionService';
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

describe('grammarCorrectionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('falls back locally and fixes "Where is you?" when the AI backend is unavailable', async () => {
    jest
      .mocked(aiFunctionsService.generateStructuredJson)
      .mockRejectedValue(new Error('backend unavailable'));

    const result = await grammarCorrectionService.correctText('Where is you?', 'standard', 'en');

    expect(result.correctedText).toBe('Where are you?');
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: 'grammar',
          correctedText: 'Where are you',
        }),
      ]),
    );
  });
});
