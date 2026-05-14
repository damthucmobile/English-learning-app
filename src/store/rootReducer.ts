import { combineReducers } from '@reduxjs/toolkit';
import { persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authReducer } from './slices';

// ---------------------------------------------------------------------------
// Per-slice persist configs
// ---------------------------------------------------------------------------

const authPersistConfig = {
  key: 'auth',
  storage: AsyncStorage,
  // Only persist user & isAuthenticated — not transient loading/error state
  whitelist: ['user', 'isAuthenticated'],
};

// ---------------------------------------------------------------------------
// Root reducer
// ---------------------------------------------------------------------------
export const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, authReducer),
  // Add more reducers here:
  // posts: postsReducer,
  // chat: chatReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
