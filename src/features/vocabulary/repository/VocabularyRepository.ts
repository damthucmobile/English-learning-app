import { firebaseAuthService } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { offlineSyncService } from '@services/sync';
import type { AppLanguage } from '@src/i18n';
import { Logger } from '@utils/logger';
import { DEFAULT_TOPICS, TOPIC_KEYWORDS } from '../constants';
import { createInitialReviewSchedule, getNextReviewSchedule, isDueToday } from '../utils/srs';
import { isReviewUnremembered } from '../utils/reviewStatus';
import { dictionaryService } from '../services/dictionaryService';
import { practiceEvaluationService } from '../services/practiceEvaluationService';
import type {
  PronunciationAssessment,
  ReviewQueueItem,
  ReviewSchedule,
  SentenceAssessment,
  TopicItem,
  VocabularyDetailData,
  VocabularyDashboardData,
  VocabularyItem,
  VocabularyPreview,
} from '../types';

const normalizeWordKey = (value: string): string => {
  const normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || 'untitled';
};

const mergeUniqueStrings = (existing: string[], incoming: string[]): string[] => {
  const deduped = new Map<string, string>();

  [...existing, ...incoming].forEach(item => {
    const trimmed = item.trim();
    if (!trimmed) {
      return;
    }

    const key = trimmed.toLocaleLowerCase();
    if (!deduped.has(key)) {
      deduped.set(key, trimmed);
    }
  });

  return Array.from(deduped.values());
};

const pickPreferredValue = (incoming: string, existing: string): string => {
  const trimmedIncoming = incoming.trim();
  return trimmedIncoming || existing;
};

const createVocabularyId = (userId: string, word: string): string =>
  `vocab-${userId}-${normalizeWordKey(word)}`;

class VocabularyRepository {
  private meaningCache = new Map<string, string[]>();

  private async getRequiredUserId(): Promise<string> {
    await localDatabaseService.init();
    const userId = firebaseAuthService.currentUserId;

    if (!userId) {
      throw new Error('User must be authenticated to access vocabulary data.');
    }

    return userId;
  }

  private detectTopicIds(preview: VocabularyPreview): string[] {
    const searchableText = [
      preview.word,
      preview.summaryMeaning,
      ...preview.meanings,
      ...preview.examples,
      ...preview.synonyms,
      ...preview.antonyms,
    ]
      .join(' ')
      .toLowerCase();

    const detectedTopicIds = Object.entries(TOPIC_KEYWORDS)
      .filter(([, keywords]) => keywords.some(keyword => searchableText.includes(keyword)))
      .map(([topicId]) => topicId);

    if (detectedTopicIds.length > 0) {
      return detectedTopicIds;
    }

    return ['daily-life'];
  }

  private getMeaningCacheKey(word: string, language: AppLanguage): string {
    return `${language}:${normalizeWordKey(word)}`;
  }

  private invalidateMeaningCache(word: string): void {
    const normalizedWordKey = normalizeWordKey(word);

    for (const key of this.meaningCache.keys()) {
      if (key.endsWith(`:${normalizedWordKey}`) || key === `en:${normalizedWordKey}`) {
        this.meaningCache.delete(key);
      }
    }
  }

  private async resolveLocalizedVocabulary(
    item: VocabularyItem,
    language: AppLanguage,
  ): Promise<Pick<VocabularyItem, 'meanings' | 'phonetic' | 'audio'>> {
    const cacheKey = this.getMeaningCacheKey(item.word, language);
    const cached = this.meaningCache.get(cacheKey);

    const needsMetadataRefresh = !item.audio.trim() || !item.phonetic.trim();

    if (cached && !needsMetadataRefresh) {
      return {
        meanings: cached,
        phonetic: item.phonetic,
        audio: item.audio,
      };
    }

    try {
      const preview = await dictionaryService.lookupWord(item.word, language);
      const meanings = preview.meanings.length > 0 ? preview.meanings : item.meanings;
      this.meaningCache.set(cacheKey, meanings);
      return {
        meanings,
        phonetic: pickPreferredValue(preview.phonetic, item.phonetic),
        audio: pickPreferredValue(preview.audio, item.audio),
      };
    } catch (error) {
      Logger.warn(
        'Failed to localize saved vocabulary meanings; using stored meanings',
        { word: item.word, language, error },
        'VocabularyRepository',
      );
      return {
        meanings: item.meanings,
        phonetic: item.phonetic,
        audio: item.audio,
      };
    }
  }

  private async localizeVocabularyItems(
    vocabulary: VocabularyItem[],
    language: AppLanguage,
  ): Promise<VocabularyItem[]> {
    return Promise.all(
      vocabulary.map(async item => {
        const localized = await this.resolveLocalizedVocabulary(item, language);

        return {
          ...item,
          meanings: localized.meanings,
          phonetic: localized.phonetic,
          audio: localized.audio,
        };
      }),
    );
  }

  async ensureDefaultTopics(): Promise<TopicItem[]> {
    return [...DEFAULT_TOPICS];
  }

  async listTopics(): Promise<TopicItem[]> {
    return this.ensureDefaultTopics();
  }

  async listVocabulary(): Promise<VocabularyItem[]> {
    const userId = await this.getRequiredUserId();
    return localDatabaseService.listVocabulary(userId);
  }

  async listReviews(): Promise<ReviewSchedule[]> {
    const userId = await this.getRequiredUserId();
    return localDatabaseService.listReviews(userId);
  }

  async saveVocabulary(preview: VocabularyPreview, topicIds: string[]): Promise<VocabularyItem> {
    const userId = await this.getRequiredUserId();
    const now = new Date().toISOString();
    const vocabulary = await this.listVocabulary();
    const reviews = await this.listReviews();
    const resolvedTopicIds = topicIds.length > 0 ? topicIds : this.detectTopicIds(preview);
    const normalizedWordKey = normalizeWordKey(preview.word);
    const existing = vocabulary.find(item => normalizeWordKey(item.word) === normalizedWordKey);
    const vocabularyId = existing?.id ?? createVocabularyId(userId, preview.word);

    const nextItem: VocabularyItem = existing
      ? {
          ...existing,
          word: pickPreferredValue(preview.word, existing.word),
          phonetic: pickPreferredValue(preview.phonetic, existing.phonetic),
          audio: pickPreferredValue(preview.audio, existing.audio),
          meanings: mergeUniqueStrings(existing.meanings, preview.meanings),
          examples: mergeUniqueStrings(existing.examples, preview.examples),
          synonyms: mergeUniqueStrings(existing.synonyms, preview.synonyms),
          antonyms: mergeUniqueStrings(existing.antonyms, preview.antonyms),
          topicIds: Array.from(new Set([...existing.topicIds, ...resolvedTopicIds])),
          updatedAt: now,
          reminderEnabled: existing.reminderEnabled ?? true,
          reminderAt: existing.reminderAt ?? null,
          syncStatus: 'pending',
        }
      : {
          id: vocabularyId,
          word: preview.word.trim(),
          phonetic: preview.phonetic.trim(),
          audio: preview.audio.trim(),
          meanings: mergeUniqueStrings([], preview.meanings),
          examples: mergeUniqueStrings([], preview.examples),
          synonyms: mergeUniqueStrings([], preview.synonyms),
          antonyms: mergeUniqueStrings([], preview.antonyms),
          topicIds: resolvedTopicIds,
          createdAt: now,
          updatedAt: now,
          reminderEnabled: true,
          reminderAt: null,
          syncStatus: 'pending',
        };

    if (existing && existing.id !== vocabularyId) {
      Logger.info(
        'Vocabulary merged into existing entry using normalized key',
        { existingId: existing.id, normalizedWordKey },
        'VocabularyRepository',
      );
    }

    const existingReview = reviews.find(review => review.vocabularyId === nextItem.id);
    const review = existingReview
      ? existingReview
      : { ...createInitialReviewSchedule(nextItem.id), syncStatus: 'pending' as const };

    await localDatabaseService.withTransaction(async () => {
      await localDatabaseService.saveVocabularyItem(userId, nextItem, 'pending');
      await localDatabaseService.saveReviewSchedule(
        userId,
        existingReview
          ? { ...existingReview, syncStatus: existingReview.syncStatus ?? 'synced' }
          : review,
        existingReview?.syncStatus ?? 'pending',
      );
    });

    await offlineSyncService.syncScheduledReminders(userId);
    await offlineSyncService.syncIfOnline(userId, { pullRemote: false });

    this.invalidateMeaningCache(nextItem.word);

    return nextItem;
  }

  async submitReview(vocabularyId: string, isCorrect: boolean): Promise<void> {
    const userId = await this.getRequiredUserId();
    const reviews = await this.listReviews();
    const current = reviews.find(review => review.vocabularyId === vocabularyId);

    if (!current) {
      return;
    }

    const nextReviews = reviews.map(review =>
      review.vocabularyId === vocabularyId ? getNextReviewSchedule(review, isCorrect) : review,
    );

    const updatedReview = nextReviews.find(review => review.vocabularyId === vocabularyId);
    if (!updatedReview) {
      return;
    }

    await localDatabaseService.saveReviewSchedule(
      userId,
      { ...updatedReview, syncStatus: 'pending' },
      'pending',
    );
    await offlineSyncService.syncScheduledReminders(userId);
    await offlineSyncService.syncIfOnline(userId, { pullRemote: false });
  }

  async setVocabularyKnownState(vocabularyId: string, isKnown: boolean): Promise<void> {
    const userId = await this.getRequiredUserId();
    const now = new Date().toISOString();
    const current = await localDatabaseService.getReviewByVocabularyId(userId, vocabularyId);
    const baseReview = current ?? createInitialReviewSchedule(vocabularyId);

    const nextReview: ReviewSchedule = isKnown
      ? {
          ...baseReview,
          stage: 'mastered',
          nextReviewAt: null,
          lastReviewedAt: now,
          correctCount: Math.max(1, baseReview.correctCount),
          streak: Math.max(1, baseReview.streak),
          masteryLevel: 100,
          updatedAt: now,
          syncStatus: 'pending',
        }
      : {
          ...baseReview,
          stage: 'first_learn',
          nextReviewAt: now,
          lastReviewedAt: now,
          correctCount: 0,
          wrongCount: Math.max(1, baseReview.wrongCount),
          streak: 0,
          masteryLevel: 0,
          updatedAt: now,
          syncStatus: 'pending',
        };

    await localDatabaseService.saveReviewSchedule(userId, nextReview, 'pending');
    await offlineSyncService.syncScheduledReminders(userId);
    await offlineSyncService.syncIfOnline(userId, { pullRemote: false });
  }

  async deleteVocabulary(vocabularyId: string): Promise<void> {
    const userId = await this.getRequiredUserId();
    const vocabulary = await this.listVocabulary();
    const current = vocabulary.find(item => item.id === vocabularyId);

    if (!current) {
      return;
    }

    await localDatabaseService.withTransaction(async () => {
      await localDatabaseService.deleteReviewByVocabularyId(userId, vocabularyId);
      await localDatabaseService.deleteVocabularyItem(userId, vocabularyId);
    });

    await offlineSyncService.syncScheduledReminders(userId);
    this.invalidateMeaningCache(current.word);
  }

  async getVocabularyDetail(
    vocabularyId: string,
    language: AppLanguage,
  ): Promise<VocabularyDetailData> {
    const [topics, vocabulary, reviews] = await Promise.all([
      this.listTopics(),
      this.listVocabulary(),
      this.listReviews(),
    ]);

    const vocabularyItem = vocabulary.find(item => item.id === vocabularyId);
    if (!vocabularyItem) {
      throw new Error('Vocabulary item not found.');
    }

    const [localizedVocabulary] = await this.localizeVocabularyItems([vocabularyItem], language);
    const review = reviews.find(item => item.vocabularyId === vocabularyId) ?? null;
    const relatedTopics = topics.filter(topic => localizedVocabulary.topicIds.includes(topic.id));

    return {
      vocabulary: localizedVocabulary,
      review,
      topics: relatedTopics,
    };
  }

  evaluatePronunciation(word: string, transcripts: string[]): PronunciationAssessment {
    return practiceEvaluationService.evaluatePronunciation(word, transcripts);
  }

  evaluateSentence(word: string, sentence: string): SentenceAssessment {
    return practiceEvaluationService.evaluateSentence(word, sentence);
  }

  async getDashboardData(language: AppLanguage): Promise<VocabularyDashboardData> {
    const [topics, storedVocabulary, reviews] = await Promise.all([
      this.listTopics(),
      this.listVocabulary(),
      this.listReviews(),
    ]);

    const vocabulary = await this.localizeVocabularyItems(storedVocabulary, language);

    const vocabularyMap = new Map(vocabulary.map(item => [item.id, item]));
    const validReviews = reviews.filter(review => vocabularyMap.has(review.vocabularyId));
    const reviewStageByVocabularyId = Object.fromEntries(
      validReviews.map(review => [review.vocabularyId, review.stage]),
    );
    const dueReviews = validReviews
      .filter(review => isDueToday(review.nextReviewAt))
      .map(review => {
        const word = vocabularyMap.get(review.vocabularyId);

        if (!word) {
          return null;
        }

        return {
          review,
          vocabulary: word,
        } as ReviewQueueItem;
      })
      .filter((item): item is ReviewQueueItem => Boolean(item))
      .sort((left, right) => {
        const leftTime = left.review.nextReviewAt
          ? new Date(left.review.nextReviewAt).getTime()
          : 0;
        const rightTime = right.review.nextReviewAt
          ? new Date(right.review.nextReviewAt).getTime()
          : 0;
        return leftTime - rightTime;
      });

    return {
      topics,
      vocabulary: vocabulary.sort(
        (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      ),
      dueReviews,
      reviewStageByVocabularyId,
      stats: {
        totalSaved: vocabulary.length,
        dueToday: dueReviews.length,
        mastered: validReviews.filter(review => review.stage === 'mastered').length,
        unremembered: validReviews.filter(isReviewUnremembered).length,
        masteryPercent:
          vocabulary.length > 0
            ? Math.round(
                validReviews.reduce(
                  (total, review) => total + Math.max(0, Math.min(100, review.masteryLevel)),
                  0,
                ) / vocabulary.length,
              )
            : 0,
        totalTopics: topics.length,
      },
    };
  }
}

export const vocabularyRepository = new VocabularyRepository();
