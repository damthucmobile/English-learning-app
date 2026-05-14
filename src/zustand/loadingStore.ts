import { create } from 'zustand/react';

interface LoadingState {
  /** Global full-screen loader (e.g. app initialisation) */
  isGlobalLoading: boolean;
  /** Map of named loaders — use for individual operations */
  loadingMap: Record<string, boolean>;

  setGlobalLoading: (loading: boolean) => void;
  startLoading: (key: string) => void;
  stopLoading: (key: string) => void;
  isLoading: (key: string) => boolean;
  clearAllLoading: () => void;
}

/**
 * Centralised loading-state store (Zustand).
 * Not persisted — resets on every app launch.
 *
 * Usage:
 *   const { startLoading, stopLoading, isLoading } = useLoadingStore();
 *   startLoading('submitForm');
 *   // ... await async work
 *   stopLoading('submitForm');
 *
 *   // In your component:
 *   const loading = useLoadingStore(state => state.isLoading('submitForm'));
 */
export const useLoadingStore = create<LoadingState>()((set, get) => ({
  isGlobalLoading: false,
  loadingMap: {},

  setGlobalLoading: (loading: boolean) => set({ isGlobalLoading: loading }),

  startLoading: (key: string) =>
    set(state => ({ loadingMap: { ...state.loadingMap, [key]: true } })),

  stopLoading: (key: string) =>
    set(state => {
      const next = { ...state.loadingMap };
      delete next[key];
      return { loadingMap: next };
    }),

  isLoading: (key: string): boolean => Boolean(get().loadingMap[key]),

  clearAllLoading: () => set({ loadingMap: {}, isGlobalLoading: false }),
}));
