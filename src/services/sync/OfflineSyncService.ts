import NetInfo from '@react-native-community/netinfo';
import { AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native';
import type { ReviewSchedule, VocabularyItem } from '@features/vocabulary/types';
import { notificationService } from '@services/notification';
import { Logger } from '@utils/logger';
import {
  firebaseUserService,
  firebaseVocabularyService,
  type AuthUserProfile,
  type SyncStatus,
} from '@services/firebase';
import { localDatabaseService } from '@services/localdb';

const FULL_SYNC_COOLDOWN_MS = 2 * 60 * 1000;

type SyncOptions = {
  pullRemote?: boolean;
  forcePull?: boolean;
};

const isRemoteNewer = (localUpdatedAt: string, remoteUpdatedAt: string): boolean =>
  new Date(remoteUpdatedAt).getTime() > new Date(localUpdatedAt).getTime();

const mergeByLatest = <T extends { id: string; updatedAt: string; syncStatus?: SyncStatus }>(
  localItems: T[],
  remoteItems: T[],
): T[] => {
  const result = new Map<string, T>();

  remoteItems.forEach(item => result.set(item.id, { ...item, syncStatus: 'synced' }));

  localItems.forEach(item => {
    const remote = result.get(item.id);

    if (!remote) {
      result.set(
        item.id,
        item.syncStatus === 'pending' ? item : { ...item, syncStatus: 'pending' },
      );
      return;
    }

    if (item.syncStatus === 'pending') {
      result.set(item.id, item);
      return;
    }

    if (isRemoteNewer(item.updatedAt, remote.updatedAt)) {
      result.set(item.id, remote);
      return;
    }

    if (new Date(item.updatedAt).getTime() > new Date(remote.updatedAt).getTime()) {
      result.set(item.id, { ...item, syncStatus: 'pending' });
      return;
    }

    result.set(item.id, item);
  });

  return Array.from(result.values()).sort(
    (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
  );
};

class OfflineSyncService {
  private unsubscribeNetInfo: (() => void) | null = null;
  private appStateSubscription: NativeEventSubscription | null = null;
  private getCurrentUserId: (() => string | null) | null = null;
  private appState: AppStateStatus = AppState.currentState;
  private lastFullSyncAt = new Map<string, number>();
  private syncingUsers = new Set<string>();

  private triggerAutoSync(forcePull = false): void {
    const userId = this.getCurrentUserId?.();

    if (!userId) {
      return;
    }

    this.syncIfOnline(userId, { pullRemote: true, forcePull }).catch(error => {
      Logger.error('Automatic sync failed', error, 'OfflineSync');
    });
  }

  private shouldPullRemoteSnapshot(userId: string, forcePull: boolean): boolean {
    if (forcePull) {
      return true;
    }

    const lastFullSync = this.lastFullSyncAt.get(userId);
    if (!lastFullSync) {
      return true;
    }

    return Date.now() - lastFullSync >= FULL_SYNC_COOLDOWN_MS;
  }

  private isPermissionDenied(error: unknown): boolean {
    const firestoreError = error as { code?: string; userInfo?: { code?: string } } | undefined;
    const code = firestoreError?.code ?? firestoreError?.userInfo?.code;
    return code === 'firestore/permission-denied' || code === 'permission-denied';
  }

  async init(getCurrentUserId: () => string | null): Promise<void> {
    await localDatabaseService.init();
    this.getCurrentUserId = getCurrentUserId;

    if (this.unsubscribeNetInfo) {
      return;
    }

    this.unsubscribeNetInfo = NetInfo.addEventListener(state => {
      const online = Boolean(state.isConnected) && state.isInternetReachable !== false;
      const userId = getCurrentUserId();

      if (online && userId) {
        this.syncIfOnline(userId, { pullRemote: true, forcePull: true }).catch(error => {
          Logger.error('Network resume sync failed', error, 'OfflineSync');
        });
      }
    });

    this.appStateSubscription = AppState.addEventListener('change', nextAppState => {
      const becameActive = this.appState.match(/inactive|background/) && nextAppState === 'active';
      this.appState = nextAppState;

      if (becameActive) {
        this.triggerAutoSync();
      }
    });
  }

  dispose(): void {
    this.unsubscribeNetInfo?.();
    this.unsubscribeNetInfo = null;
    this.appStateSubscription?.remove();
    this.appStateSubscription = null;

    this.getCurrentUserId = null;
    this.lastFullSyncAt.clear();
  }

  private async isOnline(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return Boolean(state.isConnected) && state.isInternetReachable !== false;
  }

  async syncIfOnline(userId: string, options: SyncOptions = {}): Promise<boolean> {
    if (!userId || this.syncingUsers.has(userId)) {
      return false;
    }

    if (!(await this.isOnline())) {
      return false;
    }

    this.syncingUsers.add(userId);

    try {
      await this.pushPendingChanges(userId);

      if (options.pullRemote && this.shouldPullRemoteSnapshot(userId, options.forcePull ?? false)) {
        await this.pullRemoteSnapshot(userId);
        this.lastFullSyncAt.set(userId, Date.now());
        await this.pushPendingChanges(userId);
      }

      await this.syncScheduledReminders(userId);
      Logger.info('Offline sync completed', userId, 'OfflineSync');
      return true;
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied remote sync; continuing with local data',
        { userId },
        'OfflineSync',
      );
      return false;
    } finally {
      this.syncingUsers.delete(userId);
    }
  }

  async syncScheduledReminders(userId: string): Promise<void> {
    const reminders = await localDatabaseService.listScheduledReviewReminders(userId);
    await notificationService.syncReviewReminders(reminders);
  }

  private async pushPendingChanges(userId: string): Promise<void> {
    const [profile, pendingVocabulary, pendingReviews] = await Promise.all([
      localDatabaseService.getUserProfile(userId),
      localDatabaseService.listPendingVocabulary(userId),
      localDatabaseService.listPendingReviews(userId),
    ]);

    if (profile && profile.syncStatus !== 'synced') {
      await firebaseUserService.upsertProfile(profile);
      await localDatabaseService.upsertUserProfile(
        { ...profile, lastSyncedAt: new Date().toISOString(), syncStatus: 'synced' },
        'synced',
      );
    }

    if (pendingVocabulary.length > 0) {
      const vocabularySynced = await firebaseVocabularyService.upsertVocabularyItems(
        userId,
        pendingVocabulary,
      );

      if (vocabularySynced) {
        await localDatabaseService.markVocabularySynced(
          userId,
          pendingVocabulary.map(item => item.id),
        );
      }
    }

    if (pendingReviews.length > 0) {
      const reviewsSynced = await firebaseVocabularyService.upsertReviewSchedules(
        userId,
        pendingReviews,
      );

      if (reviewsSynced) {
        await localDatabaseService.markReviewsSynced(
          userId,
          pendingReviews.map(review => review.id),
        );
      }
    }
  }

  private async pullRemoteSnapshot(userId: string): Promise<void> {
    const [
      localProfile,
      remoteProfile,
      localVocabulary,
      remoteVocabulary,
      localReviews,
      remoteReviews,
    ] = await Promise.all([
      localDatabaseService.getUserProfile(userId),
      firebaseUserService.getProfile(userId),
      localDatabaseService.listVocabulary(userId),
      firebaseVocabularyService.getVocabulary(userId),
      localDatabaseService.listReviews(userId),
      firebaseVocabularyService.getReviews(userId),
    ]);

    const resolvedProfile = this.resolveProfile(localProfile, remoteProfile);

    if (resolvedProfile) {
      await localDatabaseService.upsertUserProfile(
        resolvedProfile,
        resolvedProfile.syncStatus ?? 'synced',
      );
    }

    const mergedVocabulary = mergeByLatest<VocabularyItem>(localVocabulary, remoteVocabulary);
    const mergedReviews = mergeByLatest<ReviewSchedule>(localReviews, remoteReviews);

    await localDatabaseService.replaceVocabularySnapshot(userId, mergedVocabulary);
    await localDatabaseService.replaceReviewSnapshot(userId, mergedReviews);
  }

  private resolveProfile(
    localProfile: AuthUserProfile | null,
    remoteProfile: AuthUserProfile | null,
  ): AuthUserProfile | null {
    if (!localProfile && !remoteProfile) {
      return null;
    }

    if (!localProfile) {
      return remoteProfile ? { ...remoteProfile, syncStatus: 'synced' } : null;
    }

    if (!remoteProfile) {
      return localProfile;
    }

    if (localProfile.syncStatus === 'pending') {
      return localProfile;
    }

    return isRemoteNewer(localProfile.updatedAt, remoteProfile.updatedAt)
      ? { ...remoteProfile, syncStatus: 'synced' }
      : localProfile;
  }
}

export const offlineSyncService = new OfflineSyncService();
