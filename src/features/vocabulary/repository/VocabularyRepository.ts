import { firebaseAuthService } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { offlineSyncService } from '@services/sync';
import { Logger } from '@utils/logger';
import { DEFAULT_TOPICS, TOPIC_KEYWORDS } from '../constants';
import { createInitialReviewSchedule, getNextReviewSchedule, isDueToday } from '../utils/srs';
import type {
  ReviewQueueItem,
  ReviewSchedule,
  TopicItem,
  VocabularyDashboardData,
  VocabularyItem,
  VocabularyPreview,
} from '../types';

const createId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

class VocabularyRepository {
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
    const existing = vocabulary.find(
      item => item.word.toLowerCase() === preview.word.toLowerCase(),
    );

    const nextItem: VocabularyItem = existing
      ? {
          ...existing,
          phonetic: preview.phonetic,
          audio: preview.audio,
          meanings: preview.meanings,
          examples: preview.examples,
          synonyms: preview.synonyms,
          antonyms: preview.antonyms,
          topicIds: Array.from(new Set([...existing.topicIds, ...resolvedTopicIds])),
          updatedAt: now,
          reminderEnabled: existing.reminderEnabled ?? true,
          reminderAt: existing.reminderAt ?? null,
          syncStatus: 'pending',
        }
      : {
          id: createId('vocab'),
          word: preview.word,
          phonetic: preview.phonetic,
          audio: preview.audio,
          meanings: preview.meanings,
          examples: preview.examples,
          synonyms: preview.synonyms,
          antonyms: preview.antonyms,
          topicIds: resolvedTopicIds,
          createdAt: now,
          updatedAt: now,
          reminderEnabled: true,
          reminderAt: null,
          syncStatus: 'pending',
        };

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
    await offlineSyncService.syncIfOnline(userId);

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
    await offlineSyncService.syncIfOnline(userId);
  }

  async getDashboardData(): Promise<VocabularyDashboardData> {
    const [topics, vocabulary, reviews] = await Promise.all([
      this.listTopics(),
      this.listVocabulary(),
      this.listReviews(),
    ]);

    const vocabularyMap = new Map(vocabulary.map(item => [item.id, item]));
    const dueReviews = reviews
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
      stats: {
        totalSaved: vocabulary.length,
        dueToday: dueReviews.length,
        mastered: reviews.filter(review => review.stage === 'mastered').length,
        totalTopics: topics.length,
      },
    };
  }
}

export const vocabularyRepository = new VocabularyRepository();
