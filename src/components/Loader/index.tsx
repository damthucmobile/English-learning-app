import React, { memo } from 'react';
import { ActivityIndicator, View, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { AppText } from '@components/Text';
import { AppModal } from '../Modal';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface LoaderProps {
  visible?: boolean;
  /** If true, renders an inline spinner without the full-screen overlay */
  inline?: boolean;
  message?: string;
  size?: 'small' | 'large';
  color?: string;
}

// ---------------------------------------------------------------------------
// Full-screen overlay loader
// ---------------------------------------------------------------------------
export const Loader = memo(
  ({ visible = true, inline = false, message, size = 'large', color }: LoaderProps) => {
    const { colors } = useTheme();
    const spinnerColor = color ?? colors.primary;

    if (inline) {
      return <ActivityIndicator size={size} color={spinnerColor} />;
    }

    return (
      <AppModal
        visible={visible}
        onClose={() => undefined}
        dismissOnBackdropPress={false}
        showCloseButton={false}
        contentStyle={styles.box}
      >
        <View style={styles.content}>
          <ActivityIndicator size="large" color={spinnerColor} />
          {message && (
            <AppText
              variant="bodySm"
              color={colors.textSecondary}
              align="center"
              style={styles.message}
            >
              {message}
            </AppText>
          )}
        </View>
      </AppModal>
    );
  },
);

Loader.displayName = 'Loader';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  box: {
    padding: 28,
    minWidth: 120,
  } as ViewStyle,
  content: {
    alignItems: 'center',
  } as ViewStyle,
  message: {
    marginTop: 12,
  },
});

export default Loader;
