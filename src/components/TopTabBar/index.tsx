import React from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { scale } from '@utils/scale';

export const TopTabBar = ({ state, descriptors, navigation }: MaterialTopTabBarProps) => {
  const { borderRadius, colors, spacing } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.tabBarBackground,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const isFocused = state.index === index;
          const label =
            typeof descriptor.options.tabBarLabel === 'string'
              ? descriptor.options.tabBarLabel
              : typeof descriptor.options.title === 'string'
                ? descriptor.options.title
                : route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={descriptor.options.tabBarAccessibilityLabel}
              activeOpacity={0.82}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[
                styles.tab,
                {
                  backgroundColor: isFocused ? colors.primaryLight : colors.surfaceSecondary,
                  borderRadius: borderRadius.full,
                  borderColor: isFocused ? colors.borderFocused : colors.border,
                  marginRight: spacing[2],
                },
              ]}
            >
              <AppText
                variant="labelSm"
                color={isFocused ? colors.primary : colors.textSecondary}
                style={styles.tabLabel}
                numberOfLines={1}
              >
                {label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingTop: scale(8),
    paddingBottom: scale(10),
  } as ViewStyle,
  scrollContent: {
    paddingHorizontal: scale(20),
  } as ViewStyle,
  tab: {
    minHeight: scale(38),
    paddingHorizontal: scale(16),
    paddingVertical: scale(8),
    justifyContent: 'center',
    borderWidth: 1,
  } as ViewStyle,
  tabLabel: {
    lineHeight: scale(18),
  } as TextStyle,
});

export default TopTabBar;
