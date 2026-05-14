import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { APP_ROUTES } from '@constants/routes';
import { TabNavigator } from './TabNavigator';
import type { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

/**
 * App flow — available to authenticated users only.
 */
export const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={APP_ROUTES.TABS} component={TabNavigator} />
  </Stack.Navigator>
);
