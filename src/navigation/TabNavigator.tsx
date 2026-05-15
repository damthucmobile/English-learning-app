import React, { memo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { TAB_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { TabParamList } from './types';
import HomeScreen from '@features/home/screens/HomeScreen';
import ProfileScreen from '@features/profile/screens/ProfileScreen';

const Tab = createBottomTabNavigator<TabParamList>();

interface TabIconProps {
  color: string;
  icon: string;
}

const getTabIconStyle = (color: string): TextStyle => ({
  ...styles.tabIcon,
  color,
});

const TabIcon = ({ color, icon }: TabIconProps) => (
  <Text style={getTabIconStyle(color)}>{icon}</Text>
);

const renderHomeTabIcon = ({ color }: { color: string }) => <TabIcon color={color} icon="🏠" />;

const renderProfileTabIcon = ({ color }: { color: string }) => <TabIcon color={color} icon="👤" />;

/**
 * Bottom tab bar for the authenticated app flow.
 * Extend by adding more Tab.Screen entries and corresponding icons.
 */
export const TabNavigator = memo(() => {
  const { colors } = useTheme();
  const { t } = useI18n();

  const homeTabOptions = {
    tabBarLabel: t('tab_home'),
    tabBarIcon: renderHomeTabIcon,
    tabBarAccessibilityLabel: t('tab_homeAccessibility'),
  };

  const profileTabOptions = {
    tabBarLabel: t('tab_profile'),
    tabBarIcon: renderProfileTabIcon,
    tabBarAccessibilityLabel: t('tab_profileAccessibility'),
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
        tabBarStyle: [
          styles.tabBar,
          { backgroundColor: colors.tabBarBackground, borderTopColor: colors.border },
        ],
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen name={TAB_ROUTES.HOME_TAB} component={HomeScreen} options={homeTabOptions} />
      <Tab.Screen
        name={TAB_ROUTES.PROFILE_TAB}
        component={ProfileScreen}
        options={profileTabOptions}
      />
    </Tab.Navigator>
  );
});

TabNavigator.displayName = 'TabNavigator';

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    height: 60,
    paddingBottom: 8,
  } as ViewStyle,
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  tabIcon: {
    fontSize: 20,
  } as TextStyle,
});
