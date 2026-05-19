import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppText, Button, Screen } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { reviewRepository } from '@features/review';
import type { ReviewDashboardData, ReviewItem } from '@features/review';
import { scale, verticalScale } from '@utils/scale';

const EMPTY_DASHBOARD: ReviewDashboardData = {
  dueItems: [],
  stats: {
    totalItems: 0,
    dueToday: 0,
    bestStreak: 0,
  },
};

interface MetricCardProps {
  title: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  tone: string;
}

const MetricCard = ({ title, value, icon, tone }: MetricCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <View
      style={[
        styles.metricCard,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.xl,
          borderColor: colors.border,
          padding: spacing[4],
        },
      ]}
    >
      <View style={[styles.metricIconWrap, { backgroundColor: colors.surfaceSecondary }]}>
        <Ionicons name={icon} size={18} color={tone} />
      </View>
      <AppText variant="h4" style={[styles.metricValue, { color: tone }]}>
        {value}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary}>
        {title}
      </AppText>
    </View>
  );
};

const ReviewCenterScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { language, locale, t } = useI18n();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [dashboard, setDashboard] = useState<ReviewDashboardData>(EMPTY_DASHBOARD);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await reviewRepository.getDashboardData(language);
      setDashboard(data);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('review_errorLoad'));
    }
  }, [language, t]);

  useEffect(() => {
    loadDashboard().catch(() => undefined);
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard().catch(() => undefined);
    }, [loadDashboard]),
  );

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadDashboard();
    setIsRefreshing(false);
  }, [loadDashboard]);

  const dueReviews = useMemo(() => dashboard.dueItems.slice(0, 5), [dashboard.dueItems]);
  const nextReview = dueReviews[0];

  const openReviewItem = useCallback(
    (item: ReviewItem) => {
      if (item.sourceType === 'vocabulary') {
        navigation.navigate(APP_ROUTES.VOCABULARY_DETAIL, {
          vocabularyId: item.sourceId,
        });
        return;
      }

      if (item.sourceType === 'ipa') {
        navigation.navigate(APP_ROUTES.IPA_TRAINER, {
          selectedUnitId: item.sourceId,
        });
        return;
      }

      if (item.sourceType === 'subtitle') {
        navigation.navigate(APP_ROUTES.SUBTITLE_REVIEW, {
          savedSentenceId: item.sourceId,
        });
        return;
      }

      if (item.sourceType === 'speaking') {
        navigation.navigate(APP_ROUTES.SPEAKING_REVIEW, {
          reviewPhraseId: item.sourceId,
        });
      }
    },
    [navigation],
  );

  const formatReviewDate = useCallback(
    (item: ReviewItem) => {
      if (!item.dueAt) {
        return t('review_now');
      }

      return new Date(item.dueAt).toLocaleDateString(locale);
    },
    [locale, t],
  );

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(24), padding: verticalScale(8) },
        bottom: { mode: 'tab-bar', min: spacing[5], padding: spacing[5] },
      }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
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
          {t('review_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('review_subtitle', { dueToday: dashboard.stats.dueToday })}
        </AppText>
        <View style={styles.heroActions}>
          <Button
            label={t('review_startSession')}
            onPress={() =>
              nextReview
                ? openReviewItem(nextReview)
                : navigation.navigate(APP_ROUTES.VOCABULARY_HOME)
            }
            style={styles.heroActionButton}
          />
          <Button
            label={t('review_openLibrary')}
            onPress={() => navigation.navigate(APP_ROUTES.VOCABULARY_HOME)}
            variant="secondary"
            style={styles.heroActionButton}
          />
        </View>
      </View>

      {error ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.errorLight, borderRadius: borderRadius.lg },
          ]}
        >
          <AppText variant="bodySm" color={colors.error}>
            {error}
          </AppText>
        </View>
      ) : null}

      <View style={styles.metricsRow}>
        <MetricCard
          title={t('review_dueTodayLabel')}
          value={String(dashboard.stats.dueToday)}
          icon="time-outline"
          tone={colors.warning}
        />
        <MetricCard
          title={t('review_savedCardsLabel')}
          value={String(dashboard.stats.totalItems)}
          icon="albums-outline"
          tone={colors.primary}
        />
        <MetricCard
          title={t('review_streakLabel')}
          value={String(dashboard.stats.bestStreak)}
          icon="flame-outline"
          tone={colors.info}
        />
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('review_queueTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('review_queueHint')}
          </AppText>
        </View>

        {dueReviews.length > 0 ? (
          dueReviews.map((item: ReviewItem) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.88}
              onPress={() => openReviewItem(item)}
              style={[
                styles.reviewCard,
                {
                  backgroundColor: colors.surface,
                  borderRadius: borderRadius.xl,
                  borderColor: colors.border,
                  padding: spacing[4],
                },
              ]}
            >
              <View style={styles.reviewCardTopRow}>
                <AppText variant="h6" color={colors.textPrimary}>
                  {item.title}
                </AppText>
                <View style={[styles.reviewStagePill, { backgroundColor: colors.primaryLight }]}>
                  <AppText variant="labelSm" color={colors.primary}>
                    {t(`vocabulary_stage_${item.stage}` as const)}
                  </AppText>
                </View>
              </View>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t(`review_source_${item.sourceType}` as const)}
              </AppText>
              <AppText
                variant="bodySm"
                color={colors.textSecondary}
                style={styles.reviewCardSubtitle}
              >
                {item.subtitle}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={styles.reviewCardMeta}>
                {t('review_dueMeta', { date: formatReviewDate(item) })}
              </AppText>
            </TouchableOpacity>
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
              {t('review_emptyQueue')}
            </AppText>
          </View>
        )}
      </View>
    </Screen>
  );
});

ReviewCenterScreen.displayName = 'ReviewCenterScreen';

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
  heroActions: {
    marginTop: scale(20),
    flexDirection: 'row',
    gap: scale(12),
  } as ViewStyle,
  heroActionButton: {
    flex: 1,
  } as ViewStyle,
  banner: {
    marginTop: verticalScale(16),
    padding: scale(14),
  } as ViewStyle,
  metricsRow: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: verticalScale(20),
  } as ViewStyle,
  metricCard: {
    flex: 1,
    borderWidth: 1,
  } as ViewStyle,
  metricIconWrap: {
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  metricValue: {
    marginTop: scale(12),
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
  reviewCard: {
    borderWidth: 1,
    marginBottom: scale(12),
  } as ViewStyle,
  reviewCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(10),
  } as ViewStyle,
  reviewStagePill: {
    paddingHorizontal: scale(10),
    paddingVertical: scale(6),
    borderRadius: scale(999),
  } as ViewStyle,
  reviewCardSubtitle: {
    marginTop: scale(6),
  } as TextStyle,
  reviewCardMeta: {
    marginTop: scale(10),
  } as TextStyle,
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
});

export default ReviewCenterScreen;
