import React, { memo, useEffect, useState } from 'react';
import { StyleSheet, View, type TextStyle, type ViewStyle } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader, AppText, Button, Screen } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import { speakingSessionRepository } from '@features/speaking';
import type { SpeakingReviewPhrase } from '@features/speaking';
import { reviewActionRepository } from '../repository/ReviewActionRepository';

const SpeakingReviewScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const route = useRoute<RouteProp<AppStackParamList, 'SpeakingReview'>>();
  const [reviewPhrase, setReviewPhrase] = useState<SpeakingReviewPhrase | null>(null);

  useEffect(() => {
    speakingSessionRepository
      .getReviewPhraseById(route.params.reviewPhraseId)
      .then(setReviewPhrase)
      .catch(() => undefined);
  }, [route.params.reviewPhraseId]);

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader
          title={t('speaking_reviewTitle')}
          subtitle={t('speaking_reviewSubtitle')}
          showBackButton
        />
      }
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(24), padding: verticalScale(8) },
        bottom: { mode: 'comfortable', min: spacing[5], padding: spacing[5] },
      }}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: borderRadius['2xl'],
            borderColor: colors.border,
            padding: spacing[5],
            ...shadows.md,
          },
        ]}
      >
        <AppText variant="h4">{t('speaking_reviewTitle')}</AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.subtitleText}>
          {t('speaking_reviewSubtitle')}
        </AppText>

        {reviewPhrase ? (
          <>
            <AppText variant="labelSm" color={colors.textSecondary} style={styles.sectionLabel}>
              {reviewPhrase.scenarioTitle}
            </AppText>
            <AppText variant="h6" style={styles.phraseText}>
              {reviewPhrase.phrase}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaText}>
              {t('speaking_reviewOccurrenceMeta', { count: reviewPhrase.occurrenceCount })}
            </AppText>

            <View style={styles.actionRow}>
              <Button
                label={t('review_snoozeAction')}
                onPress={async () => {
                  await reviewActionRepository.snooze('speaking', reviewPhrase.id);
                  navigation.goBack();
                }}
                variant="secondary"
                style={styles.actionButton}
              />
              <Button
                label={t('speaking_reviewOpenSourceAction')}
                onPress={() =>
                  navigation.navigate(APP_ROUTES.SPEAKING_PRACTICE, {
                    selectedScenarioId: reviewPhrase.scenarioId,
                    selectedPhrase: reviewPhrase.phrase,
                  })
                }
                style={styles.actionButton}
              />
              <Button
                label={t('review_doneAction')}
                onPress={async () => {
                  await reviewActionRepository.markDone('speaking', reviewPhrase.id);
                  navigation.goBack();
                }}
                variant="secondary"
                style={styles.actionButton}
              />
            </View>
          </>
        ) : (
          <AppText variant="body" color={colors.textSecondary} style={styles.metaText}>
            {t('review_itemUnavailable')}
          </AppText>
        )}
      </View>
    </Screen>
  );
});

SpeakingReviewScreen.displayName = 'SpeakingReviewScreen';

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
  card: {
    borderWidth: 1,
  } as ViewStyle,
  subtitleText: {
    marginTop: scale(10),
  } as TextStyle,
  sectionLabel: {
    marginTop: scale(20),
  } as TextStyle,
  phraseText: {
    marginTop: scale(10),
  } as TextStyle,
  metaText: {
    marginTop: scale(12),
  } as TextStyle,
  actionRow: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: scale(20),
  } as ViewStyle,
  actionButton: {
    flex: 1,
  } as ViewStyle,
});

export default SpeakingReviewScreen;
