import { configureStore } from '@reduxjs/toolkit';
import { persistStore, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import { rootReducer } from './rootReducer';
import { errorMiddleware } from './middleware';

export const store = configureStore({
  reducer: rootReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      // Suppress redux-persist action serialization warnings
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(errorMiddleware),
  devTools: __DEV__,
});

export const persistor = persistStore(store);

// Inferred types — always derive from store, never write manually
export type AppStore = typeof store;
export type AppDispatch = typeof store.dispatch;
export type { RootState } from './rootReducer';
