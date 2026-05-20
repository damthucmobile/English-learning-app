import type { GrammarCorrectionResult, GrammarIssue, GrammarMode, GrammarRewrite } from '../types';
import { aiFeatureService } from '@services/ai';
import { Logger } from '@utils/logger';

interface ReplacementRule {
  pattern: RegExp;
  replacement: string;
  category: GrammarIssue['category'];
  explanation: string;
  suggestion?: string;
}

const REPLACEMENT_RULES: ReplacementRule[] = [
  {
    pattern: /\brealy\b/gi,
    replacement: 'really',
    category: 'spelling',
    explanation: '"realy" is a spelling mistake. The correct form is "really".',
  },
  {
    pattern: /\bvery like\b/gi,
    replacement: 'really like',
    category: 'word-choice',
    explanation: 'In natural English, "really like" is more appropriate than "very like".',
  },
  {
    pattern: /\bdont\b/gi,
    replacement: "don't",
    category: 'punctuation',
    explanation: 'The contraction needs an apostrophe: "don\'t".',
  },
  {
    pattern: /\bi\b/g,
    replacement: 'I',
    category: 'grammar',
    explanation: 'The pronoun "I" must always be capitalized.',
  },
  {
    pattern: /\bwhere is you\b/gi,
    replacement: 'Where are you',
    category: 'grammar',
    explanation: 'Use "are" with the pronoun "you": "Where are you?"',
  },
];

const normalizeSentence = (text: string) => {
  const trimmed = text.trim().replace(/\s+/g, ' ');

  if (!trimmed) {
    return trimmed;
  }

  const withCapitalizedStart = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(withCapitalizedStart) ? withCapitalizedStart : `${withCapitalizedStart}.`;
};

const buildRewrites = (correctedText: string, mode: GrammarMode): GrammarRewrite[] => {
  const naturalText = correctedText;
  const casualText = correctedText.replace(/do not/gi, "don't").replace(/cannot/gi, "can't");
  const academicText =
    mode === 'academic'
      ? correctedText.replace(/really like/gi, 'strongly appreciate')
      : correctedText.replace(/I think/gi, 'I believe');

  return [
    { mode: 'natural', text: naturalText },
    { mode: 'casual', text: casualText },
    { mode: 'academic', text: academicText },
  ];
};

class GrammarCorrectionService {
  private correctTextLocally(input: string, mode: GrammarMode): GrammarCorrectionResult {
    const originalText = input.trim();
    let correctedText = normalizeSentence(originalText);
    const issues: GrammarIssue[] = [];

    REPLACEMENT_RULES.forEach((rule, index) => {
      const matches = correctedText.match(rule.pattern);

      if (!matches) {
        return;
      }

      correctedText = correctedText.replace(rule.pattern, rule.replacement);
      issues.push({
        id: `${rule.category}-${index}`,
        sourceText: matches[0],
        correctedText: rule.replacement,
        category: rule.category,
        explanation: rule.explanation,
        suggestion: rule.suggestion,
      });
    });

    correctedText = normalizeSentence(correctedText);

    return {
      originalText,
      correctedText,
      summary:
        issues.length > 0
          ? `Found ${issues.length} improvement${issues.length > 1 ? 's' : ''}.`
          : 'Your sentence already looks clear.',
      issues,
      rewrites: buildRewrites(correctedText, mode),
    };
  }

  async correctText(
    input: string,
    mode: GrammarMode,
    language: 'vi' | 'en' = 'en',
  ): Promise<GrammarCorrectionResult> {
    try {
      return await aiFeatureService.checkGrammar(input, mode, language);
    } catch (error) {
      Logger.warn(
        'Remote grammar function failed; falling back to local correction',
        error,
        'GrammarCorrectionService',
      );
      return this.correctTextLocally(input, mode);
    }
  }
}

export const grammarCorrectionService = new GrammarCorrectionService();
