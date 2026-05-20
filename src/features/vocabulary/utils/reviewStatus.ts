import type { ReviewSchedule, ReviewStage } from '../types';

export interface VocabularyReviewFlags {
  isMastered: boolean;
  isUnremembered: boolean;
  canMarkKnown: boolean;
  canMarkUnknown: boolean;
}

export const getVocabularyReviewFlags = (
  stage: ReviewStage | null | undefined,
): VocabularyReviewFlags => {
  const resolvedStage = stage ?? 'first_learn';
  const isMastered = resolvedStage === 'mastered';
  const isUnremembered = resolvedStage === 'first_learn';

  return {
    isMastered,
    isUnremembered,
    canMarkKnown: !isMastered,
    canMarkUnknown: !isUnremembered,
  };
};

export const isReviewUnremembered = (review: ReviewSchedule): boolean =>
  review.stage === 'first_learn' && (review.wrongCount > 0 || review.lastReviewedAt !== null);
