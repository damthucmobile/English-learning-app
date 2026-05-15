import AsyncStorage from '@react-native-async-storage/async-storage';
import { Logger } from '@utils/logger';
import { DEFAULT_TOPICS, TOPIC_KEYWORDS, VOCABULARY_STORAGE_KEYS } from '../constants';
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

  private async readCollection<T>(key: string, fallback: T): Promise<T> {
    const value = await AsyncStorage.getItem(key);
    if (!value) {
      return fallback;
    }

    try {
      return JSON.parse(value) as T;
    } catch (error) {
      Logger.error(`Failed to parse storage key: ${key}`, error, 'Vocabulary');
      return fallback;
    }
  }

  private async writeCollection<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  }

  async ensureDefaultTopics(): Promise<TopicItem[]> {
    const topics = await this.readCollection<TopicItem[]>(VOCABULARY_STORAGE_KEYS.topics, []);

    if (topics.length > 0) {
      return topics;
    }

    await this.writeCollection(VOCABULARY_STORAGE_KEYS.topics, DEFAULT_TOPICS);
    return [...DEFAULT_TOPICS];
  }

  async listTopics(): Promise<TopicItem[]> {
    return this.ensureDefaultTopics();
  }

  async listVocabulary(): Promise<VocabularyItem[]> {
    return this.readCollection<VocabularyItem[]>(VOCABULARY_STORAGE_KEYS.vocabulary, []);
  }

  async listReviews(): Promise<ReviewSchedule[]> {
    return this.readCollection<ReviewSchedule[]>(VOCABULARY_STORAGE_KEYS.reviews, []);
  }

  async saveVocabulary(preview: VocabularyPreview, topicIds: string[]): Promise<VocabularyItem> {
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
        };

    const nextVocabulary = existing
      ? vocabulary.map(item => (item.id === existing.id ? nextItem : item))
      : [nextItem, ...vocabulary];

    const nextReviews = reviews.some(review => review.vocabularyId === nextItem.id)
      ? reviews
      : [createInitialReviewSchedule(nextItem.id), ...reviews];

    await Promise.all([
      this.writeCollection(VOCABULARY_STORAGE_KEYS.vocabulary, nextVocabulary),
      this.writeCollection(VOCABULARY_STORAGE_KEYS.reviews, nextReviews),
    ]);

    return nextItem;
  }

  async submitReview(vocabularyId: string, isCorrect: boolean): Promise<void> {
    const reviews = await this.listReviews();
    const current = reviews.find(review => review.vocabularyId === vocabularyId);

    if (!current) {
      return;
    }

    const nextReviews = reviews.map(review =>
      review.vocabularyId === vocabularyId ? getNextReviewSchedule(review, isCorrect) : review,
    );

    await this.writeCollection(VOCABULARY_STORAGE_KEYS.reviews, nextReviews);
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
