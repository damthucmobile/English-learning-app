export type SpeakingDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface SpeakingScenario {
  id: string;
  title: string;
  description: string;
  difficulty: SpeakingDifficulty;
  estimatedDurationMinutes: number;
  targetSkills: string[];
  targetPhrases: string[];
}

export interface SpeakingSession {
  id: string;
  scenarioId: string;
  transcriptNotes: string;
  transcriptSegments: string[];
  reflectionNotes: string;
  selectedPhrases: string[];
  completedAt: string;
  updatedAt: string;
}

export interface SpeakingSessionWithScenario extends SpeakingSession {
  scenarioTitle: string;
}

export interface SpeakingReviewPhrase {
  id: string;
  scenarioId: string;
  phrase: string;
  scenarioTitle: string;
  occurrenceCount: number;
  lastPracticedAt: string;
}

export type SpeakingSessionState = 'idle' | 'listening' | 'completed' | 'failed';

export type SpeechToTextErrorCode =
  | 'module-unavailable'
  | 'service-unavailable'
  | 'permission-denied'
  | 'emulator-unsupported'
  | 'recognition-unavailable'
  | 'unknown';
