import type { ReviewStage } from '@features/vocabulary/types';

export type ReviewSourceType = 'vocabulary' | 'ipa' | 'subtitle' | 'speaking';

export interface ReviewItem {
  id: string;
  sourceType: ReviewSourceType;
  sourceId: string;
  title: string;
  subtitle?: string;
  stage: ReviewStage;
  dueAt: string | null;
  streak: number;
  masteryLevel: number;
}

export interface ReviewStats {
  totalItems: number;
  dueToday: number;
  bestStreak: number;
}

export interface ReviewDashboardData {
  dueItems: ReviewItem[];
  stats: ReviewStats;
}
