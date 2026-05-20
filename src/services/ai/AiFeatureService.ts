import type { GrammarCorrectionResult, GrammarMode } from '@features/grammar/types';
import type { IpaAiPracticePack, IpaUnit } from '@features/ipa/types';
import { aiFunctionsService } from './AiFunctionsService';

export interface VocabularyAiLearningPack {
  summaryMeaning: string;
  memoryTip: string;
  practiceSentence: string;
  usageTip: string;
  quickCheckQuestion: string;
  quickCheckAnswer: string;
}

export interface SpeakingAiReply {
  reply: string;
  followUpQuestion: string;
  encouragement: string;
  keyPhrase: string;
}

export interface SpeakingAnalysisCorrection {
  originalText: string;
  correctedText: string;
  explanation: string;
}

export interface SpeakingSessionAnalysis {
  summary: string;
  overallScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  pronunciationScore: number;
  strengths: string[];
  improvements: string[];
  corrections: SpeakingAnalysisCorrection[];
  reviewPhrases: string[];
}

type AppLanguage = 'vi' | 'en';
type AiTaskName = 'ipa.coach' | 'vocabulary.learn' | 'speaking.reply' | 'speaking.analyze';

interface VocabularyLearningInput {
  word: string;
  phonetic?: string;
  meanings: string[];
  examples: string[];
  language: AppLanguage;
}

interface SpeakingReplyInput {
  scenarioTitle: string;
  scenarioDescription?: string;
  targetPhrases: string[];
  transcriptSegments: string[];
  language: AppLanguage;
}

interface SpeakingAnalysisInput extends SpeakingReplyInput {
  reflectionNotes?: string;
  selectedPhrases: string[];
}

class AiFeatureService {
  private async runTask<TResponse>(task: AiTaskName, payload: unknown): Promise<TResponse> {
    return this.aiPost<TResponse>('runAiTask', { task, payload });
  }

  private async aiPost<TResponse>(path: string, payload: unknown): Promise<TResponse> {
    return aiFunctionsService.postJson<TResponse>(path, payload);
  }

  async checkGrammar(
    text: string,
    mode: GrammarMode,
    language: AppLanguage,
  ): Promise<GrammarCorrectionResult> {
    return this.aiPost<GrammarCorrectionResult>('checkGrammar', {
      text,
      mode,
      language,
    });
  }

  async getIpaPracticePack(unit: IpaUnit, language: AppLanguage): Promise<IpaAiPracticePack> {
    return this.runTask<IpaAiPracticePack>('ipa.coach', {
      unit,
      language,
    });
  }

  async getVocabularyLearningPack(
    input: VocabularyLearningInput,
  ): Promise<VocabularyAiLearningPack> {
    return this.runTask<VocabularyAiLearningPack>('vocabulary.learn', input);
  }

  async getSpeakingReply(input: SpeakingReplyInput): Promise<SpeakingAiReply> {
    return this.runTask<SpeakingAiReply>('speaking.reply', input);
  }

  async analyzeSpeakingSession(input: SpeakingAnalysisInput): Promise<SpeakingSessionAnalysis> {
    return this.runTask<SpeakingSessionAnalysis>('speaking.analyze', input);
  }
}

export const aiFeatureService = new AiFeatureService();
