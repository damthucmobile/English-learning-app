import { MEDIA_SUBTITLES } from '../src/features/subtitle/data';
import {
  clampPlaybackPosition,
  resolveCurrentSubtitle,
} from '../src/features/subtitle/services/subtitlePlaybackService';

describe('subtitlePlaybackService', () => {
  const citySubtitles = MEDIA_SUBTITLES.filter(item => item.mediaId === 'media-city-routine');

  it('returns the active subtitle for the current elapsed position', () => {
    expect(resolveCurrentSubtitle(citySubtitles, 1500)?.id).toBe('subtitle-1');
    expect(resolveCurrentSubtitle(citySubtitles, 5000)?.id).toBe('subtitle-2');
  });

  it('falls forward to the next subtitle when playback is between subtitle ranges', () => {
    expect(resolveCurrentSubtitle(citySubtitles, 3850)?.id).toBe('subtitle-2');
  });

  it('clamps playback position inside the media duration', () => {
    expect(clampPlaybackPosition(7200, -300)).toBe(0);
    expect(clampPlaybackPosition(7200, 2800)).toBe(2800);
    expect(clampPlaybackPosition(7200, 7600)).toBe(7200);
  });
});
