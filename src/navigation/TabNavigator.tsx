import React, { memo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { TabParamList } from './types';
import HomeScreen from '@features/home/screens/HomeScreen';
import VocabularyHomeScreen from '@features/vocabulary/screens/VocabularyHomeScreen';
import ProfileScreen from '@features/profile/screens/ProfileScreen';

const Tab = createBottomTabNavigator<TabParamList>();

interface TabIconProps {
  color: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

const TabIcon = ({ color, icon }: TabIconProps) => <Ionicons name={icon} size={20} color={color} />;

const renderHomeTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'home' : 'home-outline'} />
);

const renderVocabularyTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'book' : 'book-outline'} />
);

const renderProfileTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'person' : 'person-outline'} />
);

/**
 * Bottom tab bar for the authenticated app flow.
 * Extend by adding more Tab.Screen entries and corresponding icons.
 */
export const TabNavigator = memo(() => {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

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

  const vocabularyTabOptions = {
    tabBarLabel: t('tab_vocabulary'),
    tabBarIcon: renderVocabularyTabIcon,
    tabBarAccessibilityLabel: t('tab_vocabularyAccessibility'),
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.tabBarBackground,
            borderTopColor: colors.border,
            height: 56 + bottomInset,
            paddingBottom: bottomInset,
          },
        ],
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen name={TAB_ROUTES.HOME_TAB} component={HomeScreen} options={homeTabOptions} />
      <Tab.Screen
        name={TAB_ROUTES.VOCABULARY_TAB}
        component={VocabularyHomeScreen}
        options={vocabularyTabOptions}
      />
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
    paddingTop: 6,
  } as ViewStyle,
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  tabIcon: {} as TextStyle,
});
