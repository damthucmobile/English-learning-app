import { Alert } from 'react-native';
import { useCallback, useState } from 'react';
import { useI18n } from '@src/i18n';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import type { VocabularyItem } from '../types';

interface UseVocabularyItemActionsOptions {
  onRefresh: () => Promise<void>;
}

export const useVocabularyItemActions = ({ onRefresh }: UseVocabularyItemActionsOptions) => {
  const { t } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const runAction = useCallback(
    async (item: VocabularyItem, action: (vocabularyId: string) => Promise<void>) => {
      if (isSubmitting) {
        return;
      }

      setIsSubmitting(true);

      try {
        await action(item.id);
        await onRefresh();
      } catch (error) {
        Alert.alert(
          t('vocabulary_actionErrorTitle'),
          error instanceof Error ? error.message : t('vocabulary_actionErrorMessage'),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, onRefresh, t],
  );

  const markKnown = useCallback(
    async (item: VocabularyItem) => {
      await runAction(item, vocabularyId =>
        vocabularyRepository.setVocabularyKnownState(vocabularyId, true),
      );
    },
    [runAction],
  );

  const markUnknown = useCallback(
    async (item: VocabularyItem) => {
      await runAction(item, vocabularyId =>
        vocabularyRepository.setVocabularyKnownState(vocabularyId, false),
      );
    },
    [runAction],
  );

  const deleteVocabulary = useCallback(
    (item: VocabularyItem) => {
      if (isSubmitting) {
        return;
      }

      Alert.alert(
        t('vocabulary_actionDeleteConfirmTitle'),
        t('vocabulary_actionDeleteConfirmMessage', { word: item.word }),
        [
          {
            text: t('vocabulary_actionDeleteCancel'),
            style: 'cancel',
          },
          {
            text: t('vocabulary_actionDelete'),
            style: 'destructive',
            onPress: () => {
              runAction(item, vocabularyId =>
                vocabularyRepository.deleteVocabulary(vocabularyId),
              ).catch(() => undefined);
            },
          },
        ],
      );
    },
    [isSubmitting, runAction, t],
  );

  return {
    isSubmitting,
    markKnown,
    markUnknown,
    deleteVocabulary,
  };
};

export default useVocabularyItemActions;
