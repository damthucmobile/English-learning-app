import { useEffect } from 'react';
import { firebaseAuthService } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { notificationService } from '@services/notification';
import { offlineSyncService } from '@services/sync';
import { Logger } from '@utils/logger';

export const useOfflineSync = () => {
  useEffect(() => {
    let mounted = true;

    const initialise = async () => {
      await localDatabaseService.init();
      await notificationService.init();
      if (!mounted) {
        return;
      }

      await offlineSyncService.init(() => firebaseAuthService.currentUserId);
    };

    initialise().catch(error => {
      Logger.error('Offline sync bootstrap failed', error, 'useOfflineSync');
    });

    return () => {
      mounted = false;
      offlineSyncService.dispose();
    };
  }, []);
};
