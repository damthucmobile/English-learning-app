import {
  buildQuickCheckMultipleChoiceQuestion,
  pickRandomQuickCheckItem,
} from '../src/features/vocabulary/services/quickCheckService';
import type { VocabularyItem } from '../src/features/vocabulary/types';

const buildItem = (id: string, word: string, meaning: string): VocabularyItem => ({
  id,
  word,
  phonetic: '',
  audio: '',
  meanings: [meaning],
  examples: [],
  synonyms: [],
  antonyms: [],
  topicIds: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('vocabulary quick check service', () => {
  it('returns null when there is no saved vocabulary candidate', () => {
    expect(pickRandomQuickCheckItem([], () => 0)).toBeNull();
  });

  it('builds a multiple choice question with the correct answer and unique options', () => {
    const vocabulary = [
      buildItem('1', 'steady', 'on dinh'),
      buildItem('2', 'resilient', 'ben bi'),
      buildItem('3', 'swift', 'nhanh'),
      buildItem('4', 'careful', 'can than'),
      buildItem('5', 'steady', 'trung key duplicate word should dedupe'),
    ];

    const question = buildQuickCheckMultipleChoiceQuestion(vocabulary[0], vocabulary, () => 0);

    expect(question.prompt).toBe('on dinh');
    expect(question.correctAnswer).toBe('steady');
    expect(question.options).toContain('steady');
    expect(new Set(question.options).size).toBe(question.options.length);
    expect(question.options.length).toBeLessThanOrEqual(4);
  });
});