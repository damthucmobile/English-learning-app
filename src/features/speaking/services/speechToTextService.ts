import { PermissionsAndroid, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import Voice from '@react-native-voice/voice';
import { Logger } from '@utils/logger';
import type { SpeechToTextErrorCode } from '../types';

interface SpeechToTextHandlers {
  onResults: (transcripts: string[]) => void;
  onPartialResults: (transcripts: string[]) => void;
  onEnd: () => void;
  onError: (code: SpeechToTextErrorCode) => void;
}

const hasVoiceNativeModule = (): boolean => {
  const voiceModule = Voice as unknown as { isNativeModuleAvailable?: boolean };
  return voiceModule.isNativeModuleAvailable !== false;
};

class SpeechToTextService {
  private setHandlers({ onResults, onPartialResults, onEnd, onError }: SpeechToTextHandlers): void {
    Voice.onSpeechResults = event => {
      onResults(event.value ?? []);
    };
    Voice.onSpeechPartialResults = event => {
      onPartialResults(event.value ?? []);
    };
    Voice.onSpeechEnd = onEnd;
    Voice.onSpeechError = () => {
      onError('unknown');
    };
  }

  private async ensureReady(): Promise<SpeechToTextErrorCode | null> {
    if (!hasVoiceNativeModule()) {
      return 'module-unavailable';
    }

    if (Platform.OS === 'ios' && (await DeviceInfo.isEmulator())) {
      return 'emulator-unsupported';
    }

    try {
      const isSpeechAvailable = await Voice.isAvailable();

      if (!isSpeechAvailable) {
        return 'recognition-unavailable';
      }

      if (Platform.OS === 'android') {
        const services = await Voice.getSpeechRecognitionServices();

        if (!Array.isArray(services) || services.length === 0) {
          return 'service-unavailable';
        }

        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          return 'permission-denied';
        }
      }

      return null;
    } catch (error) {
      Logger.warn('SpeechToText availability check failed', error, 'SpeechToTextService');
      return 'unknown';
    }
  }

  async startListening(
    locale: string,
    handlers: SpeechToTextHandlers,
  ): Promise<SpeechToTextErrorCode | null> {
    const readinessError = await this.ensureReady();

    if (readinessError) {
      return readinessError;
    }

    this.setHandlers(handlers);

    try {
      await Voice.destroy().catch(() => undefined);
      await Voice.start(locale);
      return null;
    } catch (error) {
      Logger.warn('SpeechToText start failed', error, 'SpeechToTextService');
      return 'unknown';
    }
  }

  async stopListening(): Promise<void> {
    await Voice.stop().catch(() => undefined);
  }

  async cleanup(): Promise<void> {
    await Voice.destroy().catch(() => undefined);
    Voice.removeAllListeners();
  }
}

export const speechToTextService = new SpeechToTextService();
