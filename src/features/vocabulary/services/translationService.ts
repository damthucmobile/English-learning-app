import axios from 'axios';
import type { AppLanguage } from '@src/i18n';
import { Logger } from '@utils/logger';
import { TRANSLATION_API_BASE_URL } from '../constants';

type GoogleTranslateResponse = Array<Array<[string]>>;

const parseTranslatedText = (payload: GoogleTranslateResponse): string | null => {
  const segments = payload[0];

  if (!Array.isArray(segments) || segments.length === 0) {
    return null;
  }

  const translated = segments
    .map(segment => segment[0]?.trim())
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .trim();

  return translated || null;
};

class TranslationService {
  async translateText(text: string, language: AppLanguage): Promise<string> {
    if (!text.trim() || language === 'en') {
      return text;
    }

    try {
      const response = await axios.get<GoogleTranslateResponse>(TRANSLATION_API_BASE_URL, {
        params: {
          client: 'gtx',
          sl: 'en',
          tl: language,
          dt: 't',
          q: text,
        },
      });

      return parseTranslatedText(response.data) ?? text;
    } catch (error) {
      Logger.warn('Text translation failed, using source text instead', error, 'Vocabulary');
      return text;
    }
  }

  async translateMeanings(meanings: string[], language: AppLanguage): Promise<string[]> {
    if (language === 'en' || meanings.length === 0) {
      return meanings;
    }

    try {
      const translated = await Promise.all(
        meanings.map(meaning => this.translateText(meaning, language)),
      );

      return translated;
    } catch (error) {
      Logger.warn('Meaning translation failed, using source meanings instead', error, 'Vocabulary');
      return meanings;
    }
  }
}

export const translationService = new TranslationService();
