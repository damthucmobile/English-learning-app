import React, { memo } from 'react';
import { Modal, Pressable, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  dismissOnBackdropPress?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

export const BottomSheet = memo(
  ({
    visible,
    onClose,
    title,
    subtitle,
    children,
    footer,
    dismissOnBackdropPress = true,
    contentStyle,
  }: BottomSheetProps) => {
    const { colors, borderRadius, spacing } = useTheme();
    const { t } = useI18n();
    const insets = useSafeAreaInsets();

    const handleOverlayPress = () => {
      if (dismissOnBackdropPress) {
        onClose();
      }
    };

    return (
      <Modal transparent visible={visible} animationType="slide" statusBarTranslucent>
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={handleOverlayPress}
        >
          <Pressable
            onPress={() => undefined}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: borderRadius['2xl'],
                borderTopRightRadius: borderRadius['2xl'],
                borderColor: colors.border,
                paddingTop: spacing[3],
                paddingHorizontal: spacing[5],
                paddingBottom: Math.max(spacing[5], insets.bottom + spacing[3]),
              },
              contentStyle,
            ]}
          >
            <View style={[styles.handle, { backgroundColor: colors.border }]} />

            {(title || subtitle) && (
              <View style={styles.header}>
                <View style={styles.headerContent}>
                  {title ? <AppText variant="h6">{title}</AppText> : null}
                  {subtitle ? (
                    <AppText variant="bodySm" color={colors.textSecondary} style={styles.subtitle}>
                      {subtitle}
                    </AppText>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common_close')}
                  onPress={onClose}
                >
                  <AppText variant="labelSm" color={colors.primary}>
                    {t('common_close')}
                  </AppText>
                </Pressable>
              </View>
            )}

            <View>{children}</View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Pressable>
        </Pressable>
      </Modal>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  } as ViewStyle,
  sheet: {
    borderTopWidth: 1,
    maxHeight: '80%',
  } as ViewStyle,
  handle: {
    width: scale(48),
    height: scale(5),
    borderRadius: scale(999),
    alignSelf: 'center',
    marginBottom: verticalScale(16),
  } as ViewStyle,
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
    marginBottom: verticalScale(12),
  } as ViewStyle,
  headerContent: {
    flex: 1,
  } as ViewStyle,
  subtitle: {
    marginTop: scale(6),
  } as ViewStyle,
  footer: {
    marginTop: verticalScale(20),
  } as ViewStyle,
});

export default BottomSheet;
