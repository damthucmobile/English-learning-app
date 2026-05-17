import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { translations, type AppLanguage, type TranslationKey } from '@src/i18n';
import { firebaseAuthService, firebaseUserService, type AuthUserProfile } from '@services/firebase';
import { localDatabaseService } from '@services/localdb';
import { SecureStorage } from '@services/storage';
import { Logger } from '@utils/logger';
import { useLanguageStore } from '@zustand/languageStore';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type User = AuthUserProfile;

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface LoginCredentials {
  email: string;
  password: string;
}

const hydrateAuthenticatedProfile = async (credential: { user: FirebaseAuthTypes.User }) => {
  const profile = await firebaseUserService.ensureUserProfile(credential.user);
  await localDatabaseService.upsertUserProfile(profile, profile.syncStatus ?? 'synced');
  Logger.info('Firebase login successful', { userId: profile.id }, 'AuthSlice');
  return profile;
};

interface FirebaseLikeError {
  code?: string;
  message?: string;
  nativeErrorCode?: string | number | null;
  nativeErrorMessage?: string | null;
  userInfo?: {
    code?: string;
    message?: string;
    nativeErrorCode?: string | number | null;
    nativeErrorMessage?: string | null;
    [key: string]: unknown;
  };
}

const GENERIC_FIREBASE_INTERNAL_ERROR = 'An internal error has occurred, please try again.';

const isPhoneAuthBillingError = (error: FirebaseLikeError | undefined): boolean => {
  const errorContext = [
    error?.code,
    error?.message,
    error?.nativeErrorMessage,
    error?.userInfo?.code,
    error?.userInfo?.message,
    error?.userInfo?.nativeErrorMessage,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    errorContext.includes('billing_not_enabled') ||
    errorContext.includes('billing-not-enabled') ||
    errorContext.includes('billing not enabled')
  );
};

const isGoogleOauthConfigError = (error: FirebaseLikeError | undefined): boolean => {
  const errorContext = [
    error?.code,
    error?.message,
    error?.nativeErrorMessage,
    error?.userInfo?.code,
    error?.userInfo?.message,
    error?.userInfo?.nativeErrorMessage,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    errorContext.includes('google-signin/missing-android-oauth-client') ||
    errorContext.includes('google-signin/android-oauth-misconfigured') ||
    errorContext.includes('non-recoverable sign in failure') ||
    errorContext.includes('developer error')
  );
};

const getLocalizedAuthCopy = (key: TranslationKey): string => {
  const language = useLanguageStore.getState().language as AppLanguage;
  const dictionary = translations[language] ?? translations.vi;
  return dictionary[key];
};

const getAuthErrorMessage = (error: unknown): string => {
  const firebaseError = error as FirebaseLikeError | undefined;
  const code = firebaseError?.code ?? firebaseError?.userInfo?.code;
  const nativeMessage =
    firebaseError?.nativeErrorMessage ?? firebaseError?.userInfo?.nativeErrorMessage ?? null;

  if (isPhoneAuthBillingError(firebaseError)) {
    return getLocalizedAuthCopy('login_errorPhoneBillingNotEnabled');
  }

  if (isGoogleOauthConfigError(firebaseError)) {
    return getLocalizedAuthCopy('login_errorGoogleAndroidConfig');
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return getLocalizedAuthCopy('login_errorInvalidCredential');
    case 'auth/invalid-email':
      return getLocalizedAuthCopy('login_errorEmailInvalid');
    case 'auth/too-many-requests':
      return getLocalizedAuthCopy('login_errorTooManyRequests');
    case 'auth/network-request-failed':
      return getLocalizedAuthCopy('login_errorNetwork');
    case 'auth/invalid-phone-number':
      return getLocalizedAuthCopy('login_errorPhoneInvalidFormat');
    case 'auth/internal-error':
      return getLocalizedAuthCopy('login_errorPhoneInternal');
    case 'auth/missing-phone-confirmation':
      return getLocalizedAuthCopy('login_errorPhoneSendCodeFirst');
    case 'auth/invalid-verification-code':
      return getLocalizedAuthCopy('login_errorPhoneCodeInvalid');
    default:
      break;
  }

  if (
    code === 'auth/internal-error' &&
    nativeMessage &&
    nativeMessage !== GENERIC_FIREBASE_INTERNAL_ERROR
  ) {
    return nativeMessage;
  }

  return firebaseError?.message ?? nativeMessage ?? getLocalizedAuthCopy('login_errorUnknown');
};

// ---------------------------------------------------------------------------
// Async thunks
// ---------------------------------------------------------------------------
export const loginAsync = createAsyncThunk<User, LoginCredentials>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const credential = await firebaseAuthService.signIn(credentials.email, credentials.password);
      return await hydrateAuthenticatedProfile(credential);
    } catch (error: unknown) {
      const firebaseError = error as FirebaseLikeError | undefined;
      Logger.error(
        'Firebase login failed',
        {
          code: firebaseError?.code ?? firebaseError?.userInfo?.code ?? null,
          message: firebaseError?.message ?? firebaseError?.userInfo?.message ?? null,
          nativeErrorCode:
            firebaseError?.nativeErrorCode ?? firebaseError?.userInfo?.nativeErrorCode ?? null,
          nativeErrorMessage:
            firebaseError?.nativeErrorMessage ??
            firebaseError?.userInfo?.nativeErrorMessage ??
            null,
          userInfo: firebaseError?.userInfo ?? null,
        },
        'AuthSlice',
      );
      const msg = getAuthErrorMessage(error);
      return rejectWithValue(msg);
    }
  },
);

export const loginWithGoogleAsync = createAsyncThunk<User, void>(
  'auth/loginWithGoogle',
  async (_, { rejectWithValue }) => {
    try {
      const credential = await firebaseAuthService.signInWithGoogle();
      return await hydrateAuthenticatedProfile(credential);
    } catch (error: unknown) {
      const firebaseError = error as FirebaseLikeError | undefined;
      Logger.error(
        'Google login failed',
        {
          code: firebaseError?.code ?? firebaseError?.userInfo?.code ?? null,
          message: firebaseError?.message ?? firebaseError?.userInfo?.message ?? null,
          nativeErrorCode:
            firebaseError?.nativeErrorCode ?? firebaseError?.userInfo?.nativeErrorCode ?? null,
          nativeErrorMessage:
            firebaseError?.nativeErrorMessage ??
            firebaseError?.userInfo?.nativeErrorMessage ??
            null,
          userInfo: firebaseError?.userInfo ?? null,
        },
        'AuthSlice',
      );
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const loginAnonymouslyAsync = createAsyncThunk<User, void>(
  'auth/loginAnonymously',
  async (_, { rejectWithValue }) => {
    try {
      const credential = await firebaseAuthService.signInAnonymously();
      return await hydrateAuthenticatedProfile(credential);
    } catch (error: unknown) {
      const firebaseError = error as FirebaseLikeError | undefined;
      Logger.error(
        'Anonymous login failed',
        {
          code: firebaseError?.code ?? firebaseError?.userInfo?.code ?? null,
          message: firebaseError?.message ?? firebaseError?.userInfo?.message ?? null,
          nativeErrorCode:
            firebaseError?.nativeErrorCode ?? firebaseError?.userInfo?.nativeErrorCode ?? null,
          nativeErrorMessage:
            firebaseError?.nativeErrorMessage ??
            firebaseError?.userInfo?.nativeErrorMessage ??
            null,
          userInfo: firebaseError?.userInfo ?? null,
        },
        'AuthSlice',
      );
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const sendPhoneVerificationCodeAsync = createAsyncThunk<void, string>(
  'auth/sendPhoneVerificationCode',
  async (phoneNumber, { rejectWithValue }) => {
    try {
      await firebaseAuthService.sendPhoneVerificationCode(phoneNumber);
    } catch (error: unknown) {
      const firebaseError = error as FirebaseLikeError | undefined;
      Logger.error(
        'Send phone verification code failed',
        {
          code: firebaseError?.code ?? firebaseError?.userInfo?.code ?? null,
          message: firebaseError?.message ?? firebaseError?.userInfo?.message ?? null,
          nativeErrorCode:
            firebaseError?.nativeErrorCode ?? firebaseError?.userInfo?.nativeErrorCode ?? null,
          nativeErrorMessage:
            firebaseError?.nativeErrorMessage ??
            firebaseError?.userInfo?.nativeErrorMessage ??
            null,
          userInfo: firebaseError?.userInfo ?? null,
        },
        'AuthSlice',
      );
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const verifyPhoneCodeAsync = createAsyncThunk<User, string>(
  'auth/verifyPhoneCode',
  async (code, { rejectWithValue }) => {
    try {
      const credential = await firebaseAuthService.confirmPhoneVerificationCode(code);
      return await hydrateAuthenticatedProfile(credential);
    } catch (error: unknown) {
      const firebaseError = error as FirebaseLikeError | undefined;
      Logger.error(
        'Phone code verification failed',
        {
          code: firebaseError?.code ?? firebaseError?.userInfo?.code ?? null,
          message: firebaseError?.message ?? firebaseError?.userInfo?.message ?? null,
          nativeErrorCode:
            firebaseError?.nativeErrorCode ?? firebaseError?.userInfo?.nativeErrorCode ?? null,
          nativeErrorMessage:
            firebaseError?.nativeErrorMessage ??
            firebaseError?.userInfo?.nativeErrorMessage ??
            null,
          userInfo: firebaseError?.userInfo ?? null,
        },
        'AuthSlice',
      );
      return rejectWithValue(getAuthErrorMessage(error));
    }
  },
);

export const logoutAsync = createAsyncThunk<void, void>('auth/logout', async () => {
  try {
    await firebaseAuthService.signOut();
  } catch {
    // Best-effort logout — always clear local tokens even if Firebase sign out fails
  } finally {
    await SecureStorage.clearTokens();
  }
  return;
});

export const refreshUserAsync = createAsyncThunk<User, void>(
  'auth/refreshUser',
  async (_, { rejectWithValue }) => {
    try {
      const currentUser = firebaseAuthService.getCurrentUser();
      if (!currentUser) {
        throw new Error('No authenticated Firebase user.');
      }

      const remoteProfile = await firebaseUserService.ensureUserProfile(currentUser);
      await localDatabaseService.upsertUserProfile(
        remoteProfile,
        remoteProfile.syncStatus ?? 'synced',
      );
      return remoteProfile;
    } catch (error: unknown) {
      const localUserId = firebaseAuthService.currentUserId;
      if (localUserId) {
        const localProfile = await localDatabaseService.getUserProfile(localUserId);
        if (localProfile) {
          return localProfile;
        }
      }

      const msg = (error as { message?: string })?.message ?? 'Failed to refresh user data.';
      return rejectWithValue(msg);
    }
  },
);

// ---------------------------------------------------------------------------
// Slice
// ---------------------------------------------------------------------------
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    clearAuth(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: builder => {
    // Login
    builder
      .addCase(loginAsync.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(loginWithGoogleAsync.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginWithGoogleAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginWithGoogleAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(loginAnonymouslyAsync.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAnonymouslyAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginAnonymouslyAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(sendPhoneVerificationCodeAsync.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendPhoneVerificationCodeAsync.fulfilled, state => {
        state.isLoading = false;
      })
      .addCase(sendPhoneVerificationCodeAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(verifyPhoneCodeAsync.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyPhoneCodeAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(verifyPhoneCodeAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Logout
    builder
      .addCase(logoutAsync.pending, state => {
        state.isLoading = true;
      })
      .addCase(logoutAsync.fulfilled, state => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(logoutAsync.rejected, state => {
        // Even if server logout fails, clear local state
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
      });

    // Refresh user
    builder
      .addCase(refreshUserAsync.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(refreshUserAsync.rejected, () => {
        // Stale user data — not critical, keep existing
        Logger.warn('Failed to refresh user data', null, 'AuthSlice');
      });
  },
});

export const { setUser, clearAuth, clearError } = authSlice.actions;
export default authSlice.reducer;
