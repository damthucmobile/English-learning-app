import React, { memo } from 'react';
import {
  ScrollView,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@hooks/useTheme';

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
  showsVerticalScrollIndicator?: boolean;
}

export const Screen = memo(
  ({
    children,
    scrollable = false,
    edges = ['top', 'left', 'right'],
    style,
    contentContainerStyle,
    keyboardShouldPersistTaps = 'handled',
    showsVerticalScrollIndicator = false,
  }: ScreenProps) => {
    const { colors } = useTheme();

    if (!scrollable) {
      return (
        <SafeAreaView
          edges={edges}
          style={[styles.base, { backgroundColor: colors.background }, style]}
        >
          <View style={[styles.fill, contentContainerStyle]}>{children}</View>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView
        edges={edges}
        style={[styles.base, { backgroundColor: colors.background }, style]}
      >
        <ScrollView
          contentContainerStyle={contentContainerStyle}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  },
);

Screen.displayName = 'Screen';

const styles = {
  base: {
    flex: 1,
  } as ViewStyle,
  fill: {
    flex: 1,
  } as ViewStyle,
};

export default Screen;
