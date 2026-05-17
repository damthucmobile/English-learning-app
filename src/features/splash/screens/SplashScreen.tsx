import React, { useEffect } from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@hooks/useTheme';
import { AppText } from '@components/Text';
import { Loader } from '@components/Loader';
import { useAppSelector } from '@hooks/useAppSelector';
import { securityService } from '@services/security';
import { notificationService } from '@services/notification';
import { Logger } from '@utils/logger';
import { useI18n } from '@src/i18n';
import type { RootStackParamList } from '@navigation/types';
import { ROOT_ROUTES } from '@constants/routes';

type SplashNavProp = NativeStackNavigationProp<RootStackParamList, typeof ROOT_ROUTES.SPLASH>;

/**
 * SplashScreen:
 *  1. Run security checks (jailbreak / emulator detection)
 *  2. Initialise notification service
 *  3. Wait for Redux Persist rehydration
 *  4. Navigate to Auth or App based on isAuthenticated
 */
const SplashScreen = () => {
  const { colors } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<SplashNavProp>();
  const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);

  useEffect(() => {
    let isCancelled = false;

    const bootstrap = async () => {
      try {
        // 1. Security checks
        const security = await securityService.runChecks();
        if (security.compromised) {
          // In production: show a warning and exit the app
          Logger.warn('Compromised device detected', null, 'Splash');
        }

        // 2. Notifications
        await notificationService.init();

        // 3. Small artificial delay for brand visibility (adjust or remove)
        await new Promise<void>(resolve => setTimeout(resolve, 1200));
      } catch (error) {
        Logger.error('Bootstrap error', error, 'Splash');
      } finally {
        if (isCancelled) {
          return;
        }

        // 4. Navigate based on auth state (redux-persist already rehydrated by now)
        navigation.replace(isAuthenticated ? ROOT_ROUTES.APP : ROOT_ROUTES.AUTH);
      }
    };

    bootstrap().catch(error => {
      Logger.error('Splash bootstrap failed', error, 'Splash');
    });

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <AppText variant="h2" color={colors.textInverse} align="center">
        {t('common_appName')}
      </AppText>
      <AppText variant="body" color={colors.primaryLight} align="center" style={styles.subtitle}>
        {t('splash_tagline')}
      </AppText>
      <Loader inline color={colors.textInverse} size="large" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  } as ViewStyle,
  subtitle: {
    opacity: 0.8,
    marginBottom: 32,
  },
});

export default SplashScreen;
