/**
 * Root application component.
 *
 * Provider hierarchy (outermost → innermost):
 *  GestureHandlerRootView   — required by react-native-gesture-handler
 *  SafeAreaProvider         — safe area insets
 *  PersistGate              — blocks render until redux-persist rehydrates
 *  Provider (Redux)         — Redux store
 *  RootNavigator            — React Navigation
 */
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MenuProvider } from 'react-native-popup-menu';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { useFirebaseSession, useNotificationReminderGuard, useOfflineSync } from '@hooks/index';
import { store, persistor } from '@store/index';
import { RootNavigator } from '@navigation/RootNavigator';
import { Loader } from '@components/Loader';
import { ToastProvider } from '@src/components';
import { useI18n } from '@src/i18n';
import { StyleSheet } from 'react-native';

const AppRuntime = () => {
  useOfflineSync();
  useFirebaseSession();
  useNotificationReminderGuard();

  return <RootNavigator />;
};

const App = () => {
  const { t } = useI18n();

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <Provider store={store}>
          {/* PersistGate delays rendering until the Redux state is rehydrated from disk */}
          <PersistGate
            loading={<Loader visible message={t('common_loading')} />}
            persistor={persistor}
          >
            <MenuProvider>
              <ToastProvider>
                <AppRuntime />
              </ToastProvider>
            </MenuProvider>
          </PersistGate>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({ flex: { flex: 1 } });

export default App;
