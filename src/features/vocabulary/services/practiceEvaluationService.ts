import type {
  LocalizedFeedbackMessage,
  PronunciationAssessment,
  SentenceAssessment,
} from '../types';

const normalizeText = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const levenshteinDistance = (left: string, right: string): number => {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

  for (let row = 0; row < rows; row += 1) {
    matrix[row][0] = row;
  }

  for (let col = 0; col < cols; col += 1) {
    matrix[0][col] = col;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      matrix[row][col] = Math.min(
        matrix[row - 1][col] + 1,
        matrix[row][col - 1] + 1,
        matrix[row - 1][col - 1] + cost,
      );
    }
  }

  return matrix[rows - 1][cols - 1];
};

const similarityScore = (left: string, right: string): number => {
  if (!left && !right) {
    return 100;
  }

  if (!left || !right) {
    return 0;
  }

  const distance = levenshteinDistance(left, right);
  const maxLength = Math.max(left.length, right.length);
  return Math.max(0, Math.round((1 - distance / maxLength) * 100));
};

class PracticeEvaluationService {
  evaluatePronunciation(word: string, transcripts: string[]): PronunciationAssessment {
    const target = normalizeText(word);
    const candidates = transcripts.flatMap(transcript => {
      const normalizedTranscript = normalizeText(transcript);
      if (!normalizedTranscript) {
        return [];
      }

      return [normalizedTranscript, ...normalizedTranscript.split(' ')];
    });

    const uniqueCandidates = Array.from(new Set(candidates));
    const bestMatch = uniqueCandidates.reduce(
      (best, candidate) => {
        const score = similarityScore(target, candidate);
        return score > best.score ? { candidate, score } : best;
      },
      { candidate: '', score: 0 },
    );

    const feedback: LocalizedFeedbackMessage =
      bestMatch.score >= 90
        ? { key: 'vocabulary_detail_pronunciationFeedbackExcellent' }
        : bestMatch.score >= 70
          ? { key: 'vocabulary_detail_pronunciationFeedbackGood' }
          : { key: 'vocabulary_detail_pronunciationFeedbackRetry' };

    return {
      score: bestMatch.score,
      transcript: bestMatch.candidate,
      feedback,
    };
  }

  evaluateSentence(word: string, sentence: string): SentenceAssessment {
    const normalizedWord = normalizeText(word);
    const normalizedSentence = normalizeText(sentence);
    const tokens = normalizedSentence.split(' ').filter(Boolean);
    const usesTargetWord = tokens.includes(normalizedWord);
    const hasReasonableLength = tokens.length >= 5 && tokens.length <= 24;
    const hasPunctuation = /[.!?]$/.test(sentence.trim());
    const uniqueTokenRatio = tokens.length === 0 ? 0 : new Set(tokens).size / tokens.length;

    let score = 0;
    if (usesTargetWord) score += 45;
    if (hasReasonableLength) score += 25;
    else if (tokens.length >= 3) score += 12;
    if (hasPunctuation) score += 10;
    score += Math.round(Math.min(uniqueTokenRatio, 1) * 20);
    score = Math.min(score, 100);

    const feedback: LocalizedFeedbackMessage[] = [];
    if (!usesTargetWord) {
      feedback.push({ key: 'vocabulary_detail_sentenceFeedbackTargetWord' });
    }
    if (!hasReasonableLength) {
      feedback.push({ key: 'vocabulary_detail_sentenceFeedbackLength' });
    }
    if (!hasPunctuation) {
      feedback.push({ key: 'vocabulary_detail_sentenceFeedbackPunctuation' });
    }
    if (uniqueTokenRatio < 0.6) {
      feedback.push({ key: 'vocabulary_detail_sentenceFeedbackContext' });
    }
    if (feedback.length === 0) {
      feedback.push({ key: 'vocabulary_detail_sentenceFeedbackStrong' });
    }

    return {
      score,
      feedback,
      normalizedSentence,
      usesTargetWord,
    };
  }
}

export const practiceEvaluationService = new PracticeEvaluationService();
