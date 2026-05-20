import React, { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View, type TextStyle, type ViewStyle } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { AppHeader, AppInput, AppText, Button, Screen } from '@src/components';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import { speakingSessionRepository } from '../repository/SpeakingSessionRepository';
import { appendTranscriptSegments } from '../services/transcriptSegmentationService';
import { speechToTextService } from '../services/speechToTextService';
import type {
  SpeechToTextErrorCode,
  SpeakingScenario,
  SpeakingSessionState,
  SpeakingSessionWithScenario,
} from '../types';

const SpeakingPracticeScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { language, t } = useI18n();
  const route = useRoute<RouteProp<AppStackParamList, 'SpeakingPractice'>>();
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    route.params?.selectedScenarioId ?? '',
  );
  const [transcriptNotes, setTranscriptNotes] = useState('');
  const [transcriptSegments, setTranscriptSegments] = useState<string[]>([]);
  const [reflectionNotes, setReflectionNotes] = useState('');
  const [selectedPhrases, setSelectedPhrases] = useState<string[]>([]);
  const [sessionHistory, setSessionHistory] = useState<SpeakingSessionWithScenario[]>([]);
  const [sessionState, setSessionState] = useState<SpeakingSessionState>('idle');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const resolveSpeechErrorMessage = (errorCode: SpeechToTextErrorCode): string => {
    switch (errorCode) {
      case 'module-unavailable':
        return t('speaking_sttErrorModuleUnavailable');
      case 'service-unavailable':
        return t('speaking_sttErrorServiceUnavailable');
      case 'permission-denied':
        return t('speaking_sttErrorPermissionDenied');
      case 'emulator-unsupported':
        return t('speaking_sttErrorEmulatorUnsupported');
      case 'recognition-unavailable':
        return t('speaking_sttErrorRecognitionUnavailable');
      default:
        return t('speaking_sttErrorUnknown');
    }
  };

  useEffect(() => {
    const nextScenarios = speakingSessionRepository.getScenarios();
    setScenarios(nextScenarios);
    setSelectedScenarioId(
      currentValue =>
        currentValue || route.params?.selectedScenarioId || nextScenarios[0]?.id || '',
    );
    speakingSessionRepository
      .getSessionHistory()
      .then(setSessionHistory)
      .catch(() => undefined);
  }, [route.params?.selectedScenarioId]);

  useEffect(() => {
    return () => {
      speechToTextService.cleanup().catch(() => undefined);
    };
  }, []);

  const selectedScenario = useMemo(
    () => scenarios.find(item => item.id === selectedScenarioId) ?? scenarios[0],
    [scenarios, selectedScenarioId],
  );

  useEffect(() => {
    setSelectedPhrases([]);
    setTranscriptNotes('');
    setTranscriptSegments([]);
    setReflectionNotes('');
    setSpeechError(null);
    setSessionState('idle');
  }, [selectedScenario?.id]);

  useEffect(() => {
    const selectedPhrase = route.params?.selectedPhrase;

    if (!selectedPhrase || !selectedScenario?.targetPhrases.includes(selectedPhrase)) {
      return;
    }

    setSelectedPhrases(currentValue =>
      currentValue.includes(selectedPhrase) ? currentValue : [...currentValue, selectedPhrase],
    );
  }, [route.params?.selectedPhrase, selectedScenario]);

  const togglePhrase = (phrase: string) => {
    setSelectedPhrases(currentValue =>
      currentValue.includes(phrase)
        ? currentValue.filter(item => item !== phrase)
        : [...currentValue, phrase],
    );
  };

  const handleSaveSession = async () => {
    if (!selectedScenario) {
      return;
    }

    await speakingSessionRepository.saveSession({
      scenarioId: selectedScenario.id,
      transcriptNotes,
      transcriptSegments,
      reflectionNotes,
      selectedPhrases,
    });

    const nextHistory = await speakingSessionRepository.getSessionHistory();
    setSessionHistory(nextHistory);
    setTranscriptNotes('');
    setTranscriptSegments([]);
    setReflectionNotes('');
    setSelectedPhrases([]);
    setSessionState('completed');
  };

  const toggleListening = async () => {
    if (sessionState === 'listening') {
      await speechToTextService.stopListening();
      setSessionState('completed');
      return;
    }

    setSpeechError(null);
    setSessionState('listening');

    const nextLocale = language === 'vi' ? 'vi-VN' : 'en-US';
    const startError = await speechToTextService.startListening(nextLocale, {
      onResults: transcripts => {
        setTranscriptSegments(currentValue => {
          const nextSegments = appendTranscriptSegments(currentValue, transcripts);
          setTranscriptNotes(nextSegments.join(' '));
          return nextSegments;
        });
        setSessionState('completed');
      },
      onPartialResults: transcripts => {
        setTranscriptSegments(currentValue => {
          const nextSegments = appendTranscriptSegments(currentValue, transcripts);
          setTranscriptNotes(nextSegments.join(' '));
          return nextSegments;
        });
      },
      onEnd: () => {
        setSessionState(currentValue =>
          currentValue === 'listening' ? 'completed' : currentValue,
        );
      },
      onError: errorCode => {
        setSpeechError(resolveSpeechErrorMessage(errorCode));
        setSessionState('failed');
      },
    });

    if (startError) {
      setSpeechError(resolveSpeechErrorMessage(startError));
      setSessionState('failed');
    }
  };

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader title={t('speaking_title')} subtitle={t('speaking_subtitle')} showBackButton />
      }
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(24), padding: verticalScale(8) },
        bottom: { mode: 'comfortable', min: spacing[5], padding: spacing[5] },
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            ...shadows.md,
          },
        ]}
      >
        <AppText variant="h4" color={colors.textPrimary}>
          {t('speaking_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('speaking_subtitle')}
        </AppText>
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('speaking_scenariosTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('speaking_scenariosHint')}
          </AppText>
        </View>

        <View style={styles.cardList}>
          {scenarios.map(item => {
            const isActive = item.id === selectedScenario?.id;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.88}
                onPress={() => setSelectedScenarioId(item.id)}
                style={[
                  styles.scenarioCard,
                  {
                    backgroundColor: isActive ? colors.successLight : colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: isActive ? colors.success : colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
                <AppText variant="h6" color={colors.textPrimary}>
                  {item.title}
                </AppText>
                <AppText
                  variant="bodySm"
                  color={colors.textSecondary}
                  style={styles.scenarioDescription}
                >
                  {item.description}
                </AppText>
                <AppText variant="labelSm" color={colors.textSecondary} style={styles.scenarioMeta}>
                  {`${t(`speaking_difficulty_${item.difficulty}` as const)} · ${item.estimatedDurationMinutes} min`}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {selectedScenario ? (
        <View style={styles.sectionBlock}>
          <View
            style={[
              styles.roomCard,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'],
                borderColor: colors.border,
                padding: spacing[5],
              },
            ]}
          >
            <AppText variant="h6" color={colors.textPrimary}>
              {selectedScenario.title}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
              {selectedScenario.targetSkills.join(' · ')}
            </AppText>

            <View style={styles.controlRow}>
              <Button
                label={
                  sessionState === 'listening'
                    ? t('speaking_stopListeningAction')
                    : t('speaking_startListeningAction')
                }
                onPress={toggleListening}
                variant={sessionState === 'listening' ? 'secondary' : 'primary'}
                style={styles.controlButton}
              />
            </View>

            <View
              style={[
                styles.statusCard,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: borderRadius.xl,
                  padding: spacing[4],
                },
              ]}
            >
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('speaking_statusTitle')}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.statusText}>
                {t(`speaking_state_${sessionState}` as const)}
              </AppText>
              {speechError ? (
                <AppText variant="bodySm" color={colors.error} style={styles.statusText}>
                  {speechError}
                </AppText>
              ) : null}
            </View>

            <View style={styles.phraseWrap}>
              {selectedScenario.targetPhrases.map(phrase => {
                const isSelected = selectedPhrases.includes(phrase);

                return (
                  <TouchableOpacity
                    key={phrase}
                    activeOpacity={0.88}
                    onPress={() => togglePhrase(phrase)}
                    style={[
                      styles.phraseChip,
                      {
                        backgroundColor: isSelected ? colors.primaryLight : colors.surfaceSecondary,
                        borderRadius: borderRadius.full,
                      },
                    ]}
                  >
                    <AppText
                      variant="labelSm"
                      color={isSelected ? colors.primary : colors.textPrimary}
                    >
                      {phrase}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>

            <AppInput
              label={t('speaking_transcriptLabel')}
              placeholder={t('speaking_transcriptPlaceholder')}
              value={transcriptNotes}
              onChangeText={value => {
                setTranscriptNotes(value);
                setTranscriptSegments(value.trim() ? [value.trim()] : []);
              }}
              multiline
              textAlignVertical="top"
              containerStyle={styles.inputWrap}
              inputStyle={styles.input}
            />

            <View style={styles.segmentBlock}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('speaking_segmentsTitle')}
              </AppText>
              {transcriptSegments.length > 0 ? (
                transcriptSegments.map((segment, index) => (
                  <AppText
                    key={`${segment}-${index}`}
                    variant="bodySm"
                    color={colors.textPrimary}
                    style={styles.segmentText}
                  >
                    {`${index + 1}. ${segment}`}
                  </AppText>
                ))
              ) : (
                <AppText variant="bodySm" color={colors.textSecondary} style={styles.segmentText}>
                  {t('speaking_noSegments')}
                </AppText>
              )}
            </View>

            <AppInput
              label={t('speaking_reflectionLabel')}
              placeholder={t('speaking_reflectionPlaceholder')}
              value={reflectionNotes}
              onChangeText={setReflectionNotes}
              multiline
              textAlignVertical="top"
              containerStyle={styles.inputWrap}
              inputStyle={styles.input}
            />

            <Button
              label={t('speaking_saveSessionAction')}
              onPress={handleSaveSession}
              disabled={
                !transcriptNotes.trim() && !reflectionNotes.trim() && selectedPhrases.length === 0
              }
            />
          </View>
        </View>
      ) : null}

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('speaking_historyTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('speaking_historyHint')}
          </AppText>
        </View>

        {sessionHistory.length > 0 ? (
          <View style={styles.cardList}>
            {sessionHistory.slice(0, 5).map(item => (
              <View
                key={item.id}
                style={[
                  styles.historyCard,
                  {
                    backgroundColor: colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
                <AppText variant="labelSm" color={colors.textSecondary}>
                  {item.scenarioTitle}
                </AppText>
                <AppText variant="body" color={colors.textPrimary} style={styles.historyText}>
                  {item.transcriptNotes || item.reflectionNotes}
                </AppText>
                {item.transcriptSegments.length > 0 ? (
                  <AppText variant="bodySm" color={colors.textSecondary} style={styles.historyMeta}>
                    {item.transcriptSegments.join(' · ')}
                  </AppText>
                ) : null}
                {item.selectedPhrases.length > 0 ? (
                  <AppText variant="bodySm" color={colors.textSecondary} style={styles.historyMeta}>
                    {item.selectedPhrases.join(' · ')}
                  </AppText>
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surfaceSecondary,
                borderRadius: borderRadius.xl,
                padding: spacing[4],
              },
            ]}
          >
            <AppText variant="body" align="center">
              {t('speaking_emptyHistory')}
            </AppText>
          </View>
        )}
      </View>
    </Screen>
  );
});

SpeakingPracticeScreen.displayName = 'SpeakingPracticeScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    borderWidth: 1,
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(10),
  } as TextStyle,
  sectionBlock: {
    marginTop: verticalScale(24),
  } as ViewStyle,
  sectionHeader: {
    marginBottom: scale(12),
  } as ViewStyle,
  sectionSubtitle: {
    marginTop: scale(6),
  } as TextStyle,
  cardList: {
    gap: scale(12),
  } as ViewStyle,
  scenarioCard: {
    borderWidth: 1,
  } as ViewStyle,
  scenarioDescription: {
    marginTop: scale(8),
  } as TextStyle,
  scenarioMeta: {
    marginTop: scale(10),
  } as TextStyle,
  roomCard: {
    borderWidth: 1,
  } as ViewStyle,
  controlRow: {
    marginTop: scale(16),
  } as ViewStyle,
  controlButton: {
    width: '100%',
  } as ViewStyle,
  statusCard: {
    marginTop: scale(16),
  } as ViewStyle,
  statusText: {
    marginTop: scale(8),
  } as TextStyle,
  phraseWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
    marginTop: scale(16),
    marginBottom: scale(16),
  } as ViewStyle,
  phraseChip: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  } as ViewStyle,
  inputWrap: {
    marginBottom: scale(14),
  } as ViewStyle,
  input: {
    minHeight: verticalScale(96),
  } as TextStyle,
  segmentBlock: {
    marginBottom: scale(14),
  } as ViewStyle,
  segmentText: {
    marginTop: scale(8),
  } as TextStyle,
  historyCard: {
    borderWidth: 1,
  } as ViewStyle,
  historyText: {
    marginTop: scale(8),
  } as TextStyle,
  historyMeta: {
    marginTop: scale(10),
  } as TextStyle,
  emptyCard: {} as ViewStyle,
});

export default SpeakingPracticeScreen;
