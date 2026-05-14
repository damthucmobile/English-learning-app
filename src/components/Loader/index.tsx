import React, { memo } from 'react';
import { ActivityIndicator, Modal, View, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { AppText } from '@components/Text';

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
      <Modal transparent animationType="fade" visible={visible} statusBarTranslucent>
        <View style={styles.overlay}>
          <View style={[styles.box, { backgroundColor: colors.surface }]}>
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
        </View>
      </Modal>
    );
  },
);

Loader.displayName = 'Loader';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  } as ViewStyle,
  box: {
    padding: 28,
    borderRadius: 16,
    alignItems: 'center',
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  } as ViewStyle,
  message: {
    marginTop: 12,
  },
});

export default Loader;
