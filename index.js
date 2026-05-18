/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

const registerBackgroundMessageHandler = async () => {
  const [{ default: messaging }, { Logger }] = await Promise.all([
    import('@react-native-firebase/messaging'),
    import('./src/utils/logger'),
  ]);

  messaging().setBackgroundMessageHandler(async remoteMessage => {
    Logger.info('Background FCM message received', remoteMessage.messageId, 'Notifications');
  });
};

AppRegistry.registerComponent(appName, () => App);
void registerBackgroundMessageHandler();
