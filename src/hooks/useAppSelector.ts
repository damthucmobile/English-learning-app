import { useSelector } from 'react-redux';
import type { TypedUseSelectorHook } from 'react-redux';
import type { RootState } from '@store';

/**
 * Typed selector hook.
 * Always use this instead of plain `useSelector` for full RootState type safety.
 *
 * Usage:
 *   const user = useAppSelector(state => state.auth.user);
 */
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
