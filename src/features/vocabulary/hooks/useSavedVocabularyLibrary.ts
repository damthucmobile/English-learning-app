import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@src/i18n';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import type { VocabularyDashboardData } from '../types';

const EMPTY_DASHBOARD: VocabularyDashboardData = {
  topics: [],
  vocabulary: [],
  dueReviews: [],
  reviewStageByVocabularyId: {},
  stats: {
    totalSaved: 0,
    dueToday: 0,
    mastered: 0,
    unremembered: 0,
    masteryPercent: 0,
    totalTopics: 0,
  },
};

export const useSavedVocabularyLibrary = () => {
  const { language, t } = useI18n();
  const [dashboard, setDashboard] = useState<VocabularyDashboardData>(EMPTY_DASHBOARD);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSavedVocabulary = useCallback(async () => {
    const data = await vocabularyRepository.getDashboardData(language);
    setDashboard(data);
  }, [language]);

  useEffect(() => {
    let isMounted = true;

    loadSavedVocabulary()
      .catch(loadError => {
        if (!isMounted) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : t('vocabulary_errorLoad'));
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [loadSavedVocabulary, t]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);

    try {
      await loadSavedVocabulary();
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : t('vocabulary_errorRefresh'));
    } finally {
      setIsRefreshing(false);
    }
  }, [loadSavedVocabulary, t]);

  return {
    dashboard,
    error,
    isLoading,
    isRefreshing,
    onRefresh,
  };
};

export default useSavedVocabularyLibrary;
