import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PermissionsAndroid,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextInput,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import Ionicons from 'react-native-vector-icons/Ionicons';
import SoundPlayer from 'react-native-sound-player';
import { Button } from '@components/Button';
import { AppInput } from '@components/Input';
import { AppText } from '@components/Text';
import { AppHeader, Screen } from '@src/components';
import type { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackScreenProps } from '@src/navigation/types';
import Voice from '@src/services/native/voice';
import { Logger } from '@utils/logger';
import { scale, verticalScale } from '@utils/scale';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import type { PronunciationAssessment, SentenceAssessment, VocabularyDetailData } from '../types';

type Props = AppStackScreenProps<typeof APP_ROUTES.VOCABULARY_DETAIL>;

const VocabularyDetailScreen = ({ navigation, route }: Props) => {
  const { colors, borderRadius, spacing } = useTheme();
  const { t, language, locale } = useI18n();
  const { vocabularyId } = route.params;
  const hasVoiceNativeModule = useMemo(() => Voice.isNativeModuleAvailable, []);
  const sentenceInputRef = useRef<TextInput>(null);
  const [detail, setDetail] = useState<VocabularyDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pronunciationError, setPronunciationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [pronunciationResult, setPronunciationResult] = useState<PronunciationAssessment | null>(
    null,
  );
  const [sentenceInput, setSentenceInput] = useState('');
  const [sentenceResult, setSentenceResult] = useState<SentenceAssessment | null>(null);

  const resolveVoiceErrorMessage = useCallback(
    (voiceError: unknown): string => {
      const rawMessage =
        voiceError instanceof Error
          ? voiceError.message
          : typeof voiceError === 'string'
            ? voiceError
            : null;

      if (!rawMessage) {
        return t('vocabulary_detail_errorVoice');
      }

      if (rawMessage.includes('IsFormatSampleRateAndChannelCountValid')) {
        return t('vocabulary_detail_errorVoiceAudioInputUnavailable');
      }

      if (
        rawMessage.includes('startSpeech') ||
        rawMessage.includes('destroySpeech') ||
        rawMessage.includes('isSpeechAvailable') ||
        rawMessage.includes('Voice native module is unavailable')
      ) {
        return t('vocabulary_detail_errorVoiceModuleUnavailable');
      }

      if (rawMessage.includes('User denied access to speech recognition')) {
        return t('vocabulary_detail_errorVoicePermission');
      }

      if (rawMessage.includes('Speech recognition restricted on this device')) {
        return t('vocabulary_detail_errorVoiceRestricted');
      }

      return rawMessage;
    },
    [t],
  );

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await vocabularyRepository.getVocabularyDetail(vocabularyId, language);
      setDetail(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('vocabulary_detail_errorLoad'));
    } finally {
      setIsLoading(false);
    }
  }, [language, t, vocabularyId]);

  useEffect(() => {
    loadDetail().catch(loadError => {
      setError(loadError instanceof Error ? loadError.message : t('vocabulary_detail_errorLoad'));
      setIsLoading(false);
    });
  }, [loadDetail, t]);

  useEffect(() => {
    const onResults = (event: { value?: string[] }) => {
      if (!detail) {
        return;
      }

      setPronunciationError(null);
      setPronunciationResult(
        vocabularyRepository.evaluatePronunciation(detail.vocabulary.word, event.value ?? []),
      );
    };

    const onError = (event: { error?: { message?: string } }) => {
      setIsListening(false);
      setPronunciationError(resolveVoiceErrorMessage(event.error?.message));
    };

    Voice.onSpeechResults = onResults;
    Voice.onSpeechError = onError;
    Voice.onSpeechEnd = () => {
      setIsListening(false);
    };

    return () => {
      Voice.destroy()
        .then(() => Voice.removeAllListeners())
        .catch(cleanupError => {
          Logger.warn('Voice cleanup failed', cleanupError, 'VocabularyDetail');
        });
    };
  }, [detail, resolveVoiceErrorMessage]);

  useEffect(() => {
    const finishedSubscription = SoundPlayer.addEventListener('FinishedPlaying', () => {
      setIsAudioPlaying(false);
    });
    const setupErrorSubscription = SoundPlayer.addEventListener('OnSetupError', () => {
      setIsAudioPlaying(false);
      setError(t('vocabulary_errorAudio'));
    });

    return () => {
      finishedSubscription.remove();
      setupErrorSubscription.remove();

      try {
        SoundPlayer.stop();
      } catch {
        // Ignore stop errors when nothing is playing.
      }
    };
  }, [t]);

  const reviewDate = useMemo(() => {
    if (!detail?.review?.nextReviewAt) {
      return null;
    }

    return new Date(detail.review.nextReviewAt).toLocaleDateString(locale);
  }, [detail?.review?.nextReviewAt, locale]);

  const ensureVoiceReady = useCallback(async (): Promise<boolean> => {
    if (!hasVoiceNativeModule) {
      setPronunciationError(t('vocabulary_detail_errorVoiceModuleUnavailable'));
      return false;
    }

    try {
      const isSpeechAvailable = await Voice.isAvailable();
      if (!isSpeechAvailable) {
        setPronunciationError(t('vocabulary_detail_errorVoiceRestricted'));
        return false;
      }

      if (Platform.OS === 'android') {
        const services = await Voice.getSpeechRecognitionServices();
        if (!Array.isArray(services) || services.length === 0) {
          setPronunciationError(t('vocabulary_detail_errorVoiceServiceUnavailable'));
          return false;
        }
      }

      return true;
    } catch (voiceAvailabilityError) {
      setPronunciationError(resolveVoiceErrorMessage(voiceAvailabilityError));
      return false;
    }
  }, [hasVoiceNativeModule, resolveVoiceErrorMessage, t]);

  const requestMicrophonePermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
      title: t('vocabulary_detail_micPermissionTitle'),
      message: t('vocabulary_detail_micPermissionMessage'),
      buttonPositive: t('vocabulary_detail_micPermissionAllow'),
      buttonNegative: t('vocabulary_detail_micPermissionDeny'),
    });

    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }, [t]);

  const toggleAudio = useCallback(async () => {
    if (!detail?.vocabulary.audio) {
      return;
    }

    try {
      if (isAudioPlaying) {
        SoundPlayer.stop();
        setIsAudioPlaying(false);
        return;
      }

      SoundPlayer.playUrl(detail.vocabulary.audio);
      setIsAudioPlaying(true);
    } catch (audioError) {
      setError(audioError instanceof Error ? audioError.message : t('vocabulary_errorAudio'));
      setIsAudioPlaying(false);
    }
  }, [detail?.vocabulary.audio, isAudioPlaying, t]);

  const toggleListening = useCallback(async () => {
    if (!detail) {
      return;
    }

    if (isListening) {
      if (!hasVoiceNativeModule) {
        setIsListening(false);
        return;
      }

      await Voice.stop();
      setIsListening(false);
      return;
    }

    const isVoiceReady = await ensureVoiceReady();
    if (!isVoiceReady) {
      return;
    }

    const hasPermission = await requestMicrophonePermission();
    if (!hasPermission) {
      setPronunciationError(t('vocabulary_detail_micPermissionDenied'));
      return;
    }

    if (Platform.OS === 'ios' && (await DeviceInfo.isEmulator())) {
      setPronunciationError(t('vocabulary_detail_errorVoiceSimulator'));
      return;
    }

    setError(null);
    setPronunciationError(null);
    setPronunciationResult(null);

    try {
      try {
        SoundPlayer.stop();
        setIsAudioPlaying(false);
      } catch {
        // Ignore stop errors when nothing is playing.
      }

      await Voice.destroy().catch(() => undefined);
      await Voice.start('en-US');
      setIsListening(true);
    } catch (voiceError) {
      setPronunciationError(resolveVoiceErrorMessage(voiceError));
      setIsListening(false);
    }
  }, [
    detail,
    ensureVoiceReady,
    hasVoiceNativeModule,
    isListening,
    requestMicrophonePermission,
    resolveVoiceErrorMessage,
    t,
  ]);

  const evaluateSentence = useCallback(() => {
    if (!detail) {
      return;
    }

    setSentenceResult(vocabularyRepository.evaluateSentence(detail.vocabulary.word, sentenceInput));
  }, [detail, sentenceInput]);

  const scoreTone = (score: number): string => {
    if (score >= 85) {
      return colors.success;
    }
    if (score >= 60) {
      return colors.warning;
    }
    return colors.error;
  };

  const sectionCardStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[5],
    marginTop: spacing[4],
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText variant="body">{t('common_loading')}</AppText>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, padding: spacing[5] }]}>
        <AppText variant="body" align="center">
          {error ?? t('vocabulary_detail_errorLoad')}
        </AppText>
        <Button
          label={t('vocabulary_refresh')}
          onPress={() => loadDetail()}
          style={{ marginTop: spacing[4] }}
        />
      </View>
    );
  }

  return (
    <Screen
      scrollable
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader
          title={detail.vocabulary.word}
          subtitle={detail.vocabulary.phonetic || t('vocabulary_detail_screenTitle')}
          showBackButton
          onBackPress={() => navigation.goBack()}
        />
      }
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        bottom: { mode: 'safe', min: verticalScale(24), padding: verticalScale(12) },
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[sectionCardStyle, { marginTop: 0 }]}>
        <View style={styles.wordRow}>
          <View style={styles.wordContent}>
            <AppText variant="h3">{detail.vocabulary.word}</AppText>
            {detail.vocabulary.phonetic ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                {detail.vocabulary.phonetic}
              </AppText>
            ) : null}
            {detail.review ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                {t('vocabulary_detail_reviewMeta', {
                  stage: t(`vocabulary_stage_${detail.review.stage}`),
                  date: reviewDate ?? t('vocabulary_detail_reviewNow'),
                })}
              </AppText>
            ) : null}
          </View>

          {detail.vocabulary.audio ? (
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={
                isAudioPlaying
                  ? t('vocabulary_stopPronunciationAccessibility')
                  : t('vocabulary_playPronunciationAccessibility')
              }
              onPress={() => {
                toggleAudio().catch(audioError => {
                  setError(
                    audioError instanceof Error ? audioError.message : t('vocabulary_errorAudio'),
                  );
                });
              }}
              style={[
                styles.iconButton,
                {
                  backgroundColor: isAudioPlaying ? colors.primary : colors.surfaceSecondary,
                  borderColor: isAudioPlaying ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons
                name={isAudioPlaying ? 'volume-high' : 'volume-medium-outline'}
                size={22}
                color={isAudioPlaying ? colors.textInverse : colors.primary}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {error ? (
          <View
            style={[
              styles.banner,
              { backgroundColor: colors.errorLight, borderRadius: borderRadius.md },
            ]}
          >
            <AppText variant="bodySm" color={colors.error}>
              {error}
            </AppText>
          </View>
        ) : null}

        <View style={styles.topicWrap}>
          {detail.topics.map(topic => (
            <View
              key={topic.id}
              style={[
                styles.topicPill,
                { backgroundColor: topic.color, borderRadius: borderRadius.full },
              ]}
            >
              <AppText variant="labelSm" color={colors.textInverse}>
                {topic.name}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <View style={sectionCardStyle}>
        <AppText variant="h6">{t('vocabulary_meanings')}</AppText>
        {detail.vocabulary.meanings.map((meaning, index) => (
          <AppText
            key={`${detail.vocabulary.id}-meaning-${index}`}
            variant="body"
            style={styles.listItem}
          >
            {index + 1}. {meaning}
          </AppText>
        ))}

        {detail.vocabulary.examples.length > 0 ? (
          <>
            <AppText variant="label" style={styles.sectionSpacing}>
              {t('vocabulary_examples')}
            </AppText>
            {detail.vocabulary.examples.map((example, index) => (
              <AppText
                key={`${detail.vocabulary.id}-example-${index}`}
                variant="bodySm"
                color={colors.textSecondary}
                style={styles.listItem}
              >
                {index + 1}. {example}
              </AppText>
            ))}
          </>
        ) : null}

        {detail.vocabulary.synonyms.length > 0 ? (
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSpacing}>
            {t('vocabulary_synonyms', { items: detail.vocabulary.synonyms.join(', ') })}
          </AppText>
        ) : null}

        {detail.vocabulary.antonyms.length > 0 ? (
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
            {t('vocabulary_antonyms', { items: detail.vocabulary.antonyms.join(', ') })}
          </AppText>
        ) : null}
      </View>

      <View style={sectionCardStyle}>
        <AppText variant="h6">{t('vocabulary_detail_pronunciationTitle')}</AppText>
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
          {t('vocabulary_detail_pronunciationHint')}
        </AppText>
        <Button
          label={
            isListening
              ? t('vocabulary_detail_stopListening')
              : t('vocabulary_detail_startListening')
          }
          onPress={() => {
            toggleListening().catch(toggleError => {
              setPronunciationError(resolveVoiceErrorMessage(toggleError));
            });
          }}
          variant={isListening ? 'danger' : 'primary'}
          style={styles.sectionSpacingBlock}
        />

        {pronunciationError ? (
          <View
            style={[
              styles.banner,
              styles.sectionSpacingBlock,
              { backgroundColor: colors.errorLight, borderRadius: borderRadius.md },
            ]}
          >
            <AppText variant="bodySm" color={colors.error}>
              {pronunciationError}
            </AppText>
          </View>
        ) : null}

        {pronunciationResult ? (
          <View
            style={[
              styles.resultCard,
              { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.lg },
            ]}
          >
            <AppText variant="label">{t('vocabulary_detail_accuracyLabel')}</AppText>
            <AppText
              variant="h3"
              color={scoreTone(pronunciationResult.score)}
              style={styles.metaSpacing}
            >
              {`${pronunciationResult.score}%`}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {t('vocabulary_detail_heardLabel', {
                text: pronunciationResult.transcript || t('vocabulary_detail_noTranscript'),
              })}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              {t(pronunciationResult.feedback.key, pronunciationResult.feedback.params)}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={sectionCardStyle}>
        <AppText variant="h6">{t('vocabulary_detail_sentenceTitle')}</AppText>
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
          {t('vocabulary_detail_sentenceHint', { word: detail.vocabulary.word })}
        </AppText>
        <AppInput
          ref={sentenceInputRef}
          label={t('vocabulary_detail_sentenceInputLabel')}
          value={sentenceInput}
          onChangeText={text => setSentenceInput(text)}
          placeholder={t('vocabulary_detail_sentencePlaceholder', {
            word: detail.vocabulary.word,
          })}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          inputStyle={styles.multilineInput}
          containerStyle={styles.sectionSpacingBlock}
        />
        <Button label={t('vocabulary_detail_checkSentence')} onPress={evaluateSentence} />

        {sentenceResult ? (
          <View
            style={[
              styles.resultCard,
              { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.lg },
            ]}
          >
            <AppText variant="label">{t('vocabulary_detail_accuracyLabel')}</AppText>
            <AppText
              variant="h3"
              color={scoreTone(sentenceResult.score)}
              style={styles.metaSpacing}
            >
              {`${sentenceResult.score}%`}
            </AppText>
            {sentenceResult.feedback.map(feedback => (
              <AppText
                key={`${feedback.key}-${String(feedback.params?.word ?? '')}`}
                variant="bodySm"
                color={colors.textSecondary}
                style={styles.listItem}
              >
                • {t(feedback.key, feedback.params)}
              </AppText>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(16),
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(20),
  } as ViewStyle,
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  wordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: scale(12),
    marginTop: scale(16),
  } as ViewStyle,
  wordContent: {
    flex: 1,
  } as ViewStyle,
  iconButton: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  } as ViewStyle,
  banner: {
    padding: scale(12),
    marginTop: scale(16),
  } as ViewStyle,
  topicWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
    marginTop: scale(16),
  } as ViewStyle,
  topicPill: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  } as ViewStyle,
  listItem: {
    marginTop: scale(10),
  } as TextStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
  sectionSpacing: {
    marginTop: scale(16),
  } as TextStyle,
  sectionSpacingBlock: {
    marginTop: scale(16),
  } as ViewStyle,
  resultCard: {
    marginTop: scale(16),
    padding: scale(16),
  } as ViewStyle,
  multilineInput: {
    minHeight: verticalScale(96),
    paddingTop: verticalScale(12),
  } as TextStyle,
});

export default VocabularyDetailScreen;
