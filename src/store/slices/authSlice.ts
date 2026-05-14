import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '@services/api';
import { SecureStorage } from '@services/storage';
import { Logger } from '@utils/logger';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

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

interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// ---------------------------------------------------------------------------
// Async thunks
// ---------------------------------------------------------------------------
export const loginAsync = createAsyncThunk<User, LoginCredentials>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', credentials);
      await SecureStorage.setAccessToken(data.accessToken);
      await SecureStorage.setRefreshToken(data.refreshToken);
      Logger.info('Login successful', { userId: data.user.id }, 'AuthSlice');
      return data.user;
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Login failed. Please try again.';
      return rejectWithValue(msg);
    }
  },
);

export const logoutAsync = createAsyncThunk<void, void>('auth/logout', async () => {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Best-effort logout — always clear local tokens even if the server call fails
  } finally {
    await SecureStorage.clearTokens();
  }
  return;
});

export const refreshUserAsync = createAsyncThunk<User, void>(
  'auth/refreshUser',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get<User>('/auth/me');
      return data;
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to refresh user data.';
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
