import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { dictionaryService } from '../services/dictionaryService';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import type { TopicItem, VocabularyDashboardData, VocabularyPreview } from '../types';

const EMPTY_DASHBOARD: VocabularyDashboardData = {
  topics: [],
  vocabulary: [],
  dueReviews: [],
  stats: {
    totalSaved: 0,
    dueToday: 0,
    mastered: 0,
    totalTopics: 0,
  },
};

const getDefaultSelectedTopics = (topics: TopicItem[]): string[] =>
  topics.slice(0, 2).map(topic => topic.id);

export const useVocabularyDashboard = () => {
  const [dashboard, setDashboard] = useState<VocabularyDashboardData>(EMPTY_DASHBOARD);
  const [searchTerm, setSearchTerm] = useState('resilient');
  const [preview, setPreview] = useState<VocabularyPreview | null>(null);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const data = await vocabularyRepository.getDashboardData();
    setDashboard(data);
    setSelectedTopicIds(current =>
      current.length > 0 ? current : getDefaultSelectedTopics(data.topics),
    );
  }, []);

  useEffect(() => {
    loadDashboard().catch(loadError => {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load vocabulary data.');
    });
  }, [loadDashboard]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);

    try {
      await loadDashboard();
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to refresh data.');
    } finally {
      setIsRefreshing(false);
    }
  }, [loadDashboard]);

  const searchWord = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const nextPreview = await dictionaryService.lookupWord(searchTerm);
      setPreview(nextPreview);
    } catch (searchError) {
      setPreview(null);
      setError(searchError instanceof Error ? searchError.message : 'Search failed.');
    } finally {
      setIsBusy(false);
    }
  }, [searchTerm]);

  const saveWord = useCallback(async () => {
    if (!preview) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      await vocabularyRepository.saveVocabulary(preview, selectedTopicIds);
      await loadDashboard();
      setSuccessMessage(`Saved "${preview.word}" and created its review schedule.`);
      setPreview(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this word.');
    } finally {
      setIsBusy(false);
    }
  }, [loadDashboard, preview, selectedTopicIds]);

  const toggleTopic = useCallback((topicId: string) => {
    setSelectedTopicIds(current =>
      current.includes(topicId) ? current.filter(item => item !== topicId) : [...current, topicId],
    );
  }, []);

  const submitReview = useCallback(
    async (vocabularyId: string, isCorrect: boolean) => {
      setIsBusy(true);
      setError(null);
      setSuccessMessage(null);

      try {
        await vocabularyRepository.submitReview(vocabularyId, isCorrect);
        await loadDashboard();
      } catch (reviewError) {
        setError(
          reviewError instanceof Error ? reviewError.message : 'Unable to update review result.',
        );
      } finally {
        setIsBusy(false);
      }
    },
    [loadDashboard],
  );

  const openAudio = useCallback(async () => {
    if (!preview?.audio) {
      return;
    }

    const isSupported = await Linking.canOpenURL(preview.audio);

    if (isSupported) {
      await Linking.openURL(preview.audio);
    }
  }, [preview]);

  return {
    dashboard,
    error,
    isBusy,
    isRefreshing,
    openAudio,
    preview,
    saveWord,
    searchTerm,
    searchWord,
    selectedTopicIds,
    setSearchTerm,
    submitReview,
    successMessage,
    toggleTopic,
    onRefresh,
  };
};
