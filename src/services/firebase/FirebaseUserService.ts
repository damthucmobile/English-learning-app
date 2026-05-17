import firestore from '@react-native-firebase/firestore';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { Logger } from '@utils/logger';
import type { AuthUserProfile } from './types';

const USERS_COLLECTION = 'users';

type FirestoreLikeError = {
  code?: string;
  message?: string;
  userInfo?: {
    code?: string;
    message?: string;
  };
};

const createDefaultName = (user: FirebaseAuthTypes.User): string => {
  if (user.displayName?.trim()) {
    return user.displayName.trim();
  }

  const emailPrefix = user.email?.split('@')[0]?.trim();
  return emailPrefix || 'Learner';
};

class FirebaseUserService {
  private collection() {
    return firestore().collection(USERS_COLLECTION);
  }

  private isPermissionDenied(error: unknown): boolean {
    const firestoreError = error as FirestoreLikeError | undefined;
    const code = firestoreError?.code ?? firestoreError?.userInfo?.code;
    return code === 'firestore/permission-denied' || code === 'permission-denied';
  }

  private buildPermissionDeniedProfile(
    user: FirebaseAuthTypes.User,
    overrides?: Partial<AuthUserProfile>,
  ): AuthUserProfile {
    return this.buildProfile(user, {
      ...overrides,
      lastSyncedAt: overrides?.lastSyncedAt ?? null,
      syncStatus: 'failed',
      updatedAt: new Date().toISOString(),
    });
  }

  buildProfile(
    user: FirebaseAuthTypes.User,
    overrides?: Partial<AuthUserProfile>,
  ): AuthUserProfile {
    const now = new Date().toISOString();

    return {
      id: user.uid,
      email: user.email ?? overrides?.email ?? '',
      name: overrides?.name ?? createDefaultName(user),
      avatar: user.photoURL ?? overrides?.avatar,
      locale: overrides?.locale ?? 'vi',
      fcmToken: overrides?.fcmToken ?? null,
      createdAt: overrides?.createdAt ?? now,
      updatedAt: overrides?.updatedAt ?? now,
      lastSyncedAt: overrides?.lastSyncedAt ?? now,
      syncStatus: overrides?.syncStatus ?? 'synced',
    };
  }

  async getProfile(userId: string): Promise<AuthUserProfile | null> {
    const snapshot = await this.collection().doc(userId).get();
    if (!snapshot.exists) {
      return null;
    }

    return snapshot.data() as AuthUserProfile;
  }

  async ensureUserProfile(user: FirebaseAuthTypes.User): Promise<AuthUserProfile> {
    let existing: AuthUserProfile | null = null;

    try {
      existing = await this.getProfile(user.uid);
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied reading user profile; using local fallback profile',
        { userId: user.uid },
        'FirebaseUser',
      );
      return this.buildPermissionDeniedProfile(user);
    }

    const profile = existing ?? this.buildProfile(user);

    try {
      await this.collection()
        .doc(user.uid)
        .set(
          {
            ...profile,
            avatar: user.photoURL ?? profile.avatar ?? null,
            email: user.email ?? profile.email,
            name: profile.name,
            updatedAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
            syncStatus: 'synced',
          },
          { merge: true },
        );
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied writing user profile; keeping local fallback profile',
        { userId: user.uid },
        'FirebaseUser',
      );
      return this.buildPermissionDeniedProfile(user, profile);
    }

    Logger.info('Firebase user profile ensured', user.uid, 'FirebaseUser');

    try {
      return (await this.getProfile(user.uid)) ?? this.buildProfile(user, profile);
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied re-reading user profile after sync; keeping local profile',
        { userId: user.uid },
        'FirebaseUser',
      );
      return this.buildPermissionDeniedProfile(user, profile);
    }
  }

  async upsertProfile(profile: AuthUserProfile): Promise<void> {
    try {
      await this.collection()
        .doc(profile.id)
        .set(
          {
            ...profile,
            updatedAt: new Date().toISOString(),
            lastSyncedAt: new Date().toISOString(),
            syncStatus: 'synced',
          },
          { merge: true },
        );
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied profile sync; skipping remote profile update',
        { userId: profile.id },
        'FirebaseUser',
      );
    }
  }

  async upsertMessagingToken(userId: string, token: string): Promise<void> {
    try {
      await this.collection().doc(userId).set(
        {
          fcmToken: token,
          updatedAt: new Date().toISOString(),
          lastSyncedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      Logger.info('Firebase messaging token synced', userId, 'FirebaseUser');
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied messaging token sync; skipping remote token update',
        { userId },
        'FirebaseUser',
      );
    }
  }
}

export const firebaseUserService = new FirebaseUserService();
