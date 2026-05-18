import { useEffect } from 'react';
import { InteractionManager } from 'react-native';
import { Logger } from '@utils/logger';

export const useOfflineSync = () => {
  useEffect(() => {
    let mounted = true;
    let disposeOfflineSync: () => void = () => undefined;

    const initialise = async () => {
      const [
        { firebaseAuthService },
        { localDatabaseService },
        { notificationService },
        { offlineSyncService },
      ] = await Promise.all([
        import('@services/firebase'),
        import('@services/localdb'),
        import('@services/notification'),
        import('@services/sync'),
      ]);

      await localDatabaseService.init();
      await notificationService.init();
      if (!mounted) {
        return;
      }

      await offlineSyncService.init(() => firebaseAuthService.currentUserId);
      disposeOfflineSync = () => offlineSyncService.dispose();
    };

    const interactionHandle = InteractionManager.runAfterInteractions(() => {
      initialise().catch(error => {
        Logger.error('Offline sync bootstrap failed', error, 'useOfflineSync');
      });
    });

    return () => {
      mounted = false;
      interactionHandle.cancel();
      disposeOfflineSync();
    };
  }, []);
};
