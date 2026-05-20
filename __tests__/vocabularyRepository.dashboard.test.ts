import type {
  ReviewSchedule,
  VocabularyItem,
  VocabularyPreview,
} from '../src/features/vocabulary/types';

const mockInit = jest.fn();
const mockListVocabulary = jest.fn();
const mockListReviews = jest.fn();
const mockGetReviewByVocabularyId = jest.fn();
const mockSaveVocabularyItem = jest.fn();
const mockSaveReviewSchedule = jest.fn();
const mockWithTransaction = jest.fn();
const mockSyncScheduledReminders = jest.fn();
const mockSyncIfOnline = jest.fn();
const mockLookupWord = jest.fn();

const vocabularyStore = new Map<string, VocabularyItem>();
const reviewStore = new Map<string, ReviewSchedule>();

jest.mock('@services/firebase', () => ({
  firebaseAuthService: {
    currentUserId: 'user-1',
  },
}));

jest.mock('@services/localdb', () => ({
  localDatabaseService: {
    init: (...args: unknown[]) => mockInit(...args),
    listVocabulary: (...args: unknown[]) => mockListVocabulary(...args),
    listReviews: (...args: unknown[]) => mockListReviews(...args),
    getReviewByVocabularyId: (...args: unknown[]) => mockGetReviewByVocabularyId(...args),
    saveVocabularyItem: (...args: unknown[]) => mockSaveVocabularyItem(...args),
    saveReviewSchedule: (...args: unknown[]) => mockSaveReviewSchedule(...args),
    withTransaction: (...args: unknown[]) => mockWithTransaction(...args),
  },
}));

jest.mock('@services/sync', () => ({
  offlineSyncService: {
    syncScheduledReminders: (...args: unknown[]) => mockSyncScheduledReminders(...args),
    syncIfOnline: (...args: unknown[]) => mockSyncIfOnline(...args),
  },
}));

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    ENVIRONMENT: 'test',
  },
}));

jest.mock('../src/features/vocabulary/services/dictionaryService', () => ({
  dictionaryService: {
    lookupWord: (...args: unknown[]) => mockLookupWord(...args),
  },
}));

const { vocabularyRepository } = jest.requireActual(
  '../src/features/vocabulary/repository/VocabularyRepository',
);

const buildPreview = (word: string): VocabularyPreview => ({
  word,
  phonetic: '/test/',
  audio: 'https://audio.test/example.mp3',
  summaryMeaning: 'bai kiem tra',
  partOfSpeech: 'noun',
  meanings: ['bai kiem tra'],
  examples: ['This is a test word.'],
  synonyms: ['sample'],
  antonyms: ['counterexample'],
});

describe('vocabularyRepository dashboard stats', () => {
  beforeEach(() => {
    vocabularyStore.clear();
    reviewStore.clear();
    jest.clearAllMocks();

    mockInit.mockResolvedValue(undefined);
    mockListVocabulary.mockImplementation(async () => Array.from(vocabularyStore.values()));
    mockListReviews.mockImplementation(async () => Array.from(reviewStore.values()));
    mockGetReviewByVocabularyId.mockImplementation(
      async (_userId: string, vocabularyId: string) => {
        return (
          Array.from(reviewStore.values()).find(review => review.vocabularyId === vocabularyId) ??
          null
        );
      },
    );
    mockSaveVocabularyItem.mockImplementation(
      async (_userId: string, item: VocabularyItem, syncStatus: VocabularyItem['syncStatus']) => {
        vocabularyStore.set(item.id, { ...item, syncStatus });
      },
    );
    mockSaveReviewSchedule.mockImplementation(
      async (_userId: string, review: ReviewSchedule, syncStatus: ReviewSchedule['syncStatus']) => {
        reviewStore.set(review.id, { ...review, syncStatus });
      },
    );
    mockWithTransaction.mockImplementation(async (work: () => Promise<void>) => work());
    mockSyncScheduledReminders.mockResolvedValue(undefined);
    mockSyncIfOnline.mockResolvedValue(undefined);
    mockLookupWord.mockImplementation(async (word: string) => buildPreview(word));
  });

  it('keeps saved and due stats tight after saving a new word', async () => {
    await vocabularyRepository.saveVocabulary(buildPreview('steady'), []);

    const dashboard = await vocabularyRepository.getDashboardData('en');

    expect(dashboard.stats.totalSaved).toBe(1);
    expect(dashboard.stats.dueToday).toBe(1);
    expect(dashboard.stats.unremembered).toBe(0);
    expect(dashboard.stats.mastered).toBe(0);
  });

  it('counts a failed review as unremembered', async () => {
    const saved = await vocabularyRepository.saveVocabulary(buildPreview('steady'), []);

    await vocabularyRepository.submitReview(saved.id, false);

    const dashboard = await vocabularyRepository.getDashboardData('en');

    expect(dashboard.reviewStageByVocabularyId[saved.id]).toBe('first_learn');
    expect(dashboard.stats.totalSaved).toBe(1);
    expect(dashboard.stats.dueToday).toBe(1);
    expect(dashboard.stats.unremembered).toBe(1);
    expect(dashboard.stats.mastered).toBe(0);
  });

  it('removes a word from unremembered after marking it known', async () => {
    const saved = await vocabularyRepository.saveVocabulary(buildPreview('steady'), []);

    await vocabularyRepository.submitReview(saved.id, false);
    await vocabularyRepository.setVocabularyKnownState(saved.id, true);

    const dashboard = await vocabularyRepository.getDashboardData('en');

    expect(dashboard.reviewStageByVocabularyId[saved.id]).toBe('mastered');
    expect(dashboard.stats.totalSaved).toBe(1);
    expect(dashboard.stats.dueToday).toBe(0);
    expect(dashboard.stats.unremembered).toBe(0);
    expect(dashboard.stats.mastered).toBe(1);
  });
});
