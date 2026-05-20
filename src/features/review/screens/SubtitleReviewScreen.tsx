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
import { subtitleRepository } from '@features/subtitle';
import type { SavedSentenceWithContext } from '@features/subtitle';
import { reviewActionRepository } from '../repository/ReviewActionRepository';

const SubtitleReviewScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const route = useRoute<RouteProp<AppStackParamList, 'SubtitleReview'>>();
  const [sentence, setSentence] = useState<SavedSentenceWithContext | null>(null);

  useEffect(() => {
    subtitleRepository
      .getSavedSentenceById(route.params.savedSentenceId)
      .then(setSentence)
      .catch(() => undefined);
  }, [route.params.savedSentenceId]);

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader
          title={t('subtitle_reviewTitle')}
          subtitle={t('subtitle_reviewSubtitle')}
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
        <AppText variant="h4">{t('subtitle_reviewTitle')}</AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.subtitleText}>
          {t('subtitle_reviewSubtitle')}
        </AppText>

        {sentence ? (
          <>
            <AppText variant="labelSm" color={colors.textSecondary} style={styles.sectionLabel}>
              {sentence.mediaTitle}
            </AppText>
            <AppText variant="h6" style={styles.sentenceText}>
              {sentence.text}
            </AppText>
            {sentence.translation ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.translationText}>
                {sentence.translation}
              </AppText>
            ) : null}
            {sentence.keywords.length > 0 ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaText}>
                {sentence.keywords.join(' · ')}
              </AppText>
            ) : null}
            {sentence.grammarNote ? (
              <AppText variant="bodySm" color={colors.textPrimary} style={styles.metaText}>
                {sentence.grammarNote}
              </AppText>
            ) : null}

            <View style={styles.actionRow}>
              <Button
                label={t('review_snoozeAction')}
                onPress={async () => {
                  await reviewActionRepository.snooze('subtitle', sentence.id);
                  navigation.goBack();
                }}
                variant="secondary"
                style={styles.actionButton}
              />
              <Button
                label={t('subtitle_reviewOpenSourceAction')}
                onPress={() =>
                  navigation.navigate(APP_ROUTES.SUBTITLE_BILINGUAL, {
                    mediaId: sentence.mediaId,
                    selectedSubtitleId: sentence.subtitleId,
                  })
                }
                style={styles.actionButton}
              />
              <Button
                label={t('review_doneAction')}
                onPress={async () => {
                  await reviewActionRepository.markDone('subtitle', sentence.id);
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

SubtitleReviewScreen.displayName = 'SubtitleReviewScreen';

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
  sentenceText: {
    marginTop: scale(10),
  } as TextStyle,
  translationText: {
    marginTop: scale(8),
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

export default SubtitleReviewScreen;
