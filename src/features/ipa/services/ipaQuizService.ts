import type { MinimalPairItem } from '../types';

interface QuizUnitRef {
  id: string;
}

interface NextQuizTarget {
  unitId: string;
  quizIndex: number;
}

interface ResolvedQuizOption {
  key: 'A' | 'B';
  text: string;
}

interface ResolvedQuizItem {
  answer: 'A' | 'B';
  options: ResolvedQuizOption[];
}

const hashQuizId = (value: string): number =>
  value.split('').reduce((total, character) => total + character.charCodeAt(0), 0);

export const resolveDisplayedQuizItem = (quizItem: MinimalPairItem): ResolvedQuizItem => {
  const shouldSwapOptions = hashQuizId(quizItem.id) % 2 === 1;

  if (!shouldSwapOptions) {
    return {
      answer: quizItem.answer,
      options: [
        { key: 'A', text: quizItem.optionA },
        { key: 'B', text: quizItem.optionB },
      ],
    };
  }

  return {
    answer: quizItem.answer === 'A' ? 'B' : 'A',
    options: [
      { key: 'A', text: quizItem.optionB },
      { key: 'B', text: quizItem.optionA },
    ],
  };
};

export const resolveNextQuizTarget = (
  units: QuizUnitRef[],
  selectedUnitId: string,
  currentQuizIndex: number,
  quizItems: MinimalPairItem[],
): NextQuizTarget | null => {
  const unitsWithPairs = units.filter(unit =>
    quizItems.some(quizItem => quizItem.unitId === unit.id),
  );

  if (!unitsWithPairs.length) {
    return null;
  }

  const selectedUnitPairs = quizItems.filter(item => item.unitId === selectedUnitId);

  if (selectedUnitPairs.length > 1 && currentQuizIndex < selectedUnitPairs.length - 1) {
    return {
      unitId: selectedUnitId,
      quizIndex: currentQuizIndex + 1,
    };
  }

  const currentUnitIndex = unitsWithPairs.findIndex(unit => unit.id === selectedUnitId);
  const nextUnitIndex = currentUnitIndex >= 0 ? (currentUnitIndex + 1) % unitsWithPairs.length : 0;

  return {
    unitId: unitsWithPairs[nextUnitIndex]?.id ?? unitsWithPairs[0].id,
    quizIndex: 0,
  };
};
