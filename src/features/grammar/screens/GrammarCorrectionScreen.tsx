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

const GrammarCorrectionScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { language, t } = useI18n();
  const [inputText, setInputText] = useState(
    'I go to school on foot every day and I very like my teacher',
  );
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
      header={
        <AppHeader title={t('grammar_title')} subtitle={t('grammar_subtitle')} showBackButton />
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
          {t('grammar_title')}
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
              {t('grammar_correctedTitle')}
            </AppText>
            <AppText variant="h6" color={colors.textPrimary} style={styles.resultText}>
              {result.correctedText}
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
                    backgroundColor: colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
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
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    borderWidth: 1,
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(10),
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
