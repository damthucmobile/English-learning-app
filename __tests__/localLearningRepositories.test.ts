const mockStorageState = new Map<string, string>();

jest.mock('../src/utils/storage', () => ({
  Storage: {
    get: jest.fn(async (key: string) => {
      const rawValue = mockStorageState.get(key);
      return rawValue ? JSON.parse(rawValue) : null;
    }),
    set: jest.fn(async (key: string, value: unknown) => {
      mockStorageState.set(key, JSON.stringify(value));
      return true;
    }),
  },
}));

describe('local learning repositories', () => {
  beforeEach(() => {
    mockStorageState.clear();
    jest.resetModules();
  });

  it('saves subtitle sentences once and returns contextual metadata', async () => {
    await jest.isolateModulesAsync(async () => {
      const { subtitleRepository } = jest.requireActual(
        '../src/features/subtitle/repository/SubtitleRepository',
      );

      await subtitleRepository.saveSentence('media-city-routine', 'subtitle-1');
      await subtitleRepository.saveSentence('media-city-routine', 'subtitle-1');

      const savedSentences = await subtitleRepository.getSavedSentences();

      expect(savedSentences).toHaveLength(1);
      expect(savedSentences[0]?.mediaTitle).toBe('City Morning Routine');
      expect(savedSentences[0]?.keywords).toEqual(['grab a coffee', 'catch the bus']);
      expect(
        await subtitleRepository.getSavedSentenceById('media-city-routine-subtitle-1'),
      ).not.toBeNull();
    });
  });

  it('aggregates speaking phrases from local session history for review', async () => {
    await jest.isolateModulesAsync(async () => {
      const { speakingSessionRepository } = jest.requireActual(
        '../src/features/speaking/repository/SpeakingSessionRepository',
      );

      await speakingSessionRepository.saveSession({
        scenarioId: 'speaking-coffee-order',
        transcriptNotes: 'Could I get a latte for here?',
        transcriptSegments: ['Could I get a latte', 'for here'],
        reflectionNotes: 'Need to slow down.',
        selectedPhrases: ['Could I get', 'for here'],
      });
      await speakingSessionRepository.saveSession({
        scenarioId: 'speaking-coffee-order',
        transcriptNotes: 'Could I get an iced coffee?',
        transcriptSegments: ['Could I get an iced coffee'],
        reflectionNotes: 'Better rhythm this time.',
        selectedPhrases: ['Could I get'],
      });

      const reviewPhrases = await speakingSessionRepository.getReviewPhrases();

      expect(reviewPhrases[0]?.phrase).toBe('Could I get');
      expect(reviewPhrases[0]?.occurrenceCount).toBe(2);
      expect(reviewPhrases[0]?.scenarioTitle).toBe('Ordering coffee');
      expect(
        await speakingSessionRepository.getReviewPhraseById('speaking-coffee-order:Could I get'),
      ).not.toBeNull();
    });
  });

  it('stores done and snooze actions for local review items', async () => {
    await jest.isolateModulesAsync(async () => {
      const { reviewActionRepository } = jest.requireActual(
        '../src/features/review/repository/ReviewActionRepository',
      );

      await reviewActionRepository.snooze('subtitle', 'media-city-routine-subtitle-1', 1);
      await reviewActionRepository.markDone('speaking', 'speaking-coffee-order:Could I get', 1);

      const subtitleAction = await reviewActionRepository.getAction(
        'subtitle',
        'media-city-routine-subtitle-1',
      );
      const speakingAction = await reviewActionRepository.getAction(
        'speaking',
        'speaking-coffee-order:Could I get',
      );

      expect(subtitleAction?.snoozeCount).toBe(1);
      expect(speakingAction?.completedCount).toBe(1);
    });
  });
});
