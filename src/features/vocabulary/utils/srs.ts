import { REVIEW_STAGE_ORDER, type ReviewSchedule, type ReviewStage } from '../types';

const REVIEW_STAGE_DAYS: Record<ReviewStage, number | null> = {
  first_learn: 0,
  review_1: 1,
  review_2: 3,
  review_3: 7,
  review_4: 14,
  mastered: null,
};

const LAST_STAGE_INDEX = REVIEW_STAGE_ORDER.length - 1;

const addDays = (date: Date, days: number): string => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate.toISOString();
};

const getMasteryLevel = (stageIndex: number): number =>
  Math.round((stageIndex / LAST_STAGE_INDEX) * 100);

export const createInitialReviewSchedule = (vocabularyId: string): ReviewSchedule => {
  const now = new Date().toISOString();

  return {
    id: `review-${vocabularyId}`,
    vocabularyId,
    stage: 'first_learn',
    nextReviewAt: now,
    lastReviewedAt: null,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    masteryLevel: 0,
    createdAt: now,
    updatedAt: now,
  };
};

export const getNextReviewSchedule = (
  schedule: ReviewSchedule,
  isCorrect: boolean,
  reviewedAt = new Date(),
): ReviewSchedule => {
  const currentIndex = REVIEW_STAGE_ORDER.indexOf(schedule.stage);
  const nextIndex = isCorrect
    ? Math.min(currentIndex + 1, LAST_STAGE_INDEX)
    : Math.max(currentIndex - 1, 0);
  const nextStage = REVIEW_STAGE_ORDER[nextIndex];
  const daysUntilNext = REVIEW_STAGE_DAYS[nextStage];

  return {
    ...schedule,
    stage: nextStage,
    nextReviewAt: daysUntilNext === null ? null : addDays(reviewedAt, daysUntilNext),
    lastReviewedAt: reviewedAt.toISOString(),
    correctCount: schedule.correctCount + (isCorrect ? 1 : 0),
    wrongCount: schedule.wrongCount + (isCorrect ? 0 : 1),
    streak: isCorrect ? schedule.streak + 1 : 0,
    masteryLevel: getMasteryLevel(nextIndex),
    updatedAt: reviewedAt.toISOString(),
  };
};

export const isDueToday = (nextReviewAt: string | null, referenceDate = new Date()): boolean => {
  if (!nextReviewAt) {
    return false;
  }

  return new Date(nextReviewAt).getTime() <= referenceDate.getTime();
};
