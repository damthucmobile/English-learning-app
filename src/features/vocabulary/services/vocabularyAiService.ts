import { aiFeatureService, type VocabularyAiLearningPack } from '@services/ai';
import type { VocabularyPreview } from '../types';

type AppLanguage = 'vi' | 'en';

class VocabularyAiService {
  async getLearningPack(
    preview: Pick<VocabularyPreview, 'word' | 'phonetic' | 'meanings' | 'examples'>,
    language: AppLanguage,
  ): Promise<VocabularyAiLearningPack> {
    return aiFeatureService.getVocabularyLearningPack({
      word: preview.word,
      phonetic: preview.phonetic,
      meanings: preview.meanings,
      examples: preview.examples,
      language,
    });
  }
}

export const vocabularyAiService = new VocabularyAiService();
