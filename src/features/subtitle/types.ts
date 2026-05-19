export type MediaDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface MediaItem {
  id: string;
  title: string;
  difficulty: MediaDifficulty;
  durationSeconds: number;
  tags: string[];
  mediaUri?: string;
}

export interface MediaSubtitle {
  id: string;
  mediaId: string;
  startMs: number;
  endMs: number;
  text: string;
  translation?: string;
  keywords?: string[];
  grammarNote?: string;
}

export interface SavedSentence {
  id: string;
  mediaId: string;
  subtitleId: string;
  text: string;
  translation?: string;
  savedAt: string;
}

export interface SavedSentenceWithContext extends SavedSentence {
  mediaTitle: string;
  keywords: string[];
  grammarNote?: string;
}
