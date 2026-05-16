export type SyncStatus = 'synced' | 'pending' | 'failed';

export interface AuthUserProfile {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  locale?: string;
  fcmToken?: string | null;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string | null;
  syncStatus?: SyncStatus;
}

export interface ScheduledReviewReminder {
  reviewId: string;
  vocabularyId: string;
  word: string;
  nextReviewAt: string;
  stage: string;
}

export interface SyncableEntity {
  id: string;
  updatedAt: string;
  syncStatus?: SyncStatus;
  lastSyncedAt?: string | null;
}
