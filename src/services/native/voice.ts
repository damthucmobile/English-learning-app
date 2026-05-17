import { NativeEventEmitter, NativeModules, Platform, type NativeModule } from 'react-native';

type VoiceCallback = (error: string | false) => void;

type SpeechStartEvent = {
  error?: boolean;
};

type SpeechEndEvent = {
  error?: boolean;
};

type SpeechResultsEvent = {
  value?: string[];
};

type SpeechErrorEvent = {
  error?: {
    code?: string;
    message?: string;
  };
};

type VoiceModule = {
  onSpeechStart?: ((event: SpeechStartEvent) => void) | undefined;
  onSpeechRecognized?: ((event: { isFinal?: boolean }) => void) | undefined;
  onSpeechEnd?: ((event: SpeechEndEvent) => void) | undefined;
  onSpeechError?: ((event: SpeechErrorEvent) => void) | undefined;
  onSpeechResults?: ((event: SpeechResultsEvent) => void) | undefined;
  onSpeechPartialResults?: ((event: SpeechResultsEvent) => void) | undefined;
  onSpeechVolumeChanged?: ((event: { value?: number }) => void) | undefined;
  destroySpeech: (callback: VoiceCallback) => void;
  startSpeech: (locale: string, options: Record<string, unknown>, callback: VoiceCallback) => void;
  stopSpeech: (callback: VoiceCallback) => void;
  cancelSpeech: (callback: VoiceCallback) => void;
  isRecognizing: (callback: (isRecognizing: 0 | 1) => void) => void;
  isSpeechAvailable: (
    callback: (isAvailable: 0 | 1 | boolean, error: string | false) => void,
  ) => void;
  getSpeechRecognitionServices: () => Promise<string[]> | string[] | void;
};

const nativeVoiceModule =
  ((NativeModules as { Voice?: VoiceModule; RCTVoice?: VoiceModule }).Voice ??
    (NativeModules as { Voice?: VoiceModule; RCTVoice?: VoiceModule }).RCTVoice) ||
  null;

const voiceEmitter =
  Platform.OS !== 'web' && nativeVoiceModule
    ? new NativeEventEmitter(nativeVoiceModule as unknown as NativeModule)
    : null;

type SpeechEventName =
  | 'onSpeechStart'
  | 'onSpeechRecognized'
  | 'onSpeechEnd'
  | 'onSpeechError'
  | 'onSpeechResults'
  | 'onSpeechPartialResults'
  | 'onSpeechVolumeChanged';

class VoiceAdapter {
  private loaded = false;

  private listeners: Array<{ remove: () => void }> | null = null;

  private events: Record<SpeechEventName, (event: any) => void> = {
    onSpeechStart: () => undefined,
    onSpeechRecognized: () => undefined,
    onSpeechEnd: () => undefined,
    onSpeechError: () => undefined,
    onSpeechResults: () => undefined,
    onSpeechPartialResults: () => undefined,
    onSpeechVolumeChanged: () => undefined,
  };

  get isNativeModuleAvailable(): boolean {
    return Boolean(nativeVoiceModule);
  }

  private ensureListeners() {
    if (this.loaded || this.listeners || !voiceEmitter) {
      return;
    }

    this.listeners = (Object.keys(this.events) as SpeechEventName[]).map(eventName =>
      voiceEmitter.addListener(eventName, this.events[eventName]),
    );
    this.loaded = true;
  }

  removeAllListeners() {
    if (!nativeVoiceModule) {
      return;
    }

    nativeVoiceModule.onSpeechStart = undefined;
    nativeVoiceModule.onSpeechRecognized = undefined;
    nativeVoiceModule.onSpeechEnd = undefined;
    nativeVoiceModule.onSpeechError = undefined;
    nativeVoiceModule.onSpeechResults = undefined;
    nativeVoiceModule.onSpeechPartialResults = undefined;
    nativeVoiceModule.onSpeechVolumeChanged = undefined;

    this.listeners?.forEach(listener => listener.remove());
    this.listeners = null;
    this.loaded = false;
  }

  destroy() {
    if (!nativeVoiceModule) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      nativeVoiceModule.destroySpeech(error => {
        if (error) {
          reject(new Error(String(error)));
          return;
        }

        this.removeAllListeners();
        resolve();
      });
    });
  }

  start(locale: string, options: Record<string, unknown> = {}) {
    if (!nativeVoiceModule) {
      return Promise.reject(new Error('Voice native module is unavailable.'));
    }

    this.ensureListeners();

    return new Promise<void>((resolve, reject) => {
      nativeVoiceModule.startSpeech(
        locale,
        {
          EXTRA_LANGUAGE_MODEL: 'LANGUAGE_MODEL_FREE_FORM',
          EXTRA_MAX_RESULTS: 5,
          EXTRA_PARTIAL_RESULTS: true,
          REQUEST_PERMISSIONS_AUTO: false,
          ...options,
        },
        error => {
          if (error) {
            reject(new Error(String(error)));
            return;
          }

          resolve();
        },
      );
    });
  }

  stop() {
    if (!nativeVoiceModule) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      nativeVoiceModule.stopSpeech(error => {
        if (error) {
          reject(new Error(String(error)));
          return;
        }

        resolve();
      });
    });
  }

  isAvailable(): Promise<boolean> {
    if (!nativeVoiceModule) {
      return Promise.resolve(false);
    }

    return new Promise((resolve, reject) => {
      nativeVoiceModule.isSpeechAvailable((isAvailable, error) => {
        if (error) {
          reject(new Error(String(error)));
          return;
        }

        resolve(Boolean(isAvailable));
      });
    });
  }

  async getSpeechRecognitionServices(): Promise<string[]> {
    if (!nativeVoiceModule) {
      return [];
    }

    const services = await nativeVoiceModule.getSpeechRecognitionServices();
    return Array.isArray(services) ? services : [];
  }

  set onSpeechStart(listener: (event: SpeechStartEvent) => void) {
    this.events.onSpeechStart = listener;
  }

  set onSpeechEnd(listener: (event: SpeechEndEvent) => void) {
    this.events.onSpeechEnd = listener;
  }

  set onSpeechError(listener: (event: SpeechErrorEvent) => void) {
    this.events.onSpeechError = listener;
  }

  set onSpeechResults(listener: (event: SpeechResultsEvent) => void) {
    this.events.onSpeechResults = listener;
  }
}

const Voice = new VoiceAdapter();

export default Voice;
