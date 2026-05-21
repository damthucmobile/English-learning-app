import React, { memo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { TabParamList } from './types';
import LearnHubScreen from '@features/learn/screens/LearnHubScreen';
import ProfileScreen from '@features/profile/screens/ProfileScreen';
import VocabularySavedListScreen from '@src/features/vocabulary/screens/VocabularySavedListScreen';

const Tab = createBottomTabNavigator<TabParamList>();

interface TabIconProps {
  color: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

const TabIcon = ({ color, icon }: TabIconProps) => <Ionicons name={icon} size={20} color={color} />;

const renderHomeTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'home' : 'home-outline'} />
);

const renderLearnTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'book' : 'book-outline'} />
);

const renderReviewTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'refresh-circle' : 'refresh-circle-outline'} />
);

const renderSavedTabIcon = ({ color, focused }: { color: string; focused: boolean }) => (
  <TabIcon color={color} icon={focused ? 'bookmark' : 'bookmark-outline'} />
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

  const learnTabOptions = {
    tabBarLabel: t('tab_learn'),
    tabBarIcon: renderLearnTabIcon,
    tabBarAccessibilityLabel: t('tab_learnAccessibility'),
  };

  const reviewTabOptions = {
    tabBarLabel: t('tab_review'),
    tabBarIcon: renderReviewTabIcon,
    tabBarAccessibilityLabel: t('tab_reviewAccessibility'),
  };
  const savedTabOptions = {
    tabBarLabel: t('tab_saved'),
    tabBarIcon: renderSavedTabIcon,
    tabBarAccessibilityLabel: t('tab_savedAccessibility'),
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
      {/* <Tab.Screen name={TAB_ROUTES.HOME_TAB} component={HomeScreen} options={homeTabOptions} /> */}
      <Tab.Screen
        name={TAB_ROUTES.LEARN_TAB}
        component={LearnHubScreen}
        options={learnTabOptions}
      />
      {/* <Tab.Screen
        name={TAB_ROUTES.REVIEW_TAB}
        component={ReviewCenterScreen}
        options={reviewTabOptions}
      /> */}
      <Tab.Screen
        name={TAB_ROUTES.SAVED_TAB}
        component={VocabularySavedListScreen}
        options={savedTabOptions}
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
});
