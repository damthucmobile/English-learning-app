import type { ReviewStage } from '@features/vocabulary/types';
import { Storage } from '@utils/storage';
import { IPA_UNITS } from '../data';
import type { IpaUnitProgress, IpaUnitWithProgress } from '../types';

const IPA_PROGRESS_STORAGE_KEY = 'ipa_progress_v1';
const WEAK_SOUND_THRESHOLD = 2;

const createEmptyProgress = (unitId: string): IpaUnitProgress => ({
  unitId,
  correctCount: 0,
  wrongCount: 0,
  weakScore: 0,
  lastPracticedAt: null,
  updatedAt: new Date(0).toISOString(),
});

export const calculateWeakScore = (currentWeakScore: number, isCorrect: boolean): number =>
  isCorrect ? Math.max(0, currentWeakScore - 1) : currentWeakScore + 2;

export const mapIpaWeakScoreToStage = (weakScore: number, correctCount: number): ReviewStage => {
  if (weakScore >= 4) {
    return 'first_learn';
  }

  if (weakScore >= WEAK_SOUND_THRESHOLD) {
    return 'review_1';
  }

  if (correctCount >= 5) {
    return 'mastered';
  }

  if (correctCount >= 3) {
    return 'review_3';
  }

  if (correctCount >= 1) {
    return 'review_2';
  }

  return 'first_learn';
};

class IpaRepository {
  private async readProgressMap(): Promise<Record<string, IpaUnitProgress>> {
    return (await Storage.get<Record<string, IpaUnitProgress>>(IPA_PROGRESS_STORAGE_KEY)) ?? {};
  }

  private async writeProgressMap(progressMap: Record<string, IpaUnitProgress>): Promise<void> {
    await Storage.set(IPA_PROGRESS_STORAGE_KEY, progressMap);
  }

  async getUnitsWithProgress(): Promise<IpaUnitWithProgress[]> {
    const progressMap = await this.readProgressMap();

    return IPA_UNITS.map(unit => ({
      ...unit,
      progress: progressMap[unit.id] ?? createEmptyProgress(unit.id),
    }));
  }

  async recordMinimalPairAttempt(unitId: string, isCorrect: boolean): Promise<IpaUnitProgress> {
    const progressMap = await this.readProgressMap();
    const previous = progressMap[unitId] ?? createEmptyProgress(unitId);
    const nextProgress: IpaUnitProgress = {
      unitId,
      correctCount: previous.correctCount + (isCorrect ? 1 : 0),
      wrongCount: previous.wrongCount + (isCorrect ? 0 : 1),
      weakScore: calculateWeakScore(previous.weakScore, isCorrect),
      lastPracticedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await this.writeProgressMap({
      ...progressMap,
      [unitId]: nextProgress,
    });

    return nextProgress;
  }

  async getWeakUnits(limit = 5): Promise<IpaUnitWithProgress[]> {
    const units = await this.getUnitsWithProgress();

    return units
      .filter(unit => unit.progress.weakScore >= WEAK_SOUND_THRESHOLD)
      .sort((left, right) => {
        if (right.progress.weakScore !== left.progress.weakScore) {
          return right.progress.weakScore - left.progress.weakScore;
        }

        return right.progress.wrongCount - left.progress.wrongCount;
      })
      .slice(0, limit);
  }
}

export const ipaRepository = new IpaRepository();
