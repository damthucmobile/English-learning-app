import {
  getVocabularyReviewFlags,
  isReviewUnremembered,
} from '@src/features/vocabulary/utils/reviewStatus';
import type { ReviewSchedule } from '@src/features/vocabulary/types';

const buildReview = (overrides: Partial<ReviewSchedule> = {}): ReviewSchedule => ({
  id: 'review-1',
  vocabularyId: 'vocab-1',
  stage: 'first_learn',
  nextReviewAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  lastReviewedAt: null,
  correctCount: 0,
  wrongCount: 0,
  streak: 0,
  masteryLevel: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  updatedAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  ...overrides,
});

describe('vocabulary review status', () => {
  it('treats a new first-learn item as not yet unremembered', () => {
    expect(isReviewUnremembered(buildReview())).toBe(false);
  });

  it('treats reviewed first-learn items as unremembered', () => {
    expect(
      isReviewUnremembered(
        buildReview({
          wrongCount: 1,
          lastReviewedAt: new Date('2026-01-02T00:00:00.000Z').toISOString(),
        }),
      ),
    ).toBe(true);
  });

  it('keeps learning and mastered actions separate by review stage', () => {
    expect(getVocabularyReviewFlags('first_learn')).toEqual({
      isMastered: false,
      isUnremembered: true,
      canMarkKnown: true,
      canMarkUnknown: false,
    });
    expect(getVocabularyReviewFlags('review_2')).toEqual({
      isMastered: false,
      isUnremembered: false,
      canMarkKnown: true,
      canMarkUnknown: true,
    });
    expect(getVocabularyReviewFlags('mastered')).toEqual({
      isMastered: true,
      isUnremembered: false,
      canMarkKnown: false,
      canMarkUnknown: true,
    });
  });
});
