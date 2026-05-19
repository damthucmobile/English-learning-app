import type { MediaSubtitle } from '../types';

export const resolveCurrentSubtitle = (
  subtitles: MediaSubtitle[],
  elapsedMs: number,
): MediaSubtitle | null => {
  if (!subtitles.length) {
    return null;
  }

  const activeSubtitle = subtitles.find(
    subtitle => elapsedMs >= subtitle.startMs && elapsedMs < subtitle.endMs,
  );

  if (activeSubtitle) {
    return activeSubtitle;
  }

  const nextSubtitle = subtitles.find(subtitle => elapsedMs < subtitle.startMs);

  return nextSubtitle ?? subtitles[subtitles.length - 1] ?? null;
};

export const clampPlaybackPosition = (durationMs: number, nextElapsedMs: number): number => {
  if (durationMs <= 0) {
    return 0;
  }

  if (nextElapsedMs <= 0) {
    return 0;
  }

  return Math.min(nextElapsedMs, durationMs);
};
