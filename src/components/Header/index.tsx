import React, { memo } from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, type TextVariant } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';

type HeaderIconName = React.ComponentProps<typeof Ionicons>['name'];

interface HeaderAction {
  key: string;
  icon: React.ReactNode;
  accessibilityLabel?: string;
  onPress?: () => void;
  variant?: 'button' | 'plain';
  containerStyle?: StyleProp<ViewStyle>;
}

interface HeaderGlyphProps {
  name: HeaderIconName;
  active?: boolean;
  size?: number;
}

interface HeaderAvatarProps {
  label: string;
  image?: React.ReactNode;
}

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  titleVariant?: TextVariant;
  align?: 'left' | 'center';
  leftSlot?: React.ReactNode;
  centerSlot?: React.ReactNode;
  actions?: HeaderAction[];
  showDivider?: boolean;
}

export const AppHeader = memo(
  ({
    title,
    subtitle,
    eyebrow,
    showBackButton = false,
    onBackPress,
    rightSlot,
    containerStyle,
    titleVariant = 'h3',
    align = 'center',
    leftSlot,
    centerSlot,
    actions,
    showDivider = false,
  }: AppHeaderProps) => {
    const navigation = useNavigation();
    const { colors, borderRadius, spacing } = useTheme();
    const safeAreaInsets = useSafeAreaInsets();
    const { t } = useI18n();
    const rightContent =
      rightSlot ??
      (actions && actions.length > 0 ? (
        <View style={styles.actionsRow}>
          {actions.map(action =>
            action.variant === 'plain' ? (
              <View key={action.key} style={action.containerStyle}>
                {action.icon}
              </View>
            ) : (
              <TouchableOpacity
                key={action.key}
                accessibilityRole="button"
                accessibilityLabel={action.accessibilityLabel}
                activeOpacity={0.78}
                onPress={action.onPress}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderRadius: borderRadius.full,
                  },
                  action.containerStyle,
                ]}
              >
                {action.icon}
              </TouchableOpacity>
            ),
          )}
        </View>
      ) : null);
    const shouldRenderTopRow =
      showBackButton ||
      Boolean(leftSlot) ||
      Boolean(centerSlot) ||
      Boolean(rightContent) ||
      Boolean(title);

    const handleBackPress = () => {
      if (onBackPress) {
        onBackPress();
        return;
      }

      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    };

    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: safeAreaInsets.top,
            paddingBottom: spacing[3],
          },
          containerStyle,
        ]}
      >
        {shouldRenderTopRow ? (
          <View style={styles.topRow}>
            <View style={styles.leadingArea}>
              {showBackButton ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('common_back')}
                  activeOpacity={0.8}
                  onPress={handleBackPress}
                  style={[
                    styles.actionButton,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderRadius: borderRadius.full,
                    },
                  ]}
                >
                  <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              ) : null}

              {leftSlot ? <View style={styles.leftSlot}>{leftSlot}</View> : null}

              {align === 'left' ? (
                <View style={styles.leftContent}>
                  {eyebrow ? (
                    <AppText variant="labelSm" color={colors.textSecondary} style={styles.eyebrow}>
                      {eyebrow}
                    </AppText>
                  ) : null}
                  <AppText variant={titleVariant} color={colors.textPrimary} numberOfLines={1}>
                    {title}
                  </AppText>
                  {subtitle ? (
                    <AppText
                      variant="bodySm"
                      color={colors.textSecondary}
                      style={styles.subtitle}
                      numberOfLines={1}
                    >
                      {subtitle}
                    </AppText>
                  ) : null}
                </View>
              ) : null}
            </View>

            {align === 'center' ? (
              <View style={styles.centerArea} pointerEvents="none">
                {centerSlot ? (
                  centerSlot
                ) : (
                  <View style={styles.centerTextBlock}>
                    {eyebrow ? (
                      <AppText
                        variant="labelSm"
                        color={colors.textSecondary}
                        style={styles.eyebrow}
                        align="center"
                      >
                        {eyebrow}
                      </AppText>
                    ) : null}
                    <AppText
                      variant={
                        titleVariant === 'h2' ? 'h5' : titleVariant === 'h3' ? 'h6' : titleVariant
                      }
                      color={colors.textPrimary}
                      align="center"
                      numberOfLines={1}
                    >
                      {title}
                    </AppText>
                    {subtitle ? (
                      <AppText
                        variant="caption"
                        color={colors.textSecondary}
                        align="center"
                        style={styles.subtitle}
                        numberOfLines={1}
                      >
                        {subtitle}
                      </AppText>
                    ) : null}
                  </View>
                )}
              </View>
            ) : null}

            <View style={styles.trailingArea}>{rightContent}</View>
          </View>
        ) : null}

        {showDivider ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
      </View>
    );
  },
);

AppHeader.displayName = 'AppHeader';

export const HeaderGlyph = memo(({ name, active = false, size = 18 }: HeaderGlyphProps) => {
  const { colors } = useTheme();

  return <Ionicons name={name} size={size} color={active ? colors.primary : colors.textPrimary} />;
});

HeaderGlyph.displayName = 'HeaderGlyph';

export const HeaderAvatar = memo(({ label, image }: HeaderAvatarProps) => {
  const { colors, borderRadius } = useTheme();

  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor: colors.surfaceSecondary,
          borderRadius: borderRadius.full,
        },
      ]}
    >
      {image ?? (
        <AppText variant="labelSm" color={colors.textPrimary} align="center">
          {label}
        </AppText>
      )}
    </View>
  );
});

HeaderAvatar.displayName = 'HeaderAvatar';

export const HeaderMonogram = memo(({ label }: { label: string }) => {
  const { colors, borderRadius } = useTheme();

  return (
    <View
      style={[
        styles.monogram,
        {
          backgroundColor: colors.black,
          borderRadius: borderRadius.md,
        },
      ]}
    >
      <AppText variant="labelSm" color={colors.textInverse} align="center">
        {label}
      </AppText>
    </View>
  );
});

HeaderMonogram.displayName = 'HeaderMonogram';

const styles = StyleSheet.create({
  container: {
    gap: scale(12),
  } as ViewStyle,
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: verticalScale(52),
    position: 'relative',
  } as ViewStyle,
  leadingArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    flexShrink: 1,
  } as ViewStyle,
  trailingArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: scale(92),
    zIndex: 2,
  } as ViewStyle,
  centerArea: {
    position: 'absolute',
    left: scale(68),
    right: scale(68),
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  } as ViewStyle,
  centerTextBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  actionButton: {
    width: scale(36),
    height: scale(36),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  avatar: {
    width: scale(36),
    height: scale(36),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  } as ViewStyle,
  monogram: {
    width: scale(36),
    height: scale(36),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  } as ViewStyle,
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  } as ViewStyle,
  leftSlot: {
    justifyContent: 'center',
  } as ViewStyle,
  leftContent: {
    flexShrink: 1,
    alignItems: 'flex-start',
  } as ViewStyle,
  eyebrow: {
    marginBottom: scale(4),
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  } as TextStyle,
  subtitle: {
    marginTop: scale(1),
  } as TextStyle,
  divider: {
    height: StyleSheet.hairlineWidth,
  } as ViewStyle,
});

export default AppHeader;
