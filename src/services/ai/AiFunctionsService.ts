import axios from 'axios';
import { APP_CONFIG } from '@constants/config';
import { Logger } from '@utils/logger';

interface GenerateStructuredJsonOptions {
  prompt: string;
  responseShape: string;
  temperature?: number;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const extractJsonPayload = (text: string): string => {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);

  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const objectMatch = text.match(/\{[\s\S]*\}/);

  if (objectMatch?.[0]) {
    return objectMatch[0];
  }

  throw new Error('AI response did not contain a JSON object.');
};

class AiFunctionsService {
  private readonly baseUrl = APP_CONFIG.FIREBASE_FUNCTIONS_BASE_URL.replace(/\/$/, '');
  private readonly geminiApiKey = APP_CONFIG.GEMINI_API_KEY.trim();

  async generateStructuredJson<TResponse>({
    prompt,
    responseShape,
    temperature = 0.2,
  }: GenerateStructuredJsonOptions): Promise<TResponse> {
    if (!this.geminiApiKey) {
      throw new Error('GEMINI_API_KEY is not configured in the mobile env.');
    }

    try {
      const response = await axios.post<GeminiGenerateResponse>(
        `${GEMINI_API_URL}?key=${this.geminiApiKey}`,
        {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${prompt}\n\nReturn JSON only. Response shape:\n` + responseShape,
                },
              ],
            },
          ],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json',
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 45_000,
        },
      );

      const text = response.data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw new Error('Gemini response did not contain text output.');
      }

      return JSON.parse(extractJsonPayload(text)) as TResponse;
    } catch (error) {
      Logger.error('Direct Gemini request failed', error, 'AiFunctionsService');
      throw error;
    }
  }

  async postJson<TResponse>(path: string, payload: unknown): Promise<TResponse> {
    try {
      const response = await axios.post<TResponse>(`${this.baseUrl}/${path}`, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 45_000,
      });

      return response.data;
    } catch (error) {
      Logger.error(`AI function request failed for ${path}`, error, 'AiFunctionsService');
      throw error;
    }
  }
}

export const aiFunctionsService = new AiFunctionsService();
