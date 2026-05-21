import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { ROOT_ROUTES, AUTH_ROUTES, APP_ROUTES, TAB_ROUTES } from '@constants/routes';

// ---------------------------------------------------------------------------
// Root navigator
// ---------------------------------------------------------------------------
export type RootStackParamList = {
  [ROOT_ROUTES.SPLASH]: undefined;
  [ROOT_ROUTES.AUTH]: NavigatorScreenParams<AuthStackParamList> | undefined;
  [ROOT_ROUTES.APP]: NavigatorScreenParams<AppStackParamList> | undefined;
};

// ---------------------------------------------------------------------------
// Auth flow
// ---------------------------------------------------------------------------
export type AuthStackParamList = {
  [AUTH_ROUTES.LOGIN]: undefined;
  [AUTH_ROUTES.REGISTER]: undefined;
  [AUTH_ROUTES.FORGOT_PASSWORD]: { email?: string };
};

// ---------------------------------------------------------------------------
// App (authenticated) flow
// ---------------------------------------------------------------------------
export type AppStackParamList = {
  [APP_ROUTES.TABS]: NavigatorScreenParams<TabParamList>;
  [APP_ROUTES.VOCABULARY_HOME]: undefined;
  [APP_ROUTES.VOCABULARY_SAVED_LIST]: undefined;
  [APP_ROUTES.VOCABULARY_SEARCH]: undefined;
  [APP_ROUTES.IPA_TRAINER]: { selectedUnitId?: string } | undefined;
  [APP_ROUTES.GRAMMAR_CORRECTION]: undefined;
  [APP_ROUTES.SPEAKING_PRACTICE]:
    | { selectedScenarioId?: string; selectedPhrase?: string }
    | undefined;
  [APP_ROUTES.SPEAKING_REVIEW]: { reviewPhraseId: string };
  [APP_ROUTES.SUBTITLE_BILINGUAL]: { mediaId?: string; selectedSubtitleId?: string } | undefined;
  [APP_ROUTES.SUBTITLE_REVIEW]: { savedSentenceId: string };
  [APP_ROUTES.VOCABULARY_DETAIL]: { vocabularyId: string };
  [APP_ROUTES.SETTINGS]: undefined;
  [APP_ROUTES.NOTIFICATIONS]: undefined;
};

// ---------------------------------------------------------------------------
// Bottom tabs
// ---------------------------------------------------------------------------
export type TabParamList = {
  [TAB_ROUTES.HOME_TAB]: undefined;
  [TAB_ROUTES.LEARN_TAB]: undefined;
  [TAB_ROUTES.REVIEW_TAB]: undefined;
  [TAB_ROUTES.SAVED_TAB]: { navigation: any } | undefined;
  [TAB_ROUTES.PROFILE_TAB]: undefined;
};

// ---------------------------------------------------------------------------
// Screen props helpers
// ---------------------------------------------------------------------------
export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<
  AuthStackParamList,
  T
>;

export type AppStackScreenProps<T extends keyof AppStackParamList> = NativeStackScreenProps<
  AppStackParamList,
  T
>;

export type TabScreenProps<T extends keyof TabParamList> = BottomTabScreenProps<TabParamList, T>;

// ---------------------------------------------------------------------------
// Global screen props (for deep-nested screens that need root navigation)
// ---------------------------------------------------------------------------
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
