const normalizeSegment = (segment: string): string => segment.trim().replace(/\s+/g, ' ');

export const appendTranscriptSegments = (
  currentSegments: string[],
  incomingTranscripts: string[],
): string[] => {
  const nextSegments = [...currentSegments];

  incomingTranscripts
    .map(normalizeSegment)
    .filter(Boolean)
    .forEach(segment => {
      const lastSegment = nextSegments[nextSegments.length - 1];

      if (!lastSegment) {
        nextSegments.push(segment);
        return;
      }

      if (segment === lastSegment || segment.startsWith(lastSegment)) {
        nextSegments[nextSegments.length - 1] = segment;
        return;
      }

      if (!nextSegments.includes(segment)) {
        nextSegments.push(segment);
      }
    });

  return nextSegments;
};
