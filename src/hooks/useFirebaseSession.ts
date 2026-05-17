import { useEffect } from 'react';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { clearAuth, setUser } from '@store/slices/authSlice';
import { notificationService } from '@services/notification';
import { firebaseAuthService, firebaseUserService } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { offlineSyncService } from '@services/sync';
import { Logger } from '@utils/logger';

export const useFirebaseSession = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribeAuth = firebaseAuthService.onAuthStateChanged(async user => {
      if (!user) {
        dispatch(clearAuth());
        return;
      }

      try {
        const profile = await firebaseUserService.ensureUserProfile(user);
        await localDatabaseService.upsertUserProfile(profile, profile.syncStatus ?? 'synced');
        dispatch(setUser(profile));

        const token = notificationService.currentToken ?? (await notificationService.getToken());
        if (token) {
          await firebaseUserService.upsertMessagingToken(profile.id, token);
          await localDatabaseService.upsertUserProfile(
            { ...profile, fcmToken: token, updatedAt: new Date().toISOString() },
            profile.syncStatus ?? 'synced',
          );
        }

        await offlineSyncService.syncIfOnline(profile.id, { pullRemote: true, forcePull: true });
      } catch (error) {
        Logger.error('Firebase session hydration failed', error, 'useFirebaseSession');
      }
    });

    const unsubscribeTokenRefresh = notificationService.onTokenRefresh(token => {
      const userId = firebaseAuthService.currentUserId;
      if (!userId) {
        return;
      }

      firebaseUserService
        .upsertMessagingToken(userId, token)
        .then(async () => {
          const localProfile = await localDatabaseService.getUserProfile(userId);
          if (!localProfile) {
            return;
          }

          await localDatabaseService.upsertUserProfile(
            { ...localProfile, fcmToken: token, updatedAt: new Date().toISOString() },
            'synced',
          );
        })
        .catch(error => {
          Logger.error('FCM token refresh sync failed', error, 'useFirebaseSession');
        });
    });

    return () => {
      unsubscribeAuth();
      unsubscribeTokenRefresh();
    };
  }, [dispatch]);
};
