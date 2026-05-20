import React, { memo, useContext } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type KeyboardAvoidingViewProps,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { SafeAreaView, type Edge, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@hooks/useTheme';

type ScreenInsetMode = 'safe' | 'comfortable' | 'tab-bar';

interface ScreenInsetRule {
  mode?: ScreenInsetMode;
  min?: number;
  padding?: number;
}

interface ScreenContentInsets {
  top?: false | ScreenInsetRule;
  bottom?: false | ScreenInsetRule;
}

interface ScreenKeyboardAvoidingConfig {
  enabled?: boolean;
  behavior?: KeyboardAvoidingViewProps['behavior'];
  keyboardVerticalOffset?: number;
}

interface ScreenPaddingConfig {
  horizontal?: number;
  top?: number;
  bottom?: number;
}

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  scrollViewStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  header?: React.ReactNode;
  headerContainerStyle?: StyleProp<ViewStyle>;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
  showsVerticalScrollIndicator?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
  contentInsets?: ScreenContentInsets;
  keyboardAvoiding?: boolean | ScreenKeyboardAvoidingConfig;
  padded?: boolean | ScreenPaddingConfig;
}

/**
 * `contentInsets` lets screens opt into shared safe-area padding rules without
 * re-implementing inset math in each screen.
 *
 * Modes:
 * - `safe`: use the device safe area only
 * - `comfortable`: safe area + extra breathing room
 * - `tab-bar`: reserve space for whichever is larger: tab bar height or bottom inset
 *
 * Example:
 * contentInsets={{
 *   top: { mode: 'comfortable', min: 24, padding: 8 },
 *   bottom: { mode: 'tab-bar', min: 20, padding: 20 },
 * }}
 *
 * Set an edge to `false` when a screen needs to manage that side manually.
 *
 * `keyboardAvoiding` lets form screens opt into a shared KeyboardAvoidingView
 * wrapper without re-adding the same outer layout at screen level.
 *
 * `padded` keeps the outer screen full-bleed by default, while letting a screen
 * opt into shared content padding when it needs it.
 */

const resolveInsetPadding = ({
  rule,
  safeInset,
  tabBarHeight,
  edgeApplied,
  position,
}: {
  rule?: false | ScreenInsetRule;
  safeInset: number;
  tabBarHeight: number;
  edgeApplied: boolean;
  position: 'top' | 'bottom';
}) => {
  if (!rule) {
    return undefined;
  }

  const mode = rule.mode ?? 'safe';
  const padding = rule.padding ?? (mode === 'comfortable' ? 8 : 0);
  const fallbackMin = mode === 'comfortable' ? 24 : 0;
  const min = rule.min ?? fallbackMin;
  const baseInset = mode === 'tab-bar' ? Math.max(tabBarHeight, safeInset) : safeInset;
  const targetPadding = Math.max(min, baseInset + padding);

  if (!edgeApplied) {
    return targetPadding;
  }

  if (position === 'bottom' && mode === 'tab-bar') {
    return Math.max(0, targetPadding - safeInset);
  }

  return Math.max(0, targetPadding - safeInset);
};

export const Screen = memo(
  ({
    children,
    scrollable = false,
    edges = ['left', 'right', 'bottom'],
    style,
    scrollViewStyle,
    contentContainerStyle,
    header,
    headerContainerStyle,
    keyboardShouldPersistTaps = 'handled',
    showsVerticalScrollIndicator = false,
    refreshControl,
    contentInsets,
    keyboardAvoiding = false,
    padded = false,
  }: ScreenProps) => {
    const { colors } = useTheme();
    const safeAreaInsets = useSafeAreaInsets();
    const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
    const keyboardAvoidingConfig =
      typeof keyboardAvoiding === 'boolean' ? { enabled: keyboardAvoiding } : keyboardAvoiding;
    const edgeSet = new Set(edges);
    const paddingConfig = typeof padded === 'boolean' ? null : padded;
    const resolvedPaddingStyle: ViewStyle | undefined = padded
      ? {
          paddingHorizontal: paddingConfig?.horizontal ?? 20,
          paddingTop: paddingConfig?.top ?? 0,
          paddingBottom: paddingConfig?.bottom ?? 0,
        }
      : undefined;
    const resolvedContentInsetStyle: ViewStyle = {
      ...(contentInsets?.top
        ? {
            paddingTop: resolveInsetPadding({
              rule: contentInsets.top,
              safeInset: safeAreaInsets.top,
              tabBarHeight,
              edgeApplied: edgeSet.has('top'),
              position: 'top',
            }),
          }
        : null),
      ...(contentInsets?.bottom
        ? {
            paddingBottom: resolveInsetPadding({
              rule: contentInsets.bottom,
              safeInset: safeAreaInsets.bottom,
              tabBarHeight,
              edgeApplied: edgeSet.has('bottom'),
              position: 'bottom',
            }),
          }
        : null),
    };

    const renderWithKeyboardAvoiding = (content: React.ReactNode) => {
      if (!keyboardAvoidingConfig?.enabled) {
        return content;
      }

      return (
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={
            keyboardAvoidingConfig.behavior ?? (Platform.OS === 'ios' ? 'padding' : undefined)
          }
          keyboardVerticalOffset={keyboardAvoidingConfig.keyboardVerticalOffset ?? 0}
        >
          {content}
        </KeyboardAvoidingView>
      );
    };

    if (!scrollable) {
      return renderWithKeyboardAvoiding(
        <SafeAreaView
          edges={edges}
          style={[styles.base, { backgroundColor: colors.background }, style]}
        >
          {header ? <View style={headerContainerStyle}>{header}</View> : null}
          <View
            style={[
              styles.fill,
              resolvedPaddingStyle,
              resolvedContentInsetStyle,
              contentContainerStyle,
            ]}
          >
            {children}
          </View>
        </SafeAreaView>,
      );
    }

    return renderWithKeyboardAvoiding(
      <SafeAreaView
        edges={edges}
        style={[styles.base, { backgroundColor: colors.background }, style]}
      >
        {header ? <View style={headerContainerStyle}>{header}</View> : null}
        <ScrollView
          style={[styles.fill, scrollViewStyle]}
          contentContainerStyle={[
            resolvedPaddingStyle,
            resolvedContentInsetStyle,
            contentContainerStyle,
          ]}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      </SafeAreaView>,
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
