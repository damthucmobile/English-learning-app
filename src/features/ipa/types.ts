export type IpaUnitType = 'vowel' | 'consonant' | 'diphthong';

export interface IpaUnit {
  id: string;
  symbol: string;
  type: IpaUnitType;
  title: string;
  shortLabel: string;
  description: string[];
  mouthTips: string[];
  exampleWords: string[];
  audioUri?: string;
  commonMistakes: string[];
  reviewWeight: number;
}

export interface MinimalPairItem {
  id: string;
  unitId: string;
  optionA: string;
  optionB: string;
  answer: 'A' | 'B';
  explanation: string;
}

export interface IpaAiPracticePack {
  coachNote: string;
  focusWords: string[];
  contrastPairs: string[];
  shadowingSentence: string;
  listeningCue: string;
}

export interface IpaUnitProgress {
  unitId: string;
  correctCount: number;
  wrongCount: number;
  weakScore: number;
  lastPracticedAt: string | null;
  updatedAt: string;
}

export interface IpaUnitWithProgress extends IpaUnit {
  progress: IpaUnitProgress;
}
