import axios from 'axios';
import { Logger } from '@utils/logger';
import { DICTIONARY_API_BASE_URL } from '../constants';
import type { VocabularyPreview } from '../types';

interface DictionaryPhonetic {
  text?: string;
  audio?: string;
}

interface DictionaryMeaningDefinition {
  definition?: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface DictionaryMeaning {
  definitions?: DictionaryMeaningDefinition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictionaryEntry {
  word?: string;
  phonetic?: string;
  phonetics?: DictionaryPhonetic[];
  meanings?: DictionaryMeaning[];
}

const compactStrings = (values: Array<string | undefined>): string[] => {
  const cleaned = values
    .map(value => value?.trim())
    .filter((value): value is string => Boolean(value));
  return Array.from(new Set(cleaned));
};

const slicePreview = (values: string[], max: number): string[] => values.slice(0, max);

const mapEntryToPreview = (entry: DictionaryEntry): VocabularyPreview => {
  const phonetic = entry.phonetic ?? entry.phonetics?.find(item => item.text)?.text ?? '';
  const audio = entry.phonetics?.find(item => item.audio)?.audio ?? '';
  const meanings = compactStrings(
    entry.meanings?.flatMap(
      meaning => meaning.definitions?.map(definition => definition.definition) ?? [],
    ) ?? [],
  );
  const examples = compactStrings(
    entry.meanings?.flatMap(
      meaning => meaning.definitions?.map(definition => definition.example) ?? [],
    ) ?? [],
  );
  const synonyms = compactStrings(
    entry.meanings?.flatMap(meaning => [
      ...(meaning.synonyms ?? []),
      ...(meaning.definitions?.flatMap(definition => definition.synonyms ?? []) ?? []),
    ]) ?? [],
  );
  const antonyms = compactStrings(
    entry.meanings?.flatMap(meaning => [
      ...(meaning.antonyms ?? []),
      ...(meaning.definitions?.flatMap(definition => definition.antonyms ?? []) ?? []),
    ]) ?? [],
  );

  return {
    word: entry.word?.trim() ?? '',
    phonetic,
    audio,
    meanings: slicePreview(meanings, 6),
    examples: slicePreview(examples, 3),
    synonyms: slicePreview(synonyms, 8),
    antonyms: slicePreview(antonyms, 8),
  };
};

class DictionaryService {
  async lookupWord(query: string): Promise<VocabularyPreview> {
    const word = query.trim().toLowerCase();

    if (!word) {
      throw new Error('Please enter a word to search.');
    }

    try {
      const response = await axios.get<DictionaryEntry[]>(
        `${DICTIONARY_API_BASE_URL}/${encodeURIComponent(word)}`,
      );
      const preview = mapEntryToPreview(response.data[0] ?? {});

      if (!preview.word || preview.meanings.length === 0) {
        throw new Error('No vocabulary data found for this word.');
      }

      return preview;
    } catch (error) {
      Logger.error('Dictionary lookup failed', error, 'Vocabulary');
      throw new Error('Unable to fetch this word right now. Please try another term.');
    }
  }
}

export const dictionaryService = new DictionaryService();
