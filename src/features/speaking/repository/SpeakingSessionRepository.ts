import { Storage } from '@utils/storage';
import { SPEAKING_SCENARIOS } from '../data';
import type {
  SpeakingReviewPhrase,
  SpeakingScenario,
  SpeakingSession,
  SpeakingSessionWithScenario,
} from '../types';

const SPEAKING_SESSION_STORAGE_KEY = 'speaking_sessions_v1';

interface SaveSpeakingSessionInput {
  scenarioId: string;
  transcriptNotes: string;
  transcriptSegments: string[];
  reflectionNotes: string;
  selectedPhrases: string[];
}

class SpeakingSessionRepository {
  private normalizeSession(session: Partial<SpeakingSession>): SpeakingSession | null {
    if (!session.id || !session.scenarioId || !session.completedAt || !session.updatedAt) {
      return null;
    }

    const transcriptNotes =
      typeof session.transcriptNotes === 'string' ? session.transcriptNotes : '';

    return {
      id: session.id,
      scenarioId: session.scenarioId,
      transcriptNotes,
      transcriptSegments: Array.isArray(session.transcriptSegments)
        ? session.transcriptSegments.filter(
            (segment): segment is string => typeof segment === 'string' && segment.length > 0,
          )
        : transcriptNotes.trim()
          ? [transcriptNotes.trim()]
          : [],
      reflectionNotes: typeof session.reflectionNotes === 'string' ? session.reflectionNotes : '',
      selectedPhrases: Array.isArray(session.selectedPhrases)
        ? session.selectedPhrases.filter(
            (phrase): phrase is string => typeof phrase === 'string' && phrase.length > 0,
          )
        : [],
      completedAt: session.completedAt,
      updatedAt: session.updatedAt,
    };
  }

  private async readSessions(): Promise<SpeakingSession[]> {
    const rawSessions =
      (await Storage.get<Partial<SpeakingSession>[]>(SPEAKING_SESSION_STORAGE_KEY)) ?? [];

    return rawSessions.reduce<SpeakingSession[]>((sessions, session) => {
      const normalizedSession = this.normalizeSession(session);

      if (normalizedSession) {
        sessions.push(normalizedSession);
      }

      return sessions;
    }, []);
  }

  private async writeSessions(sessions: SpeakingSession[]): Promise<void> {
    await Storage.set(SPEAKING_SESSION_STORAGE_KEY, sessions);
  }

  getScenarios(): SpeakingScenario[] {
    return SPEAKING_SCENARIOS;
  }

  getScenario(scenarioId: string): SpeakingScenario | undefined {
    return SPEAKING_SCENARIOS.find(item => item.id === scenarioId);
  }

  async saveSession(input: SaveSpeakingSessionInput): Promise<SpeakingSession> {
    const nextSession: SpeakingSession = {
      id: `session-${Date.now()}`,
      scenarioId: input.scenarioId,
      transcriptNotes: input.transcriptNotes.trim(),
      transcriptSegments: input.transcriptSegments,
      reflectionNotes: input.reflectionNotes.trim(),
      selectedPhrases: input.selectedPhrases,
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const sessions = await this.readSessions();
    const nextSessions = [nextSession, ...sessions];
    await this.writeSessions(nextSessions);
    return nextSession;
  }

  async getSessionHistory(): Promise<SpeakingSessionWithScenario[]> {
    const sessions = await this.readSessions();

    return sessions
      .map(session => {
        const scenario = this.getScenario(session.scenarioId);

        if (!scenario) {
          return null;
        }

        return {
          ...session,
          scenarioTitle: scenario.title,
        };
      })
      .filter((item): item is SpeakingSessionWithScenario => item !== null)
      .sort((left, right) => right.completedAt.localeCompare(left.completedAt));
  }

  private async buildReviewPhrases(): Promise<SpeakingReviewPhrase[]> {
    const sessions = await this.getSessionHistory();
    const phraseMap = new Map<string, SpeakingReviewPhrase>();

    sessions.forEach(session => {
      session.selectedPhrases.forEach(phrase => {
        const key = `${session.scenarioId}:${phrase}`;
        const existingItem = phraseMap.get(key);

        if (existingItem) {
          phraseMap.set(key, {
            ...existingItem,
            occurrenceCount: existingItem.occurrenceCount + 1,
            lastPracticedAt:
              session.completedAt > existingItem.lastPracticedAt
                ? session.completedAt
                : existingItem.lastPracticedAt,
          });
          return;
        }

        phraseMap.set(key, {
          id: key,
          scenarioId: session.scenarioId,
          phrase,
          scenarioTitle: session.scenarioTitle,
          occurrenceCount: 1,
          lastPracticedAt: session.completedAt,
        });
      });
    });

    return Array.from(phraseMap.values()).sort((left, right) => {
      if (right.occurrenceCount !== left.occurrenceCount) {
        return right.occurrenceCount - left.occurrenceCount;
      }

      return right.lastPracticedAt.localeCompare(left.lastPracticedAt);
    });
  }

  async getReviewPhrases(limit = 5): Promise<SpeakingReviewPhrase[]> {
    const reviewPhrases = await this.buildReviewPhrases();
    return reviewPhrases.slice(0, limit);
  }

  async getReviewPhraseById(reviewPhraseId: string): Promise<SpeakingReviewPhrase | null> {
    const reviewPhrases = await this.buildReviewPhrases();
    return reviewPhrases.find(item => item.id === reviewPhraseId) ?? null;
  }
}

export const speakingSessionRepository = new SpeakingSessionRepository();
