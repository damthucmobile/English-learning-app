import type { VocabularyItem } from '../types';

export type QuickCheckMode = 'multiple_choice' | 'pronunciation';

export interface QuickCheckMultipleChoiceQuestion {
  item: VocabularyItem;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

const normalizeOptionKey = (value: string): string => value.trim().toLocaleLowerCase();

const shuffleItems = <T>(items: T[], random: () => number): T[] => {
  const nextItems = [...items];

  for (let index = nextItems.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [nextItems[index], nextItems[swapIndex]] = [nextItems[swapIndex], nextItems[index]];
  }

  return nextItems;
};

export const pickRandomQuickCheckItem = (
  vocabulary: VocabularyItem[],
  random: () => number = Math.random,
): VocabularyItem | null => {
  const candidates = vocabulary.filter(item => item.word.trim().length > 0);

  if (!candidates.length) {
    return null;
  }

  return candidates[Math.floor(random() * candidates.length)] ?? candidates[0] ?? null;
};

export const buildQuickCheckMultipleChoiceQuestion = (
  item: VocabularyItem,
  vocabulary: VocabularyItem[],
  random: () => number = Math.random,
): QuickCheckMultipleChoiceQuestion => {
  const correctAnswer = item.word.trim();
  const prompt = item.meanings[0]?.trim() || item.word;
  const distractors = vocabulary
    .filter(candidate => candidate.id !== item.id)
    .map(candidate => candidate.word.trim())
    .filter(Boolean)
    .filter(word => normalizeOptionKey(word) !== normalizeOptionKey(correctAnswer))
    .filter(
      (word, index, words) =>
        words.findIndex(candidate => normalizeOptionKey(candidate) === normalizeOptionKey(word)) ===
        index,
    );
  const options = shuffleItems(
    [correctAnswer, ...shuffleItems(distractors, random).slice(0, 3)],
    random,
  );

  return {
    item,
    prompt,
    options,
    correctAnswer,
  };
};
