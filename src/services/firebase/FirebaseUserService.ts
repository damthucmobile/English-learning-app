import firestore from '@react-native-firebase/firestore';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { Logger } from '@utils/logger';
import type { AuthUserProfile } from './types';

const USERS_COLLECTION = 'users';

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
    const existing = await this.getProfile(user.uid);
    const profile = existing ?? this.buildProfile(user);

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

    Logger.info('Firebase user profile ensured', user.uid, 'FirebaseUser');
    return (await this.getProfile(user.uid)) ?? this.buildProfile(user, profile);
  }

  async upsertProfile(profile: AuthUserProfile): Promise<void> {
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
  }

  async upsertMessagingToken(userId: string, token: string): Promise<void> {
    await this.collection().doc(userId).set(
      {
        fcmToken: token,
        updatedAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    Logger.info('Firebase messaging token synced', userId, 'FirebaseUser');
  }
}

export const firebaseUserService = new FirebaseUserService();
