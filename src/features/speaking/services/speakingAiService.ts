import { aiFeatureService, type SpeakingAiReply, type SpeakingSessionAnalysis } from '@services/ai';
import type { SpeakingScenario } from '../types';

type AppLanguage = 'vi' | 'en';

interface SpeakingReplyInput {
  scenario: Pick<SpeakingScenario, 'title' | 'description' | 'targetPhrases'>;
  transcriptSegments: string[];
  language: AppLanguage;
}

interface SpeakingAnalysisInput extends SpeakingReplyInput {
  selectedPhrases: string[];
  reflectionNotes?: string;
}

class SpeakingAiService {
  async getPartnerReply(input: SpeakingReplyInput): Promise<SpeakingAiReply> {
    return aiFeatureService.getSpeakingReply({
      scenarioTitle: input.scenario.title,
      scenarioDescription: input.scenario.description,
      targetPhrases: input.scenario.targetPhrases,
      transcriptSegments: input.transcriptSegments,
      language: input.language,
    });
  }

  async analyzeSession(input: SpeakingAnalysisInput): Promise<SpeakingSessionAnalysis> {
    return aiFeatureService.analyzeSpeakingSession({
      scenarioTitle: input.scenario.title,
      scenarioDescription: input.scenario.description,
      targetPhrases: input.scenario.targetPhrases,
      transcriptSegments: input.transcriptSegments,
      selectedPhrases: input.selectedPhrases,
      reflectionNotes: input.reflectionNotes,
      language: input.language,
    });
  }
}

export const speakingAiService = new SpeakingAiService();
