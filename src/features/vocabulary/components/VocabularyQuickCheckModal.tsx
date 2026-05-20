import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import SoundPlayer from 'react-native-sound-player';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { AppModal } from '@src/components';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import Voice from '@src/services/native/voice';
import { Logger } from '@utils/logger';
import { scale, verticalScale } from '@utils/scale';
import { vocabularyRepository } from '../repository/VocabularyRepository';
import {
  buildQuickCheckMultipleChoiceQuestion,
  pickRandomQuickCheckItem,
  type QuickCheckMode,
  type QuickCheckMultipleChoiceQuestion,
} from '../services/quickCheckService';
import type { PronunciationAssessment, VocabularyItem } from '../types';

interface VocabularyQuickCheckModalProps {
  visible: boolean;
  onClose: () => void;
  vocabulary: VocabularyItem[];
  onMarkUnknown: (item: VocabularyItem) => Promise<void> | void;
  isSubmitting?: boolean;
}

type QuickCheckResultTone = 'success' | 'warning' | 'neutral';

interface QuickCheckResultState {
  message: string;
  tone: QuickCheckResultTone;
}

const PRONUNCIATION_PASS_SCORE = 70;

export const VocabularyQuickCheckModal = memo(
  ({
    visible,
    onClose,
    vocabulary,
    onMarkUnknown,
    isSubmitting = false,
  }: VocabularyQuickCheckModalProps) => {
    const { colors, borderRadius, spacing } = useTheme();
    const { t } = useI18n();
    const hasVoiceNativeModule = useMemo(() => Voice.isNativeModuleAvailable, []);
    const [mode, setMode] = useState<QuickCheckMode>('multiple_choice');
    const [activeItem, setActiveItem] = useState<VocabularyItem | null>(null);
    const [question, setQuestion] = useState<QuickCheckMultipleChoiceQuestion | null>(null);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isListening, setIsListening] = useState(false);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [pronunciationError, setPronunciationError] = useState<string | null>(null);
    const [pronunciationResult, setPronunciationResult] = useState<PronunciationAssessment | null>(
      null,
    );
    const [result, setResult] = useState<QuickCheckResultState | null>(null);
    const hasHandledPronunciationResultRef = useRef(false);

    const scoreTone = useCallback(
      (score: number): string => {
        if (score >= 85) {
          return colors.success;
        }

        if (score >= PRONUNCIATION_PASS_SCORE) {
          return colors.warning;
        }

        return colors.error;
      },
      [colors.error, colors.success, colors.warning],
    );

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

    const resetRoundState = useCallback(() => {
      setSelectedOption(null);
      setPronunciationError(null);
      setPronunciationResult(null);
      setResult(null);
      setIsListening(false);
      hasHandledPronunciationResultRef.current = false;
    }, []);

    const chooseRandomItem = useCallback(() => {
      const nextItem = pickRandomQuickCheckItem(vocabulary);
      setActiveItem(nextItem);
      setQuestion(nextItem ? buildQuickCheckMultipleChoiceQuestion(nextItem, vocabulary) : null);
      resetRoundState();
    }, [resetRoundState, vocabulary]);

    useEffect(() => {
      if (!visible) {
        resetRoundState();
        setActiveItem(null);
        setQuestion(null);

        try {
          SoundPlayer.stop();
        } catch {
          // Nothing playing.
        }

        Voice.stop().catch(() => undefined);
        return;
      }

      chooseRandomItem();
    }, [chooseRandomItem, resetRoundState, visible]);

    useEffect(() => {
      const finishedSubscription = SoundPlayer.addEventListener('FinishedPlaying', () => {
        setIsAudioPlaying(false);
      });
      const setupErrorSubscription = SoundPlayer.addEventListener('OnSetupError', () => {
        setIsAudioPlaying(false);
        setPronunciationError(t('vocabulary_errorAudio'));
      });

      return () => {
        finishedSubscription.remove();
        setupErrorSubscription.remove();
      };
    }, [t]);

    const handleIncorrectAnswer = useCallback(
      async (item: VocabularyItem) => {
        await onMarkUnknown(item);
        setResult({
          message: t('vocabulary_quickCheckMarkedUnknown', { word: item.word }),
          tone: 'warning',
        });
      },
      [onMarkUnknown, t],
    );

    const handlePronunciationResults = useCallback(
      async (transcripts: string[]) => {
        if (!activeItem || hasHandledPronunciationResultRef.current) {
          return;
        }

        hasHandledPronunciationResultRef.current = true;
        const assessment = vocabularyRepository.evaluatePronunciation(activeItem.word, transcripts);
        setPronunciationError(null);
        setPronunciationResult(assessment);

        if (assessment.score < PRONUNCIATION_PASS_SCORE) {
          await handleIncorrectAnswer(activeItem);
          return;
        }

        setResult({
          message: t('vocabulary_quickCheckKeptState', { word: activeItem.word }),
          tone: 'success',
        });
      },
      [activeItem, handleIncorrectAnswer, t],
    );

    useEffect(() => {
      Voice.onSpeechResults = event => {
        handlePronunciationResults(event.value ?? []).catch(() => undefined);
      };
      Voice.onSpeechError = event => {
        hasHandledPronunciationResultRef.current = false;
        setIsListening(false);
        setPronunciationError(resolveVoiceErrorMessage(event.error?.message));
      };
      Voice.onSpeechEnd = () => {
        setIsListening(false);
      };

      return () => {
        Voice.destroy()
          .then(() => Voice.removeAllListeners())
          .catch(cleanupError => {
            Logger.warn('Voice cleanup failed', cleanupError, 'VocabularyQuickCheckModal');
          });
      };
    }, [handlePronunciationResults, resolveVoiceErrorMessage]);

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

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: t('vocabulary_detail_micPermissionTitle'),
          message: t('vocabulary_detail_micPermissionMessage'),
          buttonPositive: t('vocabulary_detail_micPermissionAllow'),
          buttonNegative: t('vocabulary_detail_micPermissionDeny'),
        },
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }, [t]);

    const toggleListening = useCallback(async () => {
      if (!activeItem) {
        return;
      }

      if (isListening) {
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

      hasHandledPronunciationResultRef.current = false;
      setPronunciationError(null);
      setPronunciationResult(null);
      setResult(null);

      try {
        try {
          SoundPlayer.stop();
          setIsAudioPlaying(false);
        } catch {
          // Nothing playing.
        }

        await Voice.destroy().catch(() => undefined);
        await Voice.start('en-US');
        setIsListening(true);
      } catch (voiceError) {
        setPronunciationError(resolveVoiceErrorMessage(voiceError));
        setIsListening(false);
      }
    }, [
      activeItem,
      ensureVoiceReady,
      isListening,
      requestMicrophonePermission,
      resolveVoiceErrorMessage,
      t,
    ]);

    const toggleAudio = useCallback(async () => {
      if (!activeItem?.audio) {
        return;
      }

      try {
        if (isAudioPlaying) {
          SoundPlayer.stop();
          setIsAudioPlaying(false);
          return;
        }

        SoundPlayer.playUrl(activeItem.audio);
        setIsAudioPlaying(true);
      } catch {
        setPronunciationError(t('vocabulary_errorAudio'));
        setIsAudioPlaying(false);
      }
    }, [activeItem?.audio, isAudioPlaying, t]);

    const answerMultipleChoice = useCallback(
      async (option: string) => {
        if (!question || selectedOption || isSubmitting) {
          return;
        }

        setSelectedOption(option);

        if (option === question.correctAnswer) {
          setResult({
            message: t('vocabulary_quickCheckKeptState', { word: question.item.word }),
            tone: 'success',
          });
          return;
        }

        await handleIncorrectAnswer(question.item);
      },
      [handleIncorrectAnswer, isSubmitting, question, selectedOption, t],
    );

    const resultBannerStyle: ViewStyle | null = result
      ? {
          backgroundColor:
            result.tone === 'success'
              ? colors.successLight
              : result.tone === 'warning'
                ? colors.warningLight
                : colors.surfaceSecondary,
          borderColor:
            result.tone === 'success'
              ? colors.success
              : result.tone === 'warning'
                ? colors.warning
                : colors.border,
        }
      : null;

    const modeOptionStyle = (isActive: boolean): ViewStyle => ({
      flex: 1,
      borderWidth: 1,
      borderColor: isActive ? colors.primary : colors.border,
      backgroundColor: isActive ? colors.primaryLight : colors.surfaceSecondary,
      borderRadius: borderRadius.full,
      paddingVertical: spacing[3],
      alignItems: 'center',
      justifyContent: 'center',
    });

    const renderMultipleChoice = () => {
      if (!question) {
        return null;
      }

      return (
        <View style={styles.sectionBlock}>
          <AppText variant="labelSm" color={colors.textSecondary}>
            {t('vocabulary_quickCheckMcqPromptLabel')}
          </AppText>
          <AppText variant="h6" style={styles.promptTitle}>
            {question.prompt}
          </AppText>
          <View style={styles.optionList}>
            {question.options.map(option => {
              const isSelected = selectedOption === option;
              const isCorrect = selectedOption !== null && option === question.correctAnswer;
              const isWrongChoice = isSelected && option !== question.correctAnswer;

              return (
                <TouchableOpacity
                  key={option}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  disabled={Boolean(selectedOption) || isSubmitting}
                  onPress={() => {
                    answerMultipleChoice(option).catch(() => undefined);
                  }}
                  style={[
                    styles.optionCard,
                    {
                      borderRadius: borderRadius.xl,
                      borderColor: isCorrect
                        ? colors.success
                        : isWrongChoice
                          ? colors.error
                          : colors.border,
                      backgroundColor: isCorrect
                        ? colors.successLight
                        : isWrongChoice
                          ? colors.errorLight
                          : colors.surface,
                    },
                  ]}
                >
                  <AppText variant="body" color={colors.textPrimary}>
                    {option}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      );
    };

    const renderPronunciation = () => {
      if (!activeItem) {
        return null;
      }

      return (
        <View style={styles.sectionBlock}>
          <AppText variant="labelSm" color={colors.textSecondary}>
            {t('vocabulary_quickCheckPronunciationPromptLabel')}
          </AppText>
          <AppText variant="h4" style={styles.promptTitle}>
            {activeItem.word}
          </AppText>
          {activeItem.phonetic ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              {activeItem.phonetic}
            </AppText>
          ) : null}
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
            {t('vocabulary_quickCheckPronunciationHint')}
          </AppText>

          <View style={styles.pronunciationActions}>
            <Button
              label={
                isListening
                  ? t('vocabulary_detail_stopListening')
                  : t('vocabulary_detail_startListening')
              }
              onPress={() => {
                toggleListening().catch(() => undefined);
              }}
              fullWidth
              style={styles.flexButton}
            />
            <Button
              label={t('vocabulary_quickCheckPlayAudio')}
              variant="secondary"
              onPress={() => {
                toggleAudio().catch(() => undefined);
              }}
              disabled={!activeItem.audio}
              fullWidth
              style={styles.flexButton}
            />
          </View>

          {!activeItem.audio ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              {t('vocabulary_detail_audioUnavailable')}
            </AppText>
          ) : null}

          {pronunciationError ? (
            <View
              style={[
                styles.feedbackCard,
                {
                  backgroundColor: colors.errorLight,
                  borderColor: colors.error,
                  borderRadius: borderRadius.xl,
                },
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
                styles.feedbackCard,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                  borderRadius: borderRadius.xl,
                },
              ]}
            >
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('vocabulary_detail_accuracyLabel')}
              </AppText>
              <AppText variant="h5" style={{ color: scoreTone(pronunciationResult.score) }}>
                {`${pronunciationResult.score}%`}
              </AppText>
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                {t('vocabulary_detail_heardLabel', {
                  text: pronunciationResult.transcript || t('vocabulary_detail_noTranscript'),
                })}
              </AppText>
              <AppText variant="bodySm" color={colors.textPrimary} style={styles.metaSpacing}>
                {t(pronunciationResult.feedback.key, pronunciationResult.feedback.params)}
              </AppText>
            </View>
          ) : null}
        </View>
      );
    };

    return (
      <AppModal
        visible={visible}
        onClose={onClose}
        title={t('vocabulary_quickCheckTitle')}
        subtitle={t('vocabulary_quickCheckSubtitle')}
        contentStyle={styles.modalContent}
        footer={
          <View style={styles.footerActions}>
            <Button
              label={t('vocabulary_quickCheckNextWord')}
              variant="secondary"
              onPress={chooseRandomItem}
              fullWidth
              style={styles.flexButton}
            />
            <Button
              label={t('common_close')}
              onPress={onClose}
              fullWidth
              style={styles.flexButton}
            />
          </View>
        }
      >
        <ScrollView
          style={styles.scrollBody}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {activeItem ? (
            <>
              <View style={styles.modeRow}>
                <TouchableOpacity
                  activeOpacity={0.86}
                  onPress={() => {
                    setMode('multiple_choice');
                    resetRoundState();
                  }}
                  style={modeOptionStyle(mode === 'multiple_choice')}
                >
                  <AppText
                    variant="label"
                    color={mode === 'multiple_choice' ? colors.primary : colors.textPrimary}
                  >
                    {t('vocabulary_quickCheckModeMultipleChoice')}
                  </AppText>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.86}
                  onPress={() => {
                    setMode('pronunciation');
                    resetRoundState();
                  }}
                  style={modeOptionStyle(mode === 'pronunciation')}
                >
                  <AppText
                    variant="label"
                    color={mode === 'pronunciation' ? colors.primary : colors.textPrimary}
                  >
                    {t('vocabulary_quickCheckModePronunciation')}
                  </AppText>
                </TouchableOpacity>
              </View>

              {__DEV__ && (
                <View
                  style={[
                    styles.wordCard,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border,
                      borderRadius: borderRadius.xl,
                    },
                  ]}
                >
                  <AppText variant="labelSm" color={colors.textSecondary}>
                    {t('vocabulary_quickCheckWordLabel')}
                  </AppText>
                  <AppText variant="h6" style={styles.metaSpacing}>
                    {activeItem.word}
                  </AppText>
                </View>
              )}

              {mode === 'multiple_choice' ? renderMultipleChoice() : renderPronunciation()}

              {result ? (
                <View
                  style={[
                    styles.resultBanner,
                    resultBannerStyle,
                    { borderRadius: borderRadius.xl },
                  ]}
                >
                  <AppText
                    variant="bodySm"
                    color={
                      result.tone === 'success'
                        ? colors.success
                        : result.tone === 'warning'
                          ? colors.warning
                          : colors.textPrimary
                    }
                  >
                    {result.message}
                  </AppText>
                </View>
              ) : null}
            </>
          ) : (
            <View
              style={[
                styles.emptyState,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: borderRadius.xl,
                },
              ]}
            >
              <AppText variant="body" align="center">
                {t('vocabulary_quickCheckEmptyTitle')}
              </AppText>
              <AppText
                variant="bodySm"
                color={colors.textSecondary}
                align="center"
                style={styles.metaSpacing}
              >
                {t('vocabulary_quickCheckEmptyHint')}
              </AppText>
            </View>
          )}
        </ScrollView>
      </AppModal>
    );
  },
);

VocabularyQuickCheckModal.displayName = 'VocabularyQuickCheckModal';

const styles = StyleSheet.create({
  modalContent: {
    maxWidth: scale(440),
    maxHeight: '82%',
  } as ViewStyle,
  scrollBody: {
    flexShrink: 1,
    minHeight: 0,
  } as ViewStyle,
  scrollContent: {
    paddingBottom: verticalScale(4),
  } as ViewStyle,
  modeRow: {
    flexDirection: 'row',
    gap: scale(12),
  } as ViewStyle,
  wordCard: {
    borderWidth: 1,
    padding: scale(16),
    marginTop: verticalScale(16),
  } as ViewStyle,
  sectionBlock: {
    marginTop: verticalScale(18),
  } as ViewStyle,
  promptTitle: {
    marginTop: scale(8),
  } as TextStyle,
  optionList: {
    marginTop: verticalScale(14),
    gap: scale(10),
  } as ViewStyle,
  optionCard: {
    borderWidth: 1,
    paddingHorizontal: scale(14),
    paddingVertical: scale(14),
  } as ViewStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
  pronunciationActions: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: verticalScale(16),
  } as ViewStyle,
  feedbackCard: {
    borderWidth: 1,
    padding: scale(14),
    marginTop: verticalScale(16),
  } as ViewStyle,
  resultBanner: {
    borderWidth: 1,
    padding: scale(14),
    marginTop: verticalScale(18),
  } as ViewStyle,
  footerActions: {
    flexDirection: 'row',
    gap: scale(12),
  } as ViewStyle,
  flexButton: {
    flex: 1,
  } as ViewStyle,
  emptyState: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(24),
  } as ViewStyle,
});

export default VocabularyQuickCheckModal;
