import * as logger from 'firebase-functions/logger';
import { onRequest } from 'firebase-functions/v2/https';
import { generateStructuredJson } from '../../ai/gemini';

type AppLanguage = 'vi' | 'en';
type AiTaskName = 'ipa.coach' | 'vocabulary.learn' | 'speaking.reply' | 'speaking.analyze';

interface IpaUnitPayload {
  id: string;
  symbol: string;
  title: string;
  shortLabel: string;
  description: string[];
  mouthTips: string[];
  exampleWords: string[];
  commonMistakes: string[];
}

interface VocabularyLearningPayload {
  word: string;
  phonetic?: string;
  meanings: string[];
  examples: string[];
  language: AppLanguage;
}

interface SpeakingReplyPayload {
  scenarioTitle: string;
  scenarioDescription?: string;
  targetPhrases: string[];
  transcriptSegments: string[];
  language: AppLanguage;
}

interface SpeakingAnalysisPayload extends SpeakingReplyPayload {
  reflectionNotes?: string;
  selectedPhrases: string[];
}

interface IpaAiPracticePack {
  coachNote: string;
  focusWords: string[];
  contrastPairs: string[];
  shadowingSentence: string;
  listeningCue: string;
}

interface VocabularyAiLearningPack {
  summaryMeaning: string;
  memoryTip: string;
  practiceSentence: string;
  usageTip: string;
  quickCheckQuestion: string;
  quickCheckAnswer: string;
}

interface SpeakingAiReply {
  reply: string;
  followUpQuestion: string;
  encouragement: string;
  keyPhrase: string;
}

interface SpeakingAnalysisCorrection {
  originalText: string;
  correctedText: string;
  explanation: string;
}

interface SpeakingSessionAnalysis {
  summary: string;
  overallScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  pronunciationScore: number;
  strengths: string[];
  improvements: string[];
  corrections: SpeakingAnalysisCorrection[];
  reviewPhrases: string[];
}

const IPA_RESPONSE_SHAPE = `{
  "coachNote": "string",
  "focusWords": ["string"],
  "contrastPairs": ["string"],
  "shadowingSentence": "string",
  "listeningCue": "string"
}`;

const VOCABULARY_RESPONSE_SHAPE = `{
  "summaryMeaning": "string",
  "memoryTip": "string",
  "practiceSentence": "string",
  "usageTip": "string",
  "quickCheckQuestion": "string",
  "quickCheckAnswer": "string"
}`;

const SPEAKING_REPLY_RESPONSE_SHAPE = `{
  "reply": "string",
  "followUpQuestion": "string",
  "encouragement": "string",
  "keyPhrase": "string"
}`;

const SPEAKING_ANALYSIS_RESPONSE_SHAPE = `{
  "summary": "string",
  "overallScore": "number",
  "fluencyScore": "number",
  "grammarScore": "number",
  "vocabularyScore": "number",
  "pronunciationScore": "number",
  "strengths": ["string"],
  "improvements": ["string"],
  "corrections": [
    {
      "originalText": "string",
      "correctedText": "string",
      "explanation": "string"
    }
  ],
  "reviewPhrases": ["string"]
}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toLanguage = (value: unknown): AppLanguage => (value === 'vi' ? 'vi' : 'en');

const toTrimmedString = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const toStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string')
        .map(item => item.trim())
        .filter(Boolean)
    : [];

const clampScore = (value: unknown): number => {
  const numericValue = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numericValue)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(numericValue)));
};

const sanitizeIpaResponse = (response: Partial<IpaAiPracticePack>): IpaAiPracticePack => ({
  coachNote: toTrimmedString(response.coachNote),
  focusWords: toStringArray(response.focusWords).slice(0, 6),
  contrastPairs: toStringArray(response.contrastPairs).slice(0, 4),
  shadowingSentence: toTrimmedString(response.shadowingSentence),
  listeningCue: toTrimmedString(response.listeningCue),
});

const sanitizeVocabularyResponse = (
  response: Partial<VocabularyAiLearningPack>,
): VocabularyAiLearningPack => ({
  summaryMeaning: toTrimmedString(response.summaryMeaning),
  memoryTip: toTrimmedString(response.memoryTip),
  practiceSentence: toTrimmedString(response.practiceSentence),
  usageTip: toTrimmedString(response.usageTip),
  quickCheckQuestion: toTrimmedString(response.quickCheckQuestion),
  quickCheckAnswer: toTrimmedString(response.quickCheckAnswer),
});

const sanitizeSpeakingReply = (response: Partial<SpeakingAiReply>): SpeakingAiReply => ({
  reply: toTrimmedString(response.reply),
  followUpQuestion: toTrimmedString(response.followUpQuestion),
  encouragement: toTrimmedString(response.encouragement),
  keyPhrase: toTrimmedString(response.keyPhrase),
});

const sanitizeSpeakingAnalysis = (
  response: Partial<SpeakingSessionAnalysis>,
): SpeakingSessionAnalysis => ({
  summary: toTrimmedString(response.summary),
  overallScore: clampScore(response.overallScore),
  fluencyScore: clampScore(response.fluencyScore),
  grammarScore: clampScore(response.grammarScore),
  vocabularyScore: clampScore(response.vocabularyScore),
  pronunciationScore: clampScore(response.pronunciationScore),
  strengths: toStringArray(response.strengths).slice(0, 4),
  improvements: toStringArray(response.improvements).slice(0, 4),
  corrections: Array.isArray(response.corrections)
    ? response.corrections
        .filter(isRecord)
        .map(item => ({
          originalText: toTrimmedString(item.originalText),
          correctedText: toTrimmedString(item.correctedText),
          explanation: toTrimmedString(item.explanation),
        }))
        .filter(item => item.originalText && item.correctedText && item.explanation)
        .slice(0, 5)
    : [],
  reviewPhrases: toStringArray(response.reviewPhrases).slice(0, 6),
});

const parseIpaPayload = (
  payload: unknown,
): { unit: IpaUnitPayload; language: AppLanguage } | null => {
  if (!isRecord(payload) || !isRecord(payload.unit)) {
    return null;
  }

  const unit = payload.unit;
  const parsedUnit: IpaUnitPayload = {
    id: toTrimmedString(unit.id),
    symbol: toTrimmedString(unit.symbol),
    title: toTrimmedString(unit.title),
    shortLabel: toTrimmedString(unit.shortLabel),
    description: toStringArray(unit.description),
    mouthTips: toStringArray(unit.mouthTips),
    exampleWords: toStringArray(unit.exampleWords),
    commonMistakes: toStringArray(unit.commonMistakes),
  };

  if (!parsedUnit.id || !parsedUnit.symbol || !parsedUnit.title || !parsedUnit.shortLabel) {
    return null;
  }

  return {
    unit: parsedUnit,
    language: toLanguage(payload.language),
  };
};

const parseVocabularyPayload = (payload: unknown): VocabularyLearningPayload | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const parsedPayload: VocabularyLearningPayload = {
    word: toTrimmedString(payload.word),
    phonetic: toTrimmedString(payload.phonetic) || undefined,
    meanings: toStringArray(payload.meanings),
    examples: toStringArray(payload.examples),
    language: toLanguage(payload.language),
  };

  return parsedPayload.word ? parsedPayload : null;
};

const parseSpeakingReplyPayload = (payload: unknown): SpeakingReplyPayload | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const parsedPayload: SpeakingReplyPayload = {
    scenarioTitle: toTrimmedString(payload.scenarioTitle),
    scenarioDescription: toTrimmedString(payload.scenarioDescription) || undefined,
    targetPhrases: toStringArray(payload.targetPhrases),
    transcriptSegments: toStringArray(payload.transcriptSegments),
    language: toLanguage(payload.language),
  };

  return parsedPayload.scenarioTitle && parsedPayload.transcriptSegments.length > 0
    ? parsedPayload
    : null;
};

const parseSpeakingAnalysisPayload = (payload: unknown): SpeakingAnalysisPayload | null => {
  const basePayload = parseSpeakingReplyPayload(payload);

  if (!basePayload || !isRecord(payload)) {
    return null;
  }

  return {
    ...basePayload,
    reflectionNotes: toTrimmedString(payload.reflectionNotes) || undefined,
    selectedPhrases: toStringArray(payload.selectedPhrases),
  };
};

const buildIpaPrompt = ({
  unit,
  language,
}: {
  unit: IpaUnitPayload;
  language: AppLanguage;
}): string =>
  `
You are a pronunciation coach for a mobile English learning app.

Generate a concise pronunciation practice pack for one target sound.

Target sound: ${unit.symbol}
Sound title: ${unit.title}
Anchor word: ${unit.shortLabel}
Description: ${unit.description.join(' ')}
Mouth tips: ${unit.mouthTips.join(' ')}
Example words: ${unit.exampleWords.join(', ')}
Common mistakes: ${unit.commonMistakes.join(' ')}

Rules:
- Return strict JSON only
- Keep every field concise and mobile-friendly
- Focus on pronunciation and listening discrimination
- Use practical, common vocabulary that helps Vietnamese learners
- Write the response in
  ${language === 'vi' ? 'Vietnamese' : 'English'}
- focusWords must contain 5 to 6 useful practice words
- contrastPairs must contain 3 to 4 short contrasts,
  each as "wordA / wordB"
- shadowingSentence must be one short natural sentence
  that is good for repetition
- listeningCue should tell the learner what to notice while listening
`.trim();

const buildVocabularyPrompt = ({
  word,
  phonetic,
  meanings,
  examples,
  language,
}: VocabularyLearningPayload): string =>
  `
You are a vocabulary coach for a mobile English learning app.

Create one compact learning pack for this word.

Word: ${word}
Phonetic: ${phonetic ?? 'unknown'}
Meanings: ${meanings.join(' | ') || 'unknown'}
Examples: ${examples.join(' | ') || 'none'}

Rules:
- Return strict JSON only
- Write the response in
  ${language === 'vi' ? 'Vietnamese' : 'English'}
- summaryMeaning must explain the word simply for a learner
- memoryTip must be short and memorable
- practiceSentence must be one natural sentence using the target word
- usageTip must warn about one common misuse or nuance
- quickCheckQuestion and quickCheckAnswer must form one tiny recall exercise
`.trim();

const buildSpeakingReplyPrompt = ({
  scenarioTitle,
  scenarioDescription,
  targetPhrases,
  transcriptSegments,
  language,
}: SpeakingReplyPayload): string =>
  `
You are an AI speaking partner in an English learning app.

Scenario: ${scenarioTitle}
Scenario description: ${scenarioDescription ?? 'n/a'}
Target phrases: ${targetPhrases.join(', ') || 'n/a'}
User transcript so far: ${transcriptSegments.join(' | ')}

Rules:
- Return strict JSON only
- Write the response in ${language === 'vi' ? 'Vietnamese' : 'English'}
- reply must be a short, natural tutor-style response
  that keeps the conversation going
- followUpQuestion must invite the learner to continue speaking
- encouragement must be short and positive
- keyPhrase must be one useful phrase the learner can reuse next
`.trim();

const buildSpeakingAnalysisPrompt = ({
  scenarioTitle,
  transcriptSegments,
  selectedPhrases,
  reflectionNotes,
  language,
}: SpeakingAnalysisPayload): string =>
  `
You are an English speaking coach in a mobile learning app.

Analyze this speaking session.

Scenario: ${scenarioTitle}
Transcript: ${transcriptSegments.join(' | ')}
Target phrases selected by learner:
${selectedPhrases.join(', ') || 'none'}
Reflection notes: ${reflectionNotes ?? 'none'}

Rules:
- Return strict JSON only
- Write the response in
  ${language === 'vi' ? 'Vietnamese' : 'English'}
- Scores must be integers from 0 to 100
- Keep strengths and improvements concise
- corrections should focus on the most useful 2 to 5 fixes
- reviewPhrases should contain short phrases worth reviewing later
`.trim();

const runTask = async (task: AiTaskName, payload: unknown): Promise<unknown> => {
  switch (task) {
    case 'ipa.coach': {
      const parsedPayload = parseIpaPayload(payload);

      if (!parsedPayload) {
        throw new Error('Invalid IPA payload.');
      }

      const response = await generateStructuredJson<Partial<IpaAiPracticePack>>({
        prompt: buildIpaPrompt(parsedPayload),
        responseShape: IPA_RESPONSE_SHAPE,
        temperature: 0.4,
      });
      return sanitizeIpaResponse(response);
    }
    case 'vocabulary.learn': {
      const parsedPayload = parseVocabularyPayload(payload);

      if (!parsedPayload) {
        throw new Error('Invalid vocabulary payload.');
      }

      const response = await generateStructuredJson<Partial<VocabularyAiLearningPack>>({
        prompt: buildVocabularyPrompt(parsedPayload),
        responseShape: VOCABULARY_RESPONSE_SHAPE,
        temperature: 0.4,
      });
      return sanitizeVocabularyResponse(response);
    }
    case 'speaking.reply': {
      const parsedPayload = parseSpeakingReplyPayload(payload);

      if (!parsedPayload) {
        throw new Error('Invalid speaking reply payload.');
      }

      const response = await generateStructuredJson<Partial<SpeakingAiReply>>({
        prompt: buildSpeakingReplyPrompt(parsedPayload),
        responseShape: SPEAKING_REPLY_RESPONSE_SHAPE,
        temperature: 0.7,
      });
      return sanitizeSpeakingReply(response);
    }
    case 'speaking.analyze': {
      const parsedPayload = parseSpeakingAnalysisPayload(payload);

      if (!parsedPayload) {
        throw new Error('Invalid speaking analysis payload.');
      }

      const response = await generateStructuredJson<Partial<SpeakingSessionAnalysis>>({
        prompt: buildSpeakingAnalysisPrompt(parsedPayload),
        responseShape: SPEAKING_ANALYSIS_RESPONSE_SHAPE,
        temperature: 0.3,
      });
      return sanitizeSpeakingAnalysis(response);
    }
  }
};

export const runAiTask = onRequest(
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

    const task = toTrimmedString(request.body?.task) as AiTaskName;
    const validTasks: AiTaskName[] = [
      'ipa.coach',
      'vocabulary.learn',
      'speaking.reply',
      'speaking.analyze',
    ];

    if (!validTasks.includes(task)) {
      response.status(400).json({ error: 'Unsupported AI task.' });
      return;
    }

    try {
      const result = await runTask(task, request.body?.payload);
      response.status(200).json(result);
    } catch (error) {
      logger.error('AI task execution failed', { task, error });
      response.status(500).json({ error: 'AI task execution failed.' });
    }
  },
);
