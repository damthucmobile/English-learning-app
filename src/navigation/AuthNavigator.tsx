import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AUTH_ROUTES } from '@constants/routes';
import type { AuthStackParamList } from './types';

// Lazy-load screens to reduce initial bundle parse time
const LoginScreen = React.lazy(() => import('@features/auth/screens/LoginScreen'));

const Stack = createNativeStackNavigator<AuthStackParamList>();

/**
 * Auth flow — shown to unauthenticated users.
 */
export const AuthNavigator = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_right',
    }}
  >
    <Stack.Screen name={AUTH_ROUTES.LOGIN} component={LoginScreen as React.ComponentType} />
  </Stack.Navigator>
);
