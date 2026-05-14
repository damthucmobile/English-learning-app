import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@store';

/**
 * Typed dispatch hook.
 * Always use this instead of plain `useDispatch` so async thunks are
 * properly typed and TypeScript can infer the return type.
 */
export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();
