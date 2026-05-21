/**
 * Centralized route name constants.
 * Always use these instead of raw strings to prevent typos and enable
 * IDE refactoring across the codebase.
 */

export const ROOT_ROUTES = {
  SPLASH: 'Splash',
  AUTH: 'Auth',
  APP: 'App',
} as const;

export const AUTH_ROUTES = {
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
} as const;

export const APP_ROUTES = {
  TABS: 'Tabs',
  HOME: 'Home',
  VOCABULARY_HOME: 'VocabularyHome',
  VOCABULARY_SAVED_LIST: 'VocabularySavedList',
  VOCABULARY_SEARCH: 'VocabularySearch',
  IPA_TRAINER: 'IpaTrainer',
  GRAMMAR_CORRECTION: 'GrammarCorrection',
  SPEAKING_PRACTICE: 'SpeakingPractice',
  SPEAKING_REVIEW: 'SpeakingReview',
  SUBTITLE_BILINGUAL: 'SubtitleBilingual',
  SUBTITLE_REVIEW: 'SubtitleReview',
  PROFILE: 'Profile',
  VOCABULARY_DETAIL: 'VocabularyDetail',
  SETTINGS: 'Settings',
  NOTIFICATIONS: 'Notifications',
} as const;

export const TAB_ROUTES = {
  HOME_TAB: 'HomeTab',
  LEARN_TAB: 'LearnTab',
  REVIEW_TAB: 'ReviewTab',
  SAVED_TAB: 'SavedTab',
  PROFILE_TAB: 'ProfileTab',
} as const;
