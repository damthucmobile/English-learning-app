import SoundPlayer from 'react-native-sound-player';
import { Logger } from '@utils/logger';

class SubtitleMediaPlaybackService {
  async play(mediaUri?: string): Promise<boolean> {
    if (!mediaUri) {
      return false;
    }

    try {
      SoundPlayer.playUrl(mediaUri);
      return true;
    } catch (error) {
      Logger.warn('Subtitle media play failed', error, 'SubtitleMediaPlaybackService');
      return false;
    }
  }

  pause(): void {
    try {
      SoundPlayer.pause();
    } catch {
      // Ignore pause failures when media is not active.
    }
  }

  resume(): void {
    try {
      SoundPlayer.resume();
    } catch {
      // Ignore resume failures when media is not active.
    }
  }

  seek(seconds: number): void {
    try {
      SoundPlayer.seek(seconds);
    } catch {
      // Ignore seek failures when media is not active.
    }
  }

  stop(): void {
    try {
      SoundPlayer.stop();
    } catch {
      // Ignore stop failures when media is not active.
    }
  }

  async getInfo(): Promise<{ currentTime: number; duration: number } | null> {
    try {
      return await SoundPlayer.getInfo();
    } catch (error) {
      Logger.warn('Subtitle media getInfo failed', error, 'SubtitleMediaPlaybackService');
      return null;
    }
  }
}

export const subtitleMediaPlaybackService = new SubtitleMediaPlaybackService();
