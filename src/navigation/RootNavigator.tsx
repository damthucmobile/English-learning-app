import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROOT_ROUTES } from '@constants/routes';
import { useAppSelector } from '@hooks/useAppSelector';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { flushPendingAppNavigation, rootNavigationRef } from './navigationService';
import type { RootStackParamList } from './types';
import SplashScreen from '@features/splash/screens/SplashScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Root navigator — the single entry point for all navigation.
 *
 * Flow logic:
 *  → Splash  : always shown first (handles security checks + hydration)
 *  → Auth    : when user is not authenticated
 *  → App     : when user is authenticated
 *
 * The navigator reads auth state from Redux (persisted via redux-persist).
 * The Splash screen dispatches the auth check and navigates here when done.
 */
export const RootNavigator = () => {
  const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);

  useEffect(() => {
    flushPendingAppNavigation(isAuthenticated);
  }, [isAuthenticated]);

  return (
    <NavigationContainer
      ref={rootNavigationRef}
      onReady={() => {
        flushPendingAppNavigation(isAuthenticated);
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {/* Splash is always the first screen — it handles the initial routing logic */}
        <Stack.Screen name={ROOT_ROUTES.SPLASH} component={SplashScreen} />

        {isAuthenticated ? (
          <Stack.Screen
            name={ROOT_ROUTES.APP}
            component={AppNavigator}
            options={{ animation: 'fade' }}
          />
        ) : (
          <Stack.Screen
            name={ROOT_ROUTES.AUTH}
            component={AuthNavigator}
            options={{ animation: 'fade' }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
