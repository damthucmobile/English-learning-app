import * as Keychain from 'react-native-keychain';
import { TOKEN_KEYS } from '@constants/config';
import { Logger } from '@utils/logger';

const SERVICE = 'com.basern.tokens';

/**
 * Secure token storage backed by the OS keychain (iOS Keychain / Android Keystore).
 * Never store sensitive tokens in AsyncStorage — it is plaintext on device.
 */
export const SecureStorage = {
  // ---------------------------------------------------------------------------
  // Access token
  // ---------------------------------------------------------------------------
  async setAccessToken(token: string): Promise<void> {
    try {
      await Keychain.setGenericPassword(TOKEN_KEYS.ACCESS_TOKEN, token, {
        service: `${SERVICE}.access`,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
      });
    } catch (error) {
      Logger.error('Failed to store access token', error, 'SecureStorage');
    }
  },

  async getAccessToken(): Promise<string | null> {
    try {
      const result = await Keychain.getGenericPassword({ service: `${SERVICE}.access` });
      return result ? result.password : null;
    } catch (error) {
      Logger.error('Failed to retrieve access token', error, 'SecureStorage');
      return null;
    }
  },

  // ---------------------------------------------------------------------------
  // Refresh token
  // ---------------------------------------------------------------------------
  async setRefreshToken(token: string): Promise<void> {
    try {
      await Keychain.setGenericPassword(TOKEN_KEYS.REFRESH_TOKEN, token, {
        service: `${SERVICE}.refresh`,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
      });
    } catch (error) {
      Logger.error('Failed to store refresh token', error, 'SecureStorage');
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      const result = await Keychain.getGenericPassword({ service: `${SERVICE}.refresh` });
      return result ? result.password : null;
    } catch (error) {
      Logger.error('Failed to retrieve refresh token', error, 'SecureStorage');
      return null;
    }
  },

  // ---------------------------------------------------------------------------
  // Biometric helper
  // ---------------------------------------------------------------------------
  /** Check if biometric authentication is available on this device. */
  async isBiometricAvailable(): Promise<boolean> {
    try {
      const supported = await Keychain.getSupportedBiometryType();
      return supported !== null;
    } catch {
      return false;
    }
  },

  // ---------------------------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------------------------
  async clearTokens(): Promise<void> {
    try {
      await Promise.all([
        Keychain.resetGenericPassword({ service: `${SERVICE}.access` }),
        Keychain.resetGenericPassword({ service: `${SERVICE}.refresh` }),
      ]);
      Logger.info('Tokens cleared from keychain', null, 'SecureStorage');
    } catch (error) {
      Logger.error('Failed to clear tokens', error, 'SecureStorage');
    }
  },
};
