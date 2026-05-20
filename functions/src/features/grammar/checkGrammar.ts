import * as logger from 'firebase-functions/logger';
import { onRequest } from 'firebase-functions/v2/https';
import { generateStructuredJson } from '../../ai/gemini';

type GrammarMode = 'standard' | 'academic' | 'ielts' | 'business';

interface GrammarIssue {
  id: string;
  sourceText: string;
  correctedText: string;
  category: 'grammar' | 'word-choice' | 'punctuation' | 'spelling' | 'style';
  explanation: string;
  suggestion?: string;
}

interface GrammarCorrectionResult {
  originalText: string;
  correctedText: string;
  summary: string;
  issues: GrammarIssue[];
  rewrites: Array<{
    mode: 'casual' | 'natural' | 'academic';
    text: string;
  }>;
}

const VALID_MODES: GrammarMode[] = ['standard', 'academic', 'ielts', 'business'];

const buildPrompt = ({
  text,
  mode,
  language,
}: {
  text: string;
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
- if the text has grammar errors such as
  "Where is you?", you must flag them
- keep corrected text natural and concise
- explanations must be written in
  ${language === 'vi' ? 'Vietnamese' : 'English'}
- preserve the user's meaning
- do not add markdown
- output strict JSON only

Mode: ${mode}
Input text: ${text}

JSON fields:
- originalText: string
- correctedText: string
- summary: string
- issues: array of {
  id, sourceText, correctedText, category, explanation, suggestion?
}
- rewrites: array of { mode, text }
`.trim();

const RESPONSE_SHAPE = `{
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

export const checkGrammar = onRequest(
  {
    cors: true,
    invoker: 'public',
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const text = typeof request.body?.text === 'string' ? request.body.text.trim() : '';
    const mode = VALID_MODES.includes(request.body?.mode as GrammarMode)
      ? (request.body.mode as GrammarMode)
      : 'standard';
    const language = request.body?.language === 'vi' ? 'vi' : 'en';

    if (!text) {
      response.status(400).json({ error: 'Text is required.' });
      return;
    }

    try {
      const result = await generateStructuredJson<GrammarCorrectionResult>({
        prompt: buildPrompt({ text, mode, language }),
        responseShape: RESPONSE_SHAPE,
      });

      response.status(200).json(result);
    } catch (error) {
      logger.error('Grammar check failed', error);
      response.status(500).json({ error: 'Grammar check failed.' });
    }
  },
);
