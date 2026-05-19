import { Storage } from '@utils/storage';
import type { ReviewSourceType } from '../types';

const REVIEW_ACTION_STORAGE_KEY = 'review_actions_v1';

interface ReviewActionState {
  sourceType: ReviewSourceType;
  sourceId: string;
  nextReviewAt: string;
  completedCount: number;
  snoozeCount: number;
  updatedAt: string;
}

class ReviewActionRepository {
  private buildKey(sourceType: ReviewSourceType, sourceId: string): string {
    return `${sourceType}:${sourceId}`;
  }

  private async readActionMap(): Promise<Record<string, ReviewActionState>> {
    return (await Storage.get<Record<string, ReviewActionState>>(REVIEW_ACTION_STORAGE_KEY)) ?? {};
  }

  private async writeActionMap(actionMap: Record<string, ReviewActionState>): Promise<void> {
    await Storage.set(REVIEW_ACTION_STORAGE_KEY, actionMap);
  }

  async getAction(
    sourceType: ReviewSourceType,
    sourceId: string,
  ): Promise<ReviewActionState | null> {
    const actionMap = await this.readActionMap();
    return actionMap[this.buildKey(sourceType, sourceId)] ?? null;
  }

  async markDone(sourceType: ReviewSourceType, sourceId: string, days = 2): Promise<void> {
    const actionMap = await this.readActionMap();
    const actionKey = this.buildKey(sourceType, sourceId);
    const previous = actionMap[actionKey];
    const nextReviewAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    await this.writeActionMap({
      ...actionMap,
      [actionKey]: {
        sourceType,
        sourceId,
        nextReviewAt,
        completedCount: (previous?.completedCount ?? 0) + 1,
        snoozeCount: previous?.snoozeCount ?? 0,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  async snooze(sourceType: ReviewSourceType, sourceId: string, hours = 6): Promise<void> {
    const actionMap = await this.readActionMap();
    const actionKey = this.buildKey(sourceType, sourceId);
    const previous = actionMap[actionKey];
    const nextReviewAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

    await this.writeActionMap({
      ...actionMap,
      [actionKey]: {
        sourceType,
        sourceId,
        nextReviewAt,
        completedCount: previous?.completedCount ?? 0,
        snoozeCount: (previous?.snoozeCount ?? 0) + 1,
        updatedAt: new Date().toISOString(),
      },
    });
  }
}

export const reviewActionRepository = new ReviewActionRepository();
