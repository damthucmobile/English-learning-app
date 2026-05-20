import React, { memo } from 'react';
import { Modal, Pressable, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';

interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  dismissOnBackdropPress?: boolean;
  showCloseButton?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

export const AppModal = memo(
  ({
    visible,
    onClose,
    title,
    subtitle,
    children,
    footer,
    dismissOnBackdropPress = true,
    showCloseButton = true,
    contentStyle,
  }: AppModalProps) => {
    const { colors, borderRadius, spacing } = useTheme();
    const { t } = useI18n();

    const handleOverlayPress = () => {
      if (dismissOnBackdropPress) {
        onClose();
      }
    };

    return (
      <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={handleOverlayPress}
        >
          <Pressable
            onPress={() => undefined}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: borderRadius.xl,
                padding: spacing[5],
              },
              contentStyle,
            ]}
          >
            {(title || subtitle || showCloseButton) && (
              <View style={styles.header}>
                <View style={styles.headerContent}>
                  {title ? <AppText variant="h6">{title}</AppText> : null}
                  {subtitle ? (
                    <AppText variant="bodySm" color={colors.textSecondary} style={styles.subtitle}>
                      {subtitle}
                    </AppText>
                  ) : null}
                </View>

                {showCloseButton ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('common_close')}
                    onPress={onClose}
                  >
                    <AppText variant="labelSm" color={colors.primary}>
                      {t('common_close')}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            )}

            <View style={styles.content}>{children}</View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Pressable>
        </Pressable>
      </Modal>
    );
  },
);

AppModal.displayName = 'AppModal';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  } as ViewStyle,
  card: {
    width: '100%',
    borderWidth: 1,
    maxWidth: scale(420),
  } as ViewStyle,
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
    marginBottom: verticalScale(16),
  } as ViewStyle,
  headerContent: {
    flex: 1,
  } as ViewStyle,
  content: {
    flexShrink: 1,
    minHeight: 0,
  } as ViewStyle,
  subtitle: {
    marginTop: scale(6),
  } as ViewStyle,
  footer: {
    marginTop: verticalScale(20),
  } as ViewStyle,
});

export default AppModal;
