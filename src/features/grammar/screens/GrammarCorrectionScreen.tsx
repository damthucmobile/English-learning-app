import React, { memo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AppHeader, AppInput, AppText, Button, Screen } from '@src/components';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale, verticalScale } from '@utils/scale';
import { grammarCorrectionService } from '../services/grammarCorrectionService';
import type { GrammarCorrectionResult, GrammarMode } from '../types';

const MODES: GrammarMode[] = ['standard', 'academic', 'ielts', 'business'];

const ISSUE_TONE_BY_CATEGORY: Record<
  GrammarCorrectionResult['issues'][number]['category'],
  'error' | 'warning' | 'info'
> = {
  grammar: 'error',
  'word-choice': 'warning',
  punctuation: 'info',
  spelling: 'info',
  style: 'warning',
};

const GrammarCorrectionScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { language, t } = useI18n();
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState<GrammarMode>('standard');
  const [result, setResult] = useState<GrammarCorrectionResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const handleCheckGrammar = async () => {
    if (!inputText.trim()) {
      return;
    }

    setIsChecking(true);
    try {
      const nextResult = await grammarCorrectionService.correctText(inputText, mode, language);
      setResult(nextResult);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={<AppHeader title={t('grammar_title')} showBackButton />}
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <AppText variant="h5" color={colors.textPrimary}>
          {t('grammar_introTitle')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('grammar_subtitle')}
        </AppText>

        <View style={styles.modeRow}>
          {MODES.map(item => {
            const isActive = item === mode;

            return (
              <TouchableOpacity
                key={item}
                activeOpacity={0.85}
                onPress={() => setMode(item)}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: isActive ? colors.primary : colors.surfaceSecondary,
                    borderRadius: borderRadius.full,
                  },
                ]}
              >
                <AppText
                  variant="labelSm"
                  color={isActive ? colors.textInverse : colors.textPrimary}
                >
                  {t(`grammar_mode_${item}` as const)}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppInput
          label={t('grammar_inputLabel')}
          placeholder={t('grammar_inputPlaceholder')}
          value={inputText}
          onChangeText={setInputText}
          multiline
          textAlignVertical="top"
          containerStyle={styles.inputWrap}
          inputStyle={styles.input}
        />

        <View
          style={[
            styles.helperCard,
            {
              backgroundColor: colors.surfaceSecondary,
              borderRadius: borderRadius.xl,
              padding: spacing[4],
            },
          ]}
        >
          <AppText variant="labelSm" color={colors.textSecondary}>
            {t('grammar_helperTitle')}
          </AppText>
          <AppText variant="bodySm" color={colors.textPrimary} style={styles.helperText}>
            {t('grammar_helperBody')}
          </AppText>
        </View>

        <View style={styles.actionsRow}>
          <Button
            label={t('grammar_checkAction')}
            onPress={handleCheckGrammar}
            isLoading={isChecking}
            disabled={!inputText.trim()}
            style={styles.primaryAction}
          />
        </View>
      </View>

      {isChecking ? (
        <View
          style={[
            styles.loadingCard,
            { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
          ]}
        >
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}

      {result ? (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <AppText variant="h6">{t('grammar_compareTitle')}</AppText>
          </View>

          <View style={styles.compareGrid}>
            <View
              style={[
                styles.compareCard,
                {
                  backgroundColor: colors.surface,
                  borderRadius: borderRadius.xl,
                  borderColor: colors.border,
                  padding: spacing[4],
                },
              ]}
            >
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('grammar_originalTitle')}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.compareText}>
                {result.originalText}
              </AppText>
            </View>

            <View
              style={[
                styles.compareCard,
                {
                  backgroundColor: colors.surface,
                  borderRadius: borderRadius.xl,
                  borderColor: colors.border,
                  padding: spacing[4],
                },
              ]}
            >
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('grammar_correctedTitle')}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.compareText}>
                {result.correctedText}
              </AppText>
            </View>
          </View>

          <View
            style={[
              styles.resultCard,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'],
                borderColor: colors.border,
                padding: spacing[5],
              },
            ]}
          >
            <AppText variant="labelSm" color={colors.textSecondary}>
              {t('grammar_summaryTitle')}
            </AppText>
            <AppText variant="h6" color={colors.textPrimary} style={styles.resultText}>
              {t('grammar_readyTitle')}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary}>
              {result.summary}
            </AppText>
          </View>

          <View style={styles.sectionHeader}>
            <AppText variant="h6">{t('grammar_issuesTitle')}</AppText>
          </View>

          {result.issues.length > 0 ? (
            result.issues.map(issue => (
              <View
                key={issue.id}
                style={[
                  styles.issueCard,
                  {
                    backgroundColor:
                      ISSUE_TONE_BY_CATEGORY[issue.category] === 'error'
                        ? colors.errorLight
                        : ISSUE_TONE_BY_CATEGORY[issue.category] === 'warning'
                          ? colors.warningLight
                          : colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
                <AppText variant="labelSm" color={colors.textSecondary}>
                  {t(`grammar_issueCategory_${issue.category}` as const)}
                </AppText>
                <AppText variant="label" color={colors.textPrimary}>
                  {issue.sourceText} -&gt; {issue.correctedText}
                </AppText>
                <AppText variant="bodySm" color={colors.textSecondary} style={styles.issueText}>
                  {issue.explanation}
                </AppText>
              </View>
            ))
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
                {t('grammar_noIssues')}
              </AppText>
            </View>
          )}

          <View style={styles.sectionHeader}>
            <AppText variant="h6">{t('grammar_rewritesTitle')}</AppText>
          </View>

          {result.rewrites.map(rewrite => (
            <View
              key={rewrite.mode}
              style={[
                styles.rewriteCard,
                {
                  backgroundColor: colors.surface,
                  borderRadius: borderRadius.xl,
                  borderColor: colors.border,
                  padding: spacing[4],
                },
              ]}
            >
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t(`grammar_rewrite_${rewrite.mode}` as const)}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.rewriteText}>
                {rewrite.text}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
});

GrammarCorrectionScreen.displayName = 'GrammarCorrectionScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(24),
    paddingTop: scale(12),
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    borderWidth: 1,
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(8),
    marginBottom: scale(18),
  } as TextStyle,
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
    marginBottom: scale(16),
  } as ViewStyle,
  modeChip: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  } as ViewStyle,
  inputWrap: {
    marginBottom: 0,
  } as ViewStyle,
  helperCard: {
    marginTop: scale(14),
  } as ViewStyle,
  helperText: {
    marginTop: scale(6),
  } as TextStyle,
  input: {
    minHeight: verticalScale(120),
  } as TextStyle,
  actionsRow: {
    marginTop: scale(16),
  } as ViewStyle,
  primaryAction: {
    width: '100%',
  } as ViewStyle,
  loadingCard: {
    marginTop: verticalScale(20),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: verticalScale(72),
  } as ViewStyle,
  sectionBlock: {
    marginTop: verticalScale(24),
  } as ViewStyle,
  compareGrid: {
    gap: scale(10),
    marginBottom: scale(12),
  } as ViewStyle,
  compareCard: {
    borderWidth: 1,
  } as ViewStyle,
  compareText: {
    marginTop: scale(8),
  } as TextStyle,
  resultCard: {
    borderWidth: 1,
  } as ViewStyle,
  resultText: {
    marginTop: scale(8),
    marginBottom: scale(8),
  } as TextStyle,
  sectionHeader: {
    marginTop: scale(18),
    marginBottom: scale(10),
  } as ViewStyle,
  issueCard: {
    borderWidth: 1,
    marginBottom: scale(10),
  } as ViewStyle,
  issueText: {
    marginTop: scale(8),
  } as TextStyle,
  rewriteCard: {
    borderWidth: 1,
    marginBottom: scale(10),
  } as ViewStyle,
  rewriteText: {
    marginTop: scale(8),
  } as TextStyle,
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
});

export default GrammarCorrectionScreen;
