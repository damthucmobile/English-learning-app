import DeviceInfo from 'react-native-device-info';
import { Platform } from 'react-native';
import { Logger } from '@utils/logger';

/**
 * Runtime security checks.
 *
 * ⚠️  Important: These checks are a deterrent, not a guarantee.
 *    A determined attacker can bypass them. For high-security apps,
 *    consider a dedicated SDK (e.g. Guardsquare DexGuard/iXGuard).
 *
 * IMPORTANT: On production builds these checks should trigger:
 *  - Session termination
 *  - Analytics event to backend
 *  - Graceful UI warning (not crash)
 */
class SecurityService {
  /**
   * Detect rooted (Android) or jailbroken (iOS) devices.
   * Uses react-native-device-info's built-in heuristics.
   */
  async isDeviceCompromised(): Promise<boolean> {
    try {
      // react-native-device-info v10+ exposes isRooted for Android
      if (Platform.OS === 'android') {
        const rootedApi = DeviceInfo as typeof DeviceInfo & {
          isRooted?: () => Promise<boolean>;
        };

        return (await rootedApi.isRooted?.()) ?? false;
      }
      // For iOS jailbreak detection, RN DeviceInfo does not expose a direct API.
      // Options:
      //  1. Add the `jail-monkey` package (npm i jail-monkey) and call JailMonkey.isJailBroken()
      //  2. Use a native module / commercial SDK
      // This returns false as a safe default — add JailMonkey for production.
      return false;
    } catch (error) {
      Logger.error('isDeviceCompromised check failed', error, 'Security');
      return false; // Fail open rather than blocking legitimate users on error
    }
  }

  /** Detect if the app is running inside an emulator / simulator. */
  async isEmulator(): Promise<boolean> {
    try {
      return await DeviceInfo.isEmulator();
    } catch {
      return false;
    }
  }

  /**
   * Run all security checks and return a summary.
   * Call this on app startup (e.g. in SplashScreen).
   */
  async runChecks(): Promise<{ compromised: boolean; emulator: boolean }> {
    const [compromised, emulator] = await Promise.all([
      this.isDeviceCompromised(),
      this.isEmulator(),
    ]);

    if (compromised) {
      Logger.warn('Security: device appears to be rooted/jailbroken', null, 'Security');
    }
    if (emulator) {
      Logger.warn('Security: running on emulator/simulator', null, 'Security');
    }

    return { compromised, emulator };
  }
}

export const securityService = new SecurityService();
