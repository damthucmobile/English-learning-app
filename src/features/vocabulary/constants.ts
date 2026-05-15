import type { TopicItem } from './types';

const now = new Date().toISOString();

export const DICTIONARY_API_BASE_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en';
export const TRANSLATION_API_BASE_URL = 'https://translate.googleapis.com/translate_a/single';

export const VOCABULARY_STORAGE_KEYS = {
  topics: '@vocabulary/topics',
  vocabulary: '@vocabulary/items',
  reviews: '@vocabulary/reviews',
} as const;

export const DEFAULT_TOPICS: TopicItem[] = [
  { id: 'travel', name: 'Travel', color: '#2563EB', createdAt: now, updatedAt: now },
  { id: 'business', name: 'Business', color: '#0F766E', createdAt: now, updatedAt: now },
  { id: 'daily-life', name: 'Daily Life', color: '#EA580C', createdAt: now, updatedAt: now },
  { id: 'technology', name: 'Technology', color: '#7C3AED', createdAt: now, updatedAt: now },
  { id: 'ielts', name: 'IELTS', color: '#DC2626', createdAt: now, updatedAt: now },
  { id: 'toeic', name: 'TOEIC', color: '#0891B2', createdAt: now, updatedAt: now },
  { id: 'movies', name: 'Movies', color: '#CA8A04', createdAt: now, updatedAt: now },
] as const;

export const TOPIC_KEYWORDS: Record<string, string[]> = {
  travel: ['travel', 'trip', 'journey', 'flight', 'hotel', 'passport', 'tour', 'vacation'],
  business: ['business', 'office', 'career', 'finance', 'meeting', 'manager', 'company'],
  'daily-life': ['daily', 'home', 'family', 'food', 'school', 'shopping', 'routine', 'life'],
  technology: ['technology', 'computer', 'internet', 'software', 'device', 'digital', 'app'],
  ielts: ['ielts', 'academic', 'essay', 'band', 'exam'],
  toeic: ['toeic', 'workplace', 'email', 'customer', 'schedule'],
  movies: ['movie', 'film', 'cinema', 'actor', 'scene', 'script', 'drama'],
} as const;

export const STAGE_LABELS = {
  first_learn: 'First learn',
  review_1: 'Review 1',
  review_2: 'Review 2',
  review_3: 'Review 3',
  review_4: 'Review 4',
  mastered: 'Mastered',
} as const;
