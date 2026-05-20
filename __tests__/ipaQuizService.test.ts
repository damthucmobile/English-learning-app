import {
  resolveDisplayedQuizItem,
  resolveNextQuizTarget,
} from '@features/ipa/services/ipaQuizService';
import type { MinimalPairItem } from '@features/ipa/types';

const quizItems: MinimalPairItem[] = [
  {
    id: 'pair-1',
    unitId: 'ipa-i-long',
    optionA: 'sheep',
    optionB: 'ship',
    answer: 'A',
    explanation: 'first',
  },
  {
    id: 'pair-2',
    unitId: 'ipa-i-short',
    optionA: 'live',
    optionB: 'leave',
    answer: 'A',
    explanation: 'second',
  },
  {
    id: 'pair-3',
    unitId: 'ipa-i-short',
    optionA: 'sit',
    optionB: 'seat',
    answer: 'A',
    explanation: 'third',
  },
];

describe('resolveNextQuizTarget', () => {
  it('moves to the next unit when the current unit has only one quiz pair', () => {
    const result = resolveNextQuizTarget(
      [{ id: 'ipa-i-long' }, { id: 'ipa-i-short' }],
      'ipa-i-long',
      0,
      quizItems,
    );

    expect(result).toEqual({ unitId: 'ipa-i-short', quizIndex: 0 });
  });

  it('moves to the next pair inside the same unit when more than one pair exists', () => {
    const result = resolveNextQuizTarget(
      [{ id: 'ipa-i-long' }, { id: 'ipa-i-short' }],
      'ipa-i-short',
      0,
      quizItems,
    );

    expect(result).toEqual({ unitId: 'ipa-i-short', quizIndex: 1 });
  });
});

describe('resolveDisplayedQuizItem', () => {
  it('keeps some quiz items in the original order', () => {
    const result = resolveDisplayedQuizItem(quizItems[0]);

    expect(result.options).toEqual([
      { key: 'A', text: 'sheep' },
      { key: 'B', text: 'ship' },
    ]);
    expect(result.answer).toBe('A');
  });

  it('swaps some quiz items so the correct answer is not always A', () => {
    const result = resolveDisplayedQuizItem(quizItems[1]);

    expect(result.options).toEqual([
      { key: 'A', text: 'leave' },
      { key: 'B', text: 'live' },
    ]);
    expect(result.answer).toBe('B');
  });
});
