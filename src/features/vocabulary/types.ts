import type { TranslationKey } from '@src/i18n';

export const REVIEW_STAGE_ORDER = [
  'first_learn',
  'review_1',
  'review_2',
  'review_3',
  'review_4',
  'mastered',
] as const;

export type ReviewStage = (typeof REVIEW_STAGE_ORDER)[number];

export interface VocabularyItem {
  id: string;
  word: string;
  phonetic: string;
  audio: string;
  meanings: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  topicIds: string[];
  createdAt: string;
  updatedAt: string;
  reminderEnabled?: boolean;
  reminderAt?: string | null;
  lastSyncedAt?: string | null;
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface TopicItem {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSchedule {
  id: string;
  vocabularyId: string;
  stage: ReviewStage;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
  correctCount: number;
  wrongCount: number;
  streak: number;
  masteryLevel: number;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string | null;
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface VocabularyPreview {
  word: string;
  phonetic: string;
  audio: string;
  summaryMeaning: string;
  partOfSpeech?: string;
  meanings: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
}

export interface ReviewQueueItem {
  vocabulary: VocabularyItem;
  review: ReviewSchedule;
}

export interface VocabularyDetailData {
  vocabulary: VocabularyItem;
  review: ReviewSchedule | null;
  topics: TopicItem[];
}

export interface LocalizedFeedbackMessage {
  key: TranslationKey;
  params?: Record<string, string | number>;
}

export interface PronunciationAssessment {
  score: number;
  transcript: string;
  feedback: LocalizedFeedbackMessage;
}

export interface SentenceAssessment {
  score: number;
  feedback: LocalizedFeedbackMessage[];
  normalizedSentence: string;
  usesTargetWord: boolean;
}

export interface VocabularyStats {
  totalSaved: number;
  dueToday: number;
  mastered: number;
  unremembered: number;
  masteryPercent: number;
  totalTopics: number;
}

export interface VocabularyDashboardData {
  topics: TopicItem[];
  vocabulary: VocabularyItem[];
  dueReviews: ReviewQueueItem[];
  reviewStageByVocabularyId: Record<string, ReviewStage>;
  stats: VocabularyStats;
}
