import Config from 'react-native-config';

/**
 * Typed configuration object sourced from react-native-config.
 * Values are loaded from the active .env file (determined by ENVFILE env var).
 *
 * Build commands:
 *   yarn android              -> .env (default)
 *   yarn android:staging      -> .env.staging
 *   yarn android:prod         -> .env.production
 */
export const APP_CONFIG = {
  API_URL: Config.API_URL ?? 'https://api.example.com',
  SOCKET_URL: Config.SOCKET_URL ?? 'wss://socket.example.com',
  FIREBASE_FUNCTIONS_BASE_URL:
    Config.FIREBASE_FUNCTIONS_BASE_URL ??
    'https://us-central1-learning-english-db6e6.cloudfunctions.net',
  GEMINI_API_KEY: Config.GEMINI_API_KEY ?? '',
  ENVIRONMENT: (Config.ENVIRONMENT ?? 'development') as 'development' | 'staging' | 'production',
  APP_NAME: Config.APP_NAME ?? 'BaseRN',
  GOOGLE_IOS_CLIENT_ID: Config.GOOGLE_IOS_CLIENT_ID ?? '',
  GOOGLE_WEB_CLIENT_ID: Config.GOOGLE_WEB_CLIENT_ID ?? '',
  ENABLE_LOGS: Config.ENABLE_LOGS === 'true',
  SENTRY_DSN: Config.SENTRY_DSN ?? '',
} as const;

export const IS_DEV = APP_CONFIG.ENVIRONMENT === 'development';
export const IS_STAGING = APP_CONFIG.ENVIRONMENT === 'staging';
export const IS_PROD = APP_CONFIG.ENVIRONMENT === 'production';

// API timeouts (ms)
export const API_TIMEOUT = 30_000;
export const UPLOAD_TIMEOUT = 120_000;

// Token storage keys
export const TOKEN_KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
} as const;

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
