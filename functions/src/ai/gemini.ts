import * as logger from 'firebase-functions/logger';

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const extractJsonPayload = (text: string): string => {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);

  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const objectMatch = text.match(/\{[\s\S]*\}/);

  if (objectMatch?.[0]) {
    return objectMatch[0];
  }

  throw new Error('Gemini response did not contain a JSON object.');
};

interface GenerateStructuredJsonOptions {
  prompt: string;
  responseShape: string;
  temperature?: number;
}

export const generateStructuredJson = async <T>({
  prompt,
  responseShape,
  temperature = 0.2,
}: GenerateStructuredJsonOptions): Promise<T> => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY env var is not configured for functions.');
  }

  const response = await fetch(`${GEMINI_API_BASE_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: [prompt, '', 'Return JSON only. Response shape:', responseShape].join('\n'),
            },
          ],
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    logger.error('Gemini API request failed', {
      status: response.status,
      body: errorBody,
    });
    throw new Error(`Gemini request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('Gemini response did not contain text output.');
  }

  return JSON.parse(extractJsonPayload(text)) as T;
};
