import type { Middleware } from '@reduxjs/toolkit';
import { isRejectedWithValue } from '@reduxjs/toolkit';
import { Logger } from '@utils/logger';

/**
 * RTK Query / async thunk error logger middleware.
 * Logs all rejected actions in development mode.
 * In production, send to crash reporting (e.g. Sentry).
 */
export const errorMiddleware: Middleware = () => next => action => {
  if (isRejectedWithValue(action)) {
    Logger.error(`Redux action rejected: ${action.type}`, action.payload, 'ReduxMiddleware');
  }
  return next(action);
};
