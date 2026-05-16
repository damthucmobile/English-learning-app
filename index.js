/**
 * @format
 */

import messaging from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { Logger } from './src/utils/logger';

messaging().setBackgroundMessageHandler(async remoteMessage => {
  Logger.info('Background FCM message received', remoteMessage.messageId, 'Notifications');
});

AppRegistry.registerComponent(appName, () => App);
