import { appendTranscriptSegments } from '../src/features/speaking/services/transcriptSegmentationService';

describe('transcriptSegmentationService', () => {
  it('updates the current segment when partial results extend the same phrase', () => {
    const initialSegments = appendTranscriptSegments([], ['Could I']);
    const nextSegments = appendTranscriptSegments(initialSegments, ['Could I get']);

    expect(nextSegments).toEqual(['Could I get']);
  });

  it('appends new segments when speech moves to a different phrase', () => {
    const initialSegments = appendTranscriptSegments([], ['Could I get']);
    const nextSegments = appendTranscriptSegments(initialSegments, ['for here']);

    expect(nextSegments).toEqual(['Could I get', 'for here']);
  });
});
