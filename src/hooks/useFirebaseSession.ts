import { useEffect } from 'react';
import { InteractionManager } from 'react-native';
import { useAppDispatch } from '@hooks/useAppDispatch';
import { clearAuth, setUser } from '@store/slices/authSlice';
import { Logger } from '@utils/logger';

export const useFirebaseSession = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let cancelled = false;
    let unsubscribeAuth: () => void = () => undefined;
    let unsubscribeTokenRefresh: () => void = () => undefined;

    const bootstrap = async () => {
      const [firebaseModule, localdbModule, notificationModule, syncModule] = await Promise.all([
        import('@services/firebase'),
        import('@services/localdb'),
        import('@services/notification'),
        import('@services/sync'),
      ]);

      if (cancelled) {
        return;
      }

      const { firebaseAuthService, firebaseUserService } = firebaseModule;
      const { localDatabaseService } = localdbModule;
      const { notificationService } = notificationModule;
      const { offlineSyncService } = syncModule;

      unsubscribeAuth = firebaseAuthService.onAuthStateChanged(async user => {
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

      unsubscribeTokenRefresh = notificationService.onTokenRefresh(token => {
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
    };

    const interactionHandle = InteractionManager.runAfterInteractions(() => {
      bootstrap().catch(error => {
        Logger.error('Firebase session bootstrap failed', error, 'useFirebaseSession');
      });
    });

    return () => {
      cancelled = true;
      interactionHandle.cancel();
      unsubscribeAuth();
      unsubscribeTokenRefresh();
    };
  }, [dispatch]);
};
