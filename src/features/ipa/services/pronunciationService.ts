import SoundPlayer from 'react-native-sound-player';
import { Logger } from '@utils/logger';

class PronunciationService {
  async play(audioUri?: string): Promise<boolean> {
    if (!audioUri) {
      return false;
    }

    try {
      SoundPlayer.stop();
    } catch {
      // No active sound to stop.
    }

    try {
      SoundPlayer.playUrl(audioUri);
      return true;
    } catch (error) {
      Logger.error('Failed to play IPA audio preview', error, 'PronunciationService');
      return false;
    }
  }

  stop(): void {
    try {
      SoundPlayer.stop();
    } catch {
      // No active sound to stop.
    }
  }
}

export const pronunciationService = new PronunciationService();
