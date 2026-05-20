import { aiFeatureService } from '@services/ai';
import { Logger } from '@utils/logger';
import { MINIMAL_PAIRS } from '../data';
import type { IpaAiPracticePack, IpaUnit } from '../types';

const uniqueStrings = (values: string[], limit: number): string[] => {
  const normalizedValues = values.map(value => value.trim()).filter(value => value.length > 0);

  return Array.from(new Set(normalizedValues)).slice(0, limit);
};

const createFallbackShadowingSentence = (words: string[], language: 'vi' | 'en'): string => {
  const [firstWord = 'sound', secondWord = 'word'] = words;

  return language === 'vi'
    ? `Hãy đọc chậm ${firstWord} và ${secondWord}, rồi đặt chúng trong một câu ngắn rõ ràng.`
    : `Say ${firstWord} and ${secondWord} slowly, then place them in one short clear sentence.`;
};

const createFallbackPracticePack = (unit: IpaUnit, language: 'vi' | 'en'): IpaAiPracticePack => {
  const contrastPairs = MINIMAL_PAIRS.filter(item => item.unitId === unit.id)
    .map(item => `${item.optionA} / ${item.optionB}`)
    .slice(0, 4);

  const focusWords = uniqueStrings(unit.exampleWords, 6);
  const firstTip = unit.mouthTips[0] ?? unit.description[0] ?? '';
  const firstMistake = unit.commonMistakes[0] ?? '';

  return {
    coachNote:
      language === 'vi'
        ? `Tập trung giữ âm ${unit.symbol} ổn định trong các từ ngắn trước, rồi mới tăng tốc trong câu.`
        : `Keep the ${unit.symbol} sound stable in short words first, then speed up inside full sentences.`,
    focusWords,
    contrastPairs,
    shadowingSentence: createFallbackShadowingSentence(focusWords, language),
    listeningCue:
      language === 'vi'
        ? [firstTip, firstMistake].filter(Boolean).join(' ')
        : [firstTip, firstMistake].filter(Boolean).join(' '),
  };
};

class IpaCoachService {
  private readonly cache = new Map<string, IpaAiPracticePack>();

  private sanitizePracticePack(
    response: Partial<IpaAiPracticePack>,
    fallback: IpaAiPracticePack,
  ): IpaAiPracticePack {
    return {
      coachNote:
        typeof response.coachNote === 'string' && response.coachNote.trim().length > 0
          ? response.coachNote.trim()
          : fallback.coachNote,
      focusWords: Array.isArray(response.focusWords)
        ? uniqueStrings(
            response.focusWords.filter((value): value is string => typeof value === 'string'),
            6,
          )
        : fallback.focusWords,
      contrastPairs: Array.isArray(response.contrastPairs)
        ? uniqueStrings(
            response.contrastPairs.filter((value): value is string => typeof value === 'string'),
            4,
          )
        : fallback.contrastPairs,
      shadowingSentence:
        typeof response.shadowingSentence === 'string' &&
        response.shadowingSentence.trim().length > 0
          ? response.shadowingSentence.trim()
          : fallback.shadowingSentence,
      listeningCue:
        typeof response.listeningCue === 'string' && response.listeningCue.trim().length > 0
          ? response.listeningCue.trim()
          : fallback.listeningCue,
    };
  }

  async getPracticePack(
    unit: IpaUnit,
    language: 'vi' | 'en',
    forceRefresh = false,
  ): Promise<IpaAiPracticePack> {
    const cacheKey = `${unit.id}:${language}`;
    const fallback = createFallbackPracticePack(unit, language);

    if (!forceRefresh) {
      const cached = this.cache.get(cacheKey);

      if (cached) {
        return cached;
      }
    }

    try {
      const response = await aiFeatureService.getIpaPracticePack(unit, language);
      const sanitizedResponse = this.sanitizePracticePack(response, fallback);

      this.cache.set(cacheKey, sanitizedResponse);
      return sanitizedResponse;
    } catch (error) {
      Logger.warn('Falling back to local IPA coach pack', error, 'IpaCoachService');
      this.cache.set(cacheKey, fallback);
      return fallback;
    }
  }
}

export const ipaCoachService = new IpaCoachService();
