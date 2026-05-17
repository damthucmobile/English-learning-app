import { Platform } from 'react-native';
import auth, { type FirebaseAuthTypes } from '@react-native-firebase/auth';
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { APP_CONFIG } from '@constants/config';
import { Logger } from '@utils/logger';

type AuthServiceError = Error & {
  code?: string;
  nativeErrorMessage?: string;
};

const createAuthServiceError = (code: string, message: string): AuthServiceError => {
  const error = new Error(message) as AuthServiceError;
  error.code = code;
  error.nativeErrorMessage = message;
  return error;
};

class FirebaseAuthService {
  private isGoogleConfigured = false;
  private phoneConfirmation: FirebaseAuthTypes.ConfirmationResult | null = null;

  private ensureGoogleConfigured(): void {
    if (this.isGoogleConfigured) {
      return;
    }

    const iosClientId = APP_CONFIG.GOOGLE_IOS_CLIENT_ID.trim();
    const webClientId = APP_CONFIG.GOOGLE_WEB_CLIENT_ID.trim();

    if (Platform.OS === 'android' && !webClientId) {
      throw createAuthServiceError(
        'google-signin/missing-web-client-id',
        'Google Sign-In requires GOOGLE_WEB_CLIENT_ID on Android. Add a Web client ID in Firebase and set it in your env file.',
      );
    }

    GoogleSignin.configure({
      iosClientId: iosClientId || undefined,
      webClientId: webClientId || undefined,
    });

    this.isGoogleConfigured = true;
  }

  private toGoogleAuthError(error: unknown): AuthServiceError {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return createAuthServiceError('google-signin/cancelled', 'Google Sign-In was cancelled.');
      }

      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return createAuthServiceError(
          'google-signin/play-services-not-available',
          'Google Play Services is unavailable or needs an update on this device.',
        );
      }

      if (error.code === statusCodes.IN_PROGRESS) {
        return createAuthServiceError(
          'google-signin/in-progress',
          'Google Sign-In is already in progress.',
        );
      }
    }

    if (error instanceof Error) {
      return error as AuthServiceError;
    }

    return createAuthServiceError(
      'google-signin/unknown',
      'Google Sign-In failed. Please try again.',
    );
  }

  async signIn(email: string, password: string): Promise<FirebaseAuthTypes.UserCredential> {
    return auth().signInWithEmailAndPassword(email.trim(), password);
  }

  async signInAnonymously(): Promise<FirebaseAuthTypes.UserCredential> {
    return auth().signInAnonymously();
  }

  async sendPhoneVerificationCode(phoneNumber: string): Promise<void> {
    this.phoneConfirmation = await auth().signInWithPhoneNumber(phoneNumber.trim());
  }

  async confirmPhoneVerificationCode(code: string): Promise<FirebaseAuthTypes.UserCredential> {
    if (!this.phoneConfirmation) {
      throw createAuthServiceError(
        'auth/missing-phone-confirmation',
        'Request a verification code before confirming the phone number.',
      );
    }

    const credential = await this.phoneConfirmation.confirm(code.trim());
    if (!credential) {
      throw createAuthServiceError(
        'auth/invalid-verification-code',
        'Phone verification could not be completed with this code.',
      );
    }

    this.phoneConfirmation = null;
    return credential;
  }

  async signInWithGoogle(): Promise<FirebaseAuthTypes.UserCredential> {
    this.ensureGoogleConfigured();

    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }

      const response = await GoogleSignin.signIn();

      if (isCancelledResponse(response)) {
        throw createAuthServiceError('google-signin/cancelled', 'Google Sign-In was cancelled.');
      }

      if (!isSuccessResponse(response)) {
        throw createAuthServiceError(
          'google-signin/failed',
          'Google Sign-In could not complete successfully.',
        );
      }

      const tokens = await GoogleSignin.getTokens();
      const idToken = tokens.idToken ?? response.data.idToken;

      if (!idToken) {
        throw createAuthServiceError(
          'google-signin/missing-id-token',
          'Google Sign-In did not return an ID token. Check your Firebase OAuth client configuration.',
        );
      }

      const googleCredential = auth.GoogleAuthProvider.credential(idToken, tokens.accessToken);
      return auth().signInWithCredential(googleCredential);
    } catch (error) {
      throw this.toGoogleAuthError(error);
    }
  }

  async signOut(): Promise<void> {
    this.phoneConfirmation = null;
    await auth().signOut();

    try {
      if (GoogleSignin.hasPreviousSignIn()) {
        await GoogleSignin.signOut();
      }
    } catch (error) {
      Logger.warn('Google Sign-In local session cleanup failed', error, 'FirebaseAuth');
    }
  }

  getCurrentUser(): FirebaseAuthTypes.User | null {
    return auth().currentUser;
  }

  get currentUserId(): string | null {
    return auth().currentUser?.uid ?? null;
  }

  onAuthStateChanged(callback: (user: FirebaseAuthTypes.User | null) => void): () => void {
    return auth().onAuthStateChanged(user => {
      Logger.info('Firebase auth state changed', user?.uid ?? 'signed-out', 'FirebaseAuth');
      callback(user);
    });
  }
}

export const firebaseAuthService = new FirebaseAuthService();
