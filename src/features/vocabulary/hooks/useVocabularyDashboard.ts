import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@src/i18n';
import { Platform } from 'react-native';
import SoundPlayer from 'react-native-sound-player';
import { dictionaryService } from '../services/dictionaryService';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import type { VocabularyDashboardData, VocabularyPreview } from '../types';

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

export const useVocabularyDashboard = () => {
  const { language, t } = useI18n();
  const [dashboard, setDashboard] = useState<VocabularyDashboardData>(EMPTY_DASHBOARD);
  const [searchTerm, setSearchTerm] = useState('');
  const [preview, setPreview] = useState<VocabularyPreview | null>(null);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [isTopicPickerVisible, setIsTopicPickerVisible] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const playingSubscription = SoundPlayer.addEventListener('FinishedPlaying', () => {
      setActiveAudioUrl(null);
    });

    const loadingErrorSubscription = SoundPlayer.addEventListener('OnSetupError', () => {
      setActiveAudioUrl(null);
      setError(t('vocabulary_errorAudio'));
    });

    return () => {
      playingSubscription.remove();
      loadingErrorSubscription.remove();
      try {
        SoundPlayer.stop();
      } catch {
        // No active sound to stop.
      }
    };
  }, [t]);

  const loadDashboard = useCallback(async () => {
    const data = await vocabularyRepository.getDashboardData(language);
    setDashboard(data);
  }, [language]);

  useEffect(() => {
    loadDashboard().catch(loadError => {
      setError(loadError instanceof Error ? loadError.message : t('vocabulary_errorLoad'));
    });
  }, [loadDashboard, t]);

  useEffect(() => {
    setActiveAudioUrl(null);

    try {
      SoundPlayer.stop();
    } catch {
      // Ignore stop errors when no clip is active.
    }
  }, [preview?.audio]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);

    try {
      await loadDashboard();
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : t('vocabulary_errorRefresh'));
    } finally {
      setIsRefreshing(false);
    }
  }, [loadDashboard, t]);

  const searchWord = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const nextPreview = await dictionaryService.lookupWord(searchTerm, language);
      setPreview(nextPreview);
      setSelectedTopicIds([]);
      setIsTopicPickerVisible(false);
    } catch (searchError) {
      setPreview(null);
      setError(searchError instanceof Error ? searchError.message : t('vocabulary_errorSearch'));
    } finally {
      setIsBusy(false);
    }
  }, [language, searchTerm, t]);

  const saveWord = useCallback(() => {
    if (!preview) {
      return;
    }

    setIsTopicPickerVisible(true);
  }, [preview]);

  const cancelSaveWord = useCallback(() => {
    setIsTopicPickerVisible(false);
    setSelectedTopicIds([]);
  }, []);

  const confirmSaveWord = useCallback(async () => {
    if (!preview) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      await vocabularyRepository.saveVocabulary(preview, selectedTopicIds);
      await loadDashboard();
      setSuccessMessage(t('vocabulary_savedSuccess', { word: preview.word }));
      setPreview(null);
      setSelectedTopicIds([]);
      setIsTopicPickerVisible(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('vocabulary_errorSave'));
    } finally {
      setIsBusy(false);
    }
  }, [loadDashboard, preview, selectedTopicIds, t]);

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
        setError(reviewError instanceof Error ? reviewError.message : t('vocabulary_errorReview'));
      } finally {
        setIsBusy(false);
      }
    },
    [loadDashboard, t],
  );

  const playAudioUrl = useCallback(
    async (audioUrl: string) => {
      if (!audioUrl.trim()) {
        return;
      }

      setError(null);

      try {
        if (activeAudioUrl === audioUrl) {
          SoundPlayer.stop();
          setActiveAudioUrl(null);
          return;
        }

        if (Platform.OS === 'ios') {
          SoundPlayer.setSpeaker(true);
        }

        SoundPlayer.playUrl(audioUrl);
        setActiveAudioUrl(audioUrl);
      } catch {
        setActiveAudioUrl(null);
        setError(t('vocabulary_errorAudio'));
      }
    },
    [activeAudioUrl, t],
  );

  const openAudio = useCallback(async () => {
    if (!preview?.audio) {
      return;
    }

    await playAudioUrl(preview.audio);
  }, [playAudioUrl, preview?.audio]);

  const previewAudio = preview?.audio ?? '';
  const isAudioPlaying = Boolean(previewAudio) && activeAudioUrl === previewAudio;

  return {
    dashboard,
    confirmSaveWord,
    cancelSaveWord,
    error,
    isAudioPlaying,
    isBusy,
    isRefreshing,
    isTopicPickerVisible,
    activeAudioUrl,
    openAudio,
    playAudioUrl,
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
