import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { scale, verticalScale } from '@utils/scale';

type ToastTone = 'success' | 'error' | 'info' | 'warning';

interface ToastOptions {
  title?: string;
  message: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION = 2800;

export const ToastProvider = memo(({ children }: { children: React.ReactNode }) => {
  const { colors, borderRadius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const translateY = useRef(new Animated.Value(-24)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearToastTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearToastTimer();

    Animated.parallel([
      Animated.timing(translateY, { toValue: -24, duration: 180, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) {
        setToast(null);
      }
    });
  }, [clearToastTimer, opacity, translateY]);

  const showToast = useCallback(
    (options: ToastOptions) => {
      clearToastTimer();
      translateY.setValue(-24);
      opacity.setValue(0);
      setToast({ tone: 'info', duration: DEFAULT_DURATION, ...options });
    },
    [clearToastTimer, opacity, translateY],
  );

  useEffect(() => {
    if (!toast) {
      return;
    }

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 180,
      }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    timerRef.current = setTimeout(() => {
      hideToast();
    }, toast.duration ?? DEFAULT_DURATION);

    return clearToastTimer;
  }, [clearToastTimer, hideToast, opacity, toast, translateY]);

  useEffect(
    () => () => {
      clearToastTimer();
    },
    [clearToastTimer],
  );

  const value = useMemo(
    () => ({
      showToast,
      hideToast,
    }),
    [hideToast, showToast],
  );

  const toneStyles: Record<ToastTone, { background: string; accent: string }> = {
    success: { background: colors.successLight, accent: colors.success },
    error: { background: colors.errorLight, accent: colors.error },
    info: { background: colors.infoLight, accent: colors.info },
    warning: { background: colors.warningLight, accent: colors.warning },
  };

  const tone = toast?.tone ?? 'info';

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.host,
            {
              top: insets.top + spacing[3],
              opacity,
              transform: [{ translateY }],
            },
          ]}
        >
          <Pressable
            onPress={hideToast}
            style={[
              styles.toast,
              {
                backgroundColor: toneStyles[tone].background,
                borderLeftColor: toneStyles[tone].accent,
                borderRadius: borderRadius.lg,
              },
            ]}
          >
            {toast.title ? (
              <AppText variant="label" color={colors.textPrimary} style={styles.toastTitle}>
                {toast.title}
              </AppText>
            ) : null}
            <AppText variant="bodySm" color={colors.textPrimary}>
              {toast.message}
            </AppText>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
});

ToastProvider.displayName = 'ToastProvider';

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within ToastProvider.');
  }

  return context;
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: scale(16),
    right: scale(16),
    zIndex: 500,
  } as ViewStyle,
  toast: {
    borderLeftWidth: 4,
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 10,
  } as ViewStyle,
  toastTitle: {
    marginBottom: scale(4),
  } as TextStyle,
});

export default ToastProvider;
