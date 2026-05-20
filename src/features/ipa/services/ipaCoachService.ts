import { aiFunctionsService } from '@services/ai';
import { Logger } from '@utils/logger';
import { MINIMAL_PAIRS } from '../data';
import type { IpaAiPracticePack, IpaUnit } from '../types';

type IpaCoachResponse = IpaAiPracticePack;

const IPA_COACH_RESPONSE_SHAPE = `{
  "coachNote": "string",
  "focusWords": ["string"],
  "contrastPairs": ["string"],
  "shadowingSentence": "string",
  "listeningCue": "string"
}`;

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

const buildIpaCoachPrompt = ({ unit, language }: { unit: IpaUnit; language: 'vi' | 'en' }) => {
  const contrastPairs = MINIMAL_PAIRS.filter(item => item.unitId === unit.id)
    .map(item => `${item.optionA} / ${item.optionB}`)
    .join(', ');

  return `
You are a pronunciation coach for a mobile English learning app.

Generate a concise pronunciation practice pack for one target sound.

Target sound: ${unit.symbol}
Sound title: ${unit.title}
Anchor word: ${unit.shortLabel}
Description: ${unit.description.join(' ')}
Mouth tips: ${unit.mouthTips.join(' ')}
Example words: ${unit.exampleWords.join(', ')}
Common mistakes: ${unit.commonMistakes.join(' ')}
Known contrast pairs: ${contrastPairs || 'none yet'}

Rules:
- Return strict JSON only
- Keep every field concise and mobile-friendly
- Focus on pronunciation and listening discrimination
- Use practical, common vocabulary that helps Vietnamese learners
- Write the response in ${language === 'vi' ? 'Vietnamese' : 'English'}
- focusWords must contain 5 to 6 useful practice words
- contrastPairs must contain 3 to 4 short contrasts, each as "wordA / wordB"
- shadowingSentence must be one short natural sentence that is good for repetition
- listeningCue should tell the learner what to notice while listening
`.trim();
};

class IpaCoachService {
  private readonly cache = new Map<string, IpaAiPracticePack>();

  private sanitizePracticePack(
    response: Partial<IpaCoachResponse>,
    fallback: IpaAiPracticePack,
  ): IpaAiPracticePack {
    return {
      coachNote:
        typeof response.coachNote === 'string' && response.coachNote.trim().length > 0
          ? response.coachNote.trim()
          : fallback.coachNote,
      focusWords: Array.isArray(response.focusWords)
        ? uniqueStrings(
            response.focusWords.filter(value => typeof value === 'string'),
            6,
          )
        : fallback.focusWords,
      contrastPairs: Array.isArray(response.contrastPairs)
        ? uniqueStrings(
            response.contrastPairs.filter(value => typeof value === 'string'),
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
      const response = await aiFunctionsService.generateStructuredJson<IpaCoachResponse>({
        prompt: buildIpaCoachPrompt({ unit, language }),
        responseShape: IPA_COACH_RESPONSE_SHAPE,
        temperature: 0.4,
      });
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
