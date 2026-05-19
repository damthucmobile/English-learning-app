import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, Button, Screen } from '@src/components';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import { MINIMAL_PAIRS } from '../data';
import { ipaRepository } from '../repository/IpaRepository';
import { pronunciationService } from '../services/pronunciationService';
import type { IpaUnitType, IpaUnitWithProgress, MinimalPairItem } from '../types';

const UNIT_TYPE_ORDER: IpaUnitType[] = ['vowel', 'consonant', 'diphthong'];
const WEAK_SOUND_THRESHOLD = 2;

const IpaTrainerScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { t } = useI18n();
  const route = useRoute<RouteProp<AppStackParamList, 'IpaTrainer'>>();
  const initialUnitId = route.params?.selectedUnitId;
  const [units, setUnits] = useState<IpaUnitWithProgress[]>([]);
  const [isLoadingUnits, setIsLoadingUnits] = useState(true);
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId ?? '');
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<'A' | 'B' | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadUnits = async () => {
      setIsLoadingUnits(true);
      const nextUnits = await ipaRepository.getUnitsWithProgress();

      if (!isMounted) {
        return;
      }

      setUnits(nextUnits);
      setSelectedUnitId(currentValue => currentValue || initialUnitId || nextUnits[0]?.id || '');
      setIsLoadingUnits(false);
    };

    loadUnits().catch(() => {
      if (isMounted) {
        setIsLoadingUnits(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [initialUnitId]);

  useEffect(() => {
    if (initialUnitId && units.some(unit => unit.id === initialUnitId)) {
      setSelectedUnitId(initialUnitId);
    }
  }, [initialUnitId, units]);

  useEffect(() => () => pronunciationService.stop(), []);

  const selectedUnit = useMemo<IpaUnitWithProgress | undefined>(
    () => units.find(unit => unit.id === selectedUnitId) ?? units[0],
    [selectedUnitId, units],
  );

  const quizItems = useMemo<MinimalPairItem[]>(
    () => MINIMAL_PAIRS.filter(item => item.unitId === selectedUnit?.id),
    [selectedUnit?.id],
  );

  const activeQuiz = quizItems[quizIndex] ?? quizItems[0] ?? null;
  const hasAnswered = selectedAnswer !== null;

  const groupedUnits = useMemo(
    () =>
      UNIT_TYPE_ORDER.map(type => ({
        type,
        items: units.filter(unit => unit.type === type),
      })),
    [units],
  );

  const weakSoundsCount = useMemo(
    () => units.filter(unit => unit.progress.weakScore >= WEAK_SOUND_THRESHOLD).length,
    [units],
  );

  const totalAttempts = useMemo(
    () =>
      units.reduce(
        (total, unit) => total + unit.progress.correctCount + unit.progress.wrongCount,
        0,
      ),
    [units],
  );

  const accuracyPercent = useMemo(() => {
    const totalCorrect = units.reduce((total, unit) => total + unit.progress.correctCount, 0);

    if (totalAttempts === 0) {
      return 0;
    }

    return Math.round((totalCorrect / totalAttempts) * 100);
  }, [totalAttempts, units]);

  const handleSelectUnit = (unitId: string) => {
    setSelectedUnitId(unitId);
    setQuizIndex(0);
    setSelectedAnswer(null);
  };

  const handlePlayAudio = async () => {
    const played = await pronunciationService.play(selectedUnit?.audioUri);

    if (!played) {
      Alert.alert(t('ipa_audioUnavailableTitle'), t('ipa_audioUnavailableMessage'));
    }
  };

  const handleSelectAnswer = async (answer: 'A' | 'B') => {
    if (hasAnswered) {
      return;
    }

    setSelectedAnswer(answer);

    if (!selectedUnit || !activeQuiz) {
      return;
    }

    const nextProgress = await ipaRepository.recordMinimalPairAttempt(
      selectedUnit.id,
      answer === activeQuiz.answer,
    );

    setUnits(currentUnits =>
      currentUnits.map(unit =>
        unit.id === selectedUnit.id
          ? {
              ...unit,
              progress: nextProgress,
            }
          : unit,
      ),
    );
  };

  const handleNextQuestion = () => {
    if (!quizItems.length) {
      return;
    }

    setQuizIndex(currentIndex => (currentIndex + 1) % quizItems.length);
    setSelectedAnswer(null);
  };

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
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
          {t('ipa_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('ipa_subtitle')}
        </AppText>

        <View style={styles.heroStatsRow}>
          <View style={[styles.heroStatCard, { backgroundColor: colors.surfaceSecondary }]}>
            <AppText variant="h6" color={colors.textPrimary}>
              {String(weakSoundsCount)}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {t('ipa_weakSoundsLabel')}
            </AppText>
          </View>
          <View style={[styles.heroStatCard, { backgroundColor: colors.surfaceSecondary }]}>
            <AppText variant="h6" color={colors.textPrimary}>
              {String(totalAttempts)}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {t('ipa_totalAttemptsLabel')}
            </AppText>
          </View>
          <View style={[styles.heroStatCard, { backgroundColor: colors.surfaceSecondary }]}>
            <AppText variant="h6" color={colors.textPrimary}>
              {`${accuracyPercent}%`}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {t('ipa_accuracyLabel')}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('ipa_chartTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('ipa_chartHint')}
          </AppText>
        </View>

        {isLoadingUnits ? (
          <View
            style={[
              styles.loadingCard,
              { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
            ]}
          >
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : null}

        {groupedUnits.map(group => (
          <View key={group.type} style={styles.groupBlock}>
            <AppText variant="labelSm" color={colors.textSecondary} style={styles.groupTitle}>
              {t(`ipa_group_${group.type}` as const)}
            </AppText>
            <View style={styles.tileGrid}>
              {group.items.map(unit => {
                const isActive = unit.id === selectedUnit?.id;
                const isWeak = unit.progress.weakScore >= WEAK_SOUND_THRESHOLD;
                const hasProgress = unit.progress.correctCount + unit.progress.wrongCount > 0;

                return (
                  <TouchableOpacity
                    key={unit.id}
                    activeOpacity={0.88}
                    onPress={() => handleSelectUnit(unit.id)}
                    style={[
                      styles.tile,
                      {
                        backgroundColor: isActive
                          ? colors.primaryLight
                          : isWeak
                            ? colors.warningLight
                            : colors.surface,
                        borderRadius: borderRadius.xl,
                        borderColor: isActive
                          ? colors.primary
                          : isWeak
                            ? colors.warning
                            : colors.border,
                        padding: spacing[4],
                      },
                    ]}
                  >
                    <View style={styles.tileTopRow}>
                      <AppText
                        variant="labelSm"
                        color={isWeak ? colors.warning : colors.textSecondary}
                      >
                        {isWeak
                          ? t('ipa_weakState')
                          : hasProgress
                            ? t('ipa_learningState')
                            : t('ipa_newState')}
                      </AppText>
                    </View>
                    <AppText variant="h5" color={colors.textPrimary}>
                      {unit.symbol}
                    </AppText>
                    <AppText variant="bodySm" color={colors.textSecondary} style={styles.tileLabel}>
                      {unit.shortLabel}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      {selectedUnit ? (
        <View style={styles.sectionBlock}>
          <View
            style={[
              styles.detailCard,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'],
                borderColor: colors.border,
                padding: spacing[5],
              },
            ]}
          >
            <View style={styles.detailTopRow}>
              <View>
                <AppText variant="h3" color={colors.textPrimary}>
                  {selectedUnit.symbol}
                </AppText>
                <AppText variant="body" color={colors.textSecondary} style={styles.detailTitle}>
                  {selectedUnit.title}
                </AppText>
              </View>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handlePlayAudio}
                style={[
                  styles.audioButton,
                  {
                    backgroundColor: colors.primaryLight,
                    borderRadius: borderRadius.full,
                  },
                ]}
              >
                <Ionicons name="volume-high-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.copyBlock}>
              {selectedUnit.description.map(line => (
                <AppText
                  key={line}
                  variant="body"
                  color={colors.textPrimary}
                  style={styles.copyLine}
                >
                  {line}
                </AppText>
              ))}
            </View>

            <View style={styles.metaSection}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('ipa_progressTitle')}
              </AppText>
              <AppText variant="bodySm" color={colors.textPrimary} style={styles.metaLine}>
                {t('ipa_progressSummary', {
                  correct: selectedUnit.progress.correctCount,
                  wrong: selectedUnit.progress.wrongCount,
                  weakScore: selectedUnit.progress.weakScore,
                })}
              </AppText>
            </View>

            <View style={styles.metaSection}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('ipa_mouthTipsTitle')}
              </AppText>
              {selectedUnit.mouthTips.map(tip => (
                <AppText
                  key={tip}
                  variant="bodySm"
                  color={colors.textPrimary}
                  style={styles.metaLine}
                >
                  • {tip}
                </AppText>
              ))}
            </View>

            <View style={styles.metaSection}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('ipa_examplesTitle')}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.tagWrap}>
                {selectedUnit.exampleWords.join(' · ')}
              </AppText>
            </View>

            <View style={styles.metaSection}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('ipa_commonMistakesTitle')}
              </AppText>
              {selectedUnit.commonMistakes.map(mistake => (
                <AppText
                  key={mistake}
                  variant="bodySm"
                  color={colors.textPrimary}
                  style={styles.metaLine}
                >
                  • {mistake}
                </AppText>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('ipa_minimalPairsTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('ipa_minimalPairsHint')}
          </AppText>
        </View>

        {activeQuiz ? (
          <View
            style={[
              styles.quizCard,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'],
                borderColor: colors.border,
                padding: spacing[5],
              },
            ]}
          >
            <AppText variant="body" color={colors.textSecondary}>
              {t('ipa_minimalPairsPrompt', { symbol: selectedUnit?.symbol ?? '' })}
            </AppText>

            <View style={styles.answerGrid}>
              {(['A', 'B'] as const).map(option => {
                const answerText = option === 'A' ? activeQuiz.optionA : activeQuiz.optionB;
                const isCorrect = hasAnswered && activeQuiz.answer === option;
                const isWrong = selectedAnswer === option && activeQuiz.answer !== option;

                return (
                  <TouchableOpacity
                    key={option}
                    activeOpacity={0.88}
                    disabled={hasAnswered}
                    onPress={() => handleSelectAnswer(option)}
                    style={[
                      styles.answerCard,
                      {
                        backgroundColor: isCorrect
                          ? colors.successLight
                          : isWrong
                            ? colors.errorLight
                            : colors.surfaceSecondary,
                        borderRadius: borderRadius.xl,
                        borderColor: isCorrect
                          ? colors.success
                          : isWrong
                            ? colors.error
                            : colors.border,
                        padding: spacing[4],
                      },
                    ]}
                  >
                    <AppText variant="labelSm" color={colors.textSecondary}>
                      {option}
                    </AppText>
                    <AppText variant="h6" color={colors.textPrimary} style={styles.answerText}>
                      {answerText}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>

            {hasAnswered ? (
              <View
                style={[
                  styles.feedbackCard,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderRadius: borderRadius.xl,
                    padding: spacing[4],
                  },
                ]}
              >
                <AppText variant="labelSm" color={colors.textSecondary}>
                  {selectedAnswer === activeQuiz.answer
                    ? t('ipa_correctAnswer')
                    : t('ipa_tryAgainSoon')}
                </AppText>
                <AppText variant="body" color={colors.textPrimary} style={styles.feedbackText}>
                  {activeQuiz.explanation}
                </AppText>
              </View>
            ) : null}

            <Button
              label={hasAnswered ? t('ipa_nextPairAction') : t('ipa_listenAgainAction')}
              onPress={hasAnswered ? handleNextQuestion : handlePlayAudio}
              variant={hasAnswered ? 'primary' : 'secondary'}
              style={styles.quizButton}
            />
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
              {t('ipa_noPairs')}
            </AppText>
          </View>
        )}
      </View>
    </Screen>
  );
});

IpaTrainerScreen.displayName = 'IpaTrainerScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    borderWidth: 1,
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(10),
  } as TextStyle,
  heroStatsRow: {
    flexDirection: 'row',
    gap: scale(10),
    marginTop: scale(18),
  } as ViewStyle,
  heroStatCard: {
    flex: 1,
    paddingHorizontal: scale(12),
    paddingVertical: scale(14),
    borderRadius: scale(18),
  } as ViewStyle,
  sectionBlock: {
    marginTop: verticalScale(24),
  } as ViewStyle,
  sectionHeader: {
    marginBottom: scale(12),
  } as ViewStyle,
  sectionSubtitle: {
    marginTop: scale(6),
  } as TextStyle,
  groupBlock: {
    marginBottom: verticalScale(18),
  } as ViewStyle,
  groupTitle: {
    marginBottom: scale(8),
    textTransform: 'uppercase',
  } as TextStyle,
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(10),
  } as ViewStyle,
  tile: {
    width: '31%',
    borderWidth: 1,
  } as ViewStyle,
  tileTopRow: {
    marginBottom: scale(10),
  } as ViewStyle,
  tileLabel: {
    marginTop: scale(6),
  } as TextStyle,
  loadingCard: {
    marginBottom: verticalScale(16),
    paddingVertical: scale(20),
  } as ViewStyle,
  detailCard: {
    borderWidth: 1,
  } as ViewStyle,
  detailTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as ViewStyle,
  detailTitle: {
    marginTop: scale(4),
  } as TextStyle,
  audioButton: {
    width: scale(44),
    height: scale(44),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  copyBlock: {
    marginTop: scale(18),
  } as ViewStyle,
  copyLine: {
    marginBottom: scale(8),
  } as TextStyle,
  metaSection: {
    marginTop: scale(16),
  } as ViewStyle,
  metaLine: {
    marginTop: scale(6),
  } as TextStyle,
  tagWrap: {
    marginTop: scale(8),
  } as TextStyle,
  quizCard: {
    borderWidth: 1,
  } as ViewStyle,
  answerGrid: {
    gap: scale(10),
    marginTop: scale(16),
  } as ViewStyle,
  answerCard: {
    borderWidth: 1,
  } as ViewStyle,
  answerText: {
    marginTop: scale(6),
  } as TextStyle,
  feedbackCard: {
    marginTop: scale(16),
  } as ViewStyle,
  feedbackText: {
    marginTop: scale(8),
  } as TextStyle,
  quizButton: {
    marginTop: scale(16),
  } as ViewStyle,
  emptyCard: {} as ViewStyle,
});

export default IpaTrainerScreen;
