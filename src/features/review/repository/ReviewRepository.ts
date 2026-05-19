import type { AppLanguage } from '@src/i18n';
import { ipaRepository, mapIpaWeakScoreToStage } from '@features/ipa';
import { speakingSessionRepository } from '@features/speaking';
import { subtitleRepository } from '@features/subtitle';
import { vocabularyRepository } from '@features/vocabulary';
import type { ReviewQueueItem } from '@features/vocabulary/types';
import type { ReviewDashboardData, ReviewItem } from '../types';
import { reviewActionRepository } from './ReviewActionRepository';

class ReviewRepository {
  private isDueAtOrBeforeNow(dateString: string | null): boolean {
    if (!dateString) {
      return true;
    }

    return new Date(dateString).getTime() <= Date.now();
  }

  private mapVocabularyReview(item: ReviewQueueItem): ReviewItem {
    return {
      id: item.review.id,
      sourceType: 'vocabulary',
      sourceId: item.vocabulary.id,
      title: item.vocabulary.word,
      subtitle: item.vocabulary.meanings[0],
      stage: item.review.stage,
      dueAt: item.review.nextReviewAt,
      streak: item.review.streak,
      masteryLevel: item.review.masteryLevel,
    };
  }

  private mapIpaReview(
    item: Awaited<ReturnType<typeof ipaRepository.getWeakUnits>>[number],
  ): ReviewItem {
    return {
      id: `ipa-${item.id}`,
      sourceType: 'ipa',
      sourceId: item.id,
      title: `${item.symbol} ${item.title}`,
      subtitle: `${item.exampleWords.join(' · ')} · weak ${item.progress.weakScore}`,
      stage: mapIpaWeakScoreToStage(item.progress.weakScore, item.progress.correctCount),
      dueAt: item.progress.lastPracticedAt,
      streak: item.progress.correctCount,
      masteryLevel: Math.max(0, 100 - item.progress.weakScore * 20),
    };
  }

  private mapSubtitleReview(
    item: Awaited<ReturnType<typeof subtitleRepository.getSavedSentences>>[number],
  ): ReviewItem {
    return {
      id: `subtitle-${item.id}`,
      sourceType: 'subtitle',
      sourceId: item.id,
      title: item.text,
      subtitle: item.translation ?? item.mediaTitle,
      stage: 'first_learn',
      dueAt: item.savedAt,
      streak: 1,
      masteryLevel: 20,
    };
  }

  private mapSpeakingReview(
    item: Awaited<ReturnType<typeof speakingSessionRepository.getReviewPhrases>>[number],
  ): ReviewItem {
    return {
      id: `speaking-${item.id}`,
      sourceType: 'speaking',
      sourceId: item.id,
      title: item.phrase,
      subtitle: `${item.scenarioTitle} · ${item.occurrenceCount}x`,
      stage:
        item.occurrenceCount >= 3
          ? 'review_2'
          : item.occurrenceCount >= 2
            ? 'review_1'
            : 'first_learn',
      dueAt: item.lastPracticedAt,
      streak: item.occurrenceCount,
      masteryLevel: Math.min(100, item.occurrenceCount * 25),
    };
  }

  async getDashboardData(language: AppLanguage): Promise<ReviewDashboardData> {
    const [dashboard, weakUnits, savedSentences, speakingPhrases] = await Promise.all([
      vocabularyRepository.getDashboardData(language),
      ipaRepository.getWeakUnits(),
      subtitleRepository.getSavedSentences(),
      speakingSessionRepository.getReviewPhrases(),
    ]);

    const vocabularyItems = dashboard.dueReviews.map(item => this.mapVocabularyReview(item));
    const ipaItems = weakUnits.map(item => this.mapIpaReview(item));
    const subtitleItems = (
      await Promise.all(
        savedSentences.map(async item => {
          const action = await reviewActionRepository.getAction('subtitle', item.id);
          const reviewItem = this.mapSubtitleReview(item);
          return {
            ...reviewItem,
            dueAt: action?.nextReviewAt ?? reviewItem.dueAt,
            streak: (action?.completedCount ?? 0) + reviewItem.streak,
          };
        }),
      )
    ).filter(item => this.isDueAtOrBeforeNow(item.dueAt));
    const speakingItems = (
      await Promise.all(
        speakingPhrases.map(async item => {
          const action = await reviewActionRepository.getAction('speaking', item.id);
          const reviewItem = this.mapSpeakingReview(item);
          return {
            ...reviewItem,
            dueAt: action?.nextReviewAt ?? reviewItem.dueAt,
            streak: (action?.completedCount ?? 0) + reviewItem.streak,
          };
        }),
      )
    ).filter(item => this.isDueAtOrBeforeNow(item.dueAt));
    const dueItems = [...vocabularyItems, ...ipaItems, ...subtitleItems, ...speakingItems];
    const bestIpaStreak = weakUnits.reduce(
      (max, item) => Math.max(max, item.progress.correctCount),
      0,
    );
    const bestSpeakingStreak = speakingPhrases.reduce(
      (max, item) => Math.max(max, item.occurrenceCount),
      0,
    );

    return {
      dueItems,
      stats: {
        totalItems:
          dashboard.stats.totalSaved +
          weakUnits.length +
          savedSentences.length +
          speakingPhrases.length,
        dueToday:
          dashboard.stats.dueToday + ipaItems.length + subtitleItems.length + speakingItems.length,
        bestStreak: dashboard.dueReviews.reduce(
          (max, item) => Math.max(max, item.review.streak),
          Math.max(bestIpaStreak, bestSpeakingStreak),
        ),
      },
    };
  }
}

export const reviewRepository = new ReviewRepository();
