import { createNavigationContainerRef, type NavigatorScreenParams } from '@react-navigation/native';
import { APP_ROUTES, ROOT_ROUTES } from '@constants/routes';
import type { AppStackParamList, RootStackParamList } from './types';

type PendingAppNavigation = NavigatorScreenParams<AppStackParamList> | null;

export const rootNavigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingAppNavigation: PendingAppNavigation = null;

const canOpenAppStack = (): boolean => {
  if (!rootNavigationRef.isReady()) {
    return false;
  }

  const rootState = rootNavigationRef.getRootState();
  return Boolean(rootState?.routeNames.includes(ROOT_ROUTES.APP));
};

const navigateToApp = (params: NavigatorScreenParams<AppStackParamList>): boolean => {
  if (!canOpenAppStack()) {
    pendingAppNavigation = params;
    return false;
  }

  rootNavigationRef.navigate(ROOT_ROUTES.APP, params);
  pendingAppNavigation = null;
  return true;
};

export const openVocabularyDetail = (vocabularyId: string): boolean =>
  navigateToApp({
    screen: APP_ROUTES.VOCABULARY_DETAIL,
    params: { vocabularyId },
  });

export const flushPendingAppNavigation = (isAuthenticated: boolean): boolean => {
  if (!isAuthenticated || !pendingAppNavigation) {
    return false;
  }

  return navigateToApp(pendingAppNavigation);
};
