import type { GrammarCorrectionResult, GrammarIssue, GrammarMode, GrammarRewrite } from '../types';
import { aiFunctionsService } from '@services/ai';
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

const buildGrammarPrompt = ({
  input,
  mode,
  language,
}: {
  input: string;
  mode: GrammarMode;
  language: 'vi' | 'en';
}) =>
  `
You are an English grammar correction engine for a mobile learning app.

Your task:
- detect grammar, word choice, punctuation, spelling, and style issues
- correct the text accurately
- explain each issue clearly for a learner
- produce 3 rewrites: casual, natural, academic

Rules:
- never claim incorrect English is correct
- if the text has grammar errors such as "Where is you?", you must flag them
- keep corrected text natural and concise
- explanations must be written in ${language === 'vi' ? 'Vietnamese' : 'English'}
- preserve the user's meaning
- do not add markdown
- output strict JSON only

Mode: ${mode}
Input text: ${input}

JSON fields:
- originalText: string
- correctedText: string
- summary: string
- issues: array of { id, sourceText, correctedText, category, explanation, suggestion? }
- rewrites: array of { mode, text }
`.trim();

const GRAMMAR_RESPONSE_SHAPE = `{
  "originalText": "string",
  "correctedText": "string",
  "summary": "string",
  "issues": [
    {
      "id": "string",
      "sourceText": "string",
      "correctedText": "string",
      "category": "grammar | word-choice | punctuation | spelling | style",
      "explanation": "string",
      "suggestion": "string"
    }
  ],
  "rewrites": [
    {
      "mode": "casual | natural | academic",
      "text": "string"
    }
  ]
}`;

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
      return await aiFunctionsService.postJson<GrammarCorrectionResult>('checkGrammar', {
        text: input,
        mode,
        language,
      });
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
