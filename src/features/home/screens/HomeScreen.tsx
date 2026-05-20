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
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { APP_ROUTES, TAB_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList, TabParamList } from '@src/navigation/types';
import { Screen } from '@src/components';
import { vocabularyRepository } from '@features/vocabulary';
import type {
  ReviewQueueItem,
  TopicItem,
  VocabularyDashboardData,
  VocabularyItem,
} from '@features/vocabulary/types';
import { scale, verticalScale } from '@utils/scale';

const EMPTY_DASHBOARD: VocabularyDashboardData = {
  topics: [],
  vocabulary: [],
  dueReviews: [],
  reviewStageByVocabularyId: {},
  stats: {
    totalSaved: 0,
    dueToday: 0,
    mastered: 0,
    unremembered: 0,
    masteryPercent: 0,
    totalTopics: 0,
  },
};

interface StatCardProps {
  label: string;
  value: string;
  tone: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

interface InsightCardProps {
  title: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accentColor: string;
  backgroundColor: string;
}

interface TopicCourseCardProps {
  topic: TopicItem;
  wordCount: number;
  dueCount: number;
}

interface VocabularyPreviewCardProps {
  title: string;
  subtitle?: string;
  meta?: string;
  onPress: () => void;
}

const StatCard = ({ label, value, tone, icon }: StatCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.xl,
          borderColor: colors.border,
          padding: spacing[4],
        },
      ]}
    >
      <View style={[styles.statIconWrap, { backgroundColor: colors.surfaceSecondary }]}>
        <Ionicons name={icon} size={18} color={tone} />
      </View>
      <AppText variant="h4" style={{ color: tone, marginTop: spacing[3] }}>
        {value}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary} style={styles.statLabel}>
        {label}
      </AppText>
    </View>
  );
};

const InsightCard = ({ title, value, icon, accentColor, backgroundColor }: InsightCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <View
      style={[
        styles.insightCard,
        {
          backgroundColor,
          borderRadius: borderRadius.xl,
          padding: spacing[4],
        },
      ]}
    >
      <View style={styles.insightCardTopRow}>
        <View style={[styles.insightIconWrap, { backgroundColor: colors.surface }]}>
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>
        <AppText variant="labelSm" color={accentColor}>
          {title}
        </AppText>
      </View>
      <AppText variant="h5" color={colors.textPrimary} style={styles.insightValue}>
        {value}
      </AppText>
    </View>
  );
};

const TopicCourseCard = ({ topic, wordCount, dueCount }: TopicCourseCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();
  const { t } = useI18n();

  return (
    <View
      style={[
        styles.topicCard,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.xl,
          borderColor: colors.border,
          padding: spacing[4],
        },
      ]}
    >
      <View style={styles.topicCardTopRow}>
        <View style={styles.topicCardHeader}>
          <View style={[styles.topicColorDot, { backgroundColor: topic.color }]} />
          <AppText variant="label" color={colors.textPrimary} numberOfLines={1}>
            {topic.name}
          </AppText>
        </View>
        <View
          style={[
            styles.topicBadge,
            { backgroundColor: dueCount > 0 ? colors.warningLight : colors.successLight },
          ]}
        >
          <AppText variant="labelSm" color={dueCount > 0 ? colors.warning : colors.success}>
            {dueCount > 0 ? `${dueCount}` : 'OK'}
          </AppText>
        </View>
      </View>
      <View style={styles.topicMetaRow}>
        <View style={[styles.topicMetaPill, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons name="albums-outline" size={14} color={colors.textSecondary} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.topicMetaText}>
            {t('home_topicWords', { count: wordCount })}
          </AppText>
        </View>
        <View style={[styles.topicMetaPill, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons
            name={dueCount > 0 ? 'time-outline' : 'checkmark-circle-outline'}
            size={14}
            color={dueCount > 0 ? colors.warning : colors.success}
          />
          <AppText
            variant="caption"
            color={dueCount > 0 ? colors.warning : colors.textSecondary}
            style={styles.topicMetaText}
          >
            {dueCount > 0 ? t('home_topicDue', { count: dueCount }) : t('home_topicStable')}
          </AppText>
        </View>
      </View>
    </View>
  );
};

const VocabularyPreviewCard = ({ title, subtitle, meta, onPress }: VocabularyPreviewCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.previewCard,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.xl,
          borderColor: colors.border,
          padding: spacing[4],
        },
      ]}
    >
      <AppText variant="h6" color={colors.textPrimary}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.previewSubtitle}>
          {subtitle}
        </AppText>
      ) : null}
      {meta ? (
        <AppText variant="caption" color={colors.textSecondary} style={styles.previewMeta}>
          {meta}
        </AppText>
      ) : null}
    </TouchableOpacity>
  );
};

const HomeScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { language, locale, t } = useI18n();
  const tabNavigation = useNavigation<BottomTabNavigationProp<TabParamList>>();
  const stackNavigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [dashboard, setDashboard] = useState<VocabularyDashboardData>(EMPTY_DASHBOARD);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await vocabularyRepository.getDashboardData(language);
      setDashboard(data);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('home_errorLoad'));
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

  const openLearnTab = useCallback(() => {
    tabNavigation.navigate(TAB_ROUTES.LEARN_TAB);
  }, [tabNavigation]);

  const openReviewTab = useCallback(() => {
    tabNavigation.navigate(TAB_ROUTES.REVIEW_TAB);
  }, [tabNavigation]);

  const openVocabularyLibrary = useCallback(() => {
    stackNavigation.navigate(APP_ROUTES.VOCABULARY_HOME);
  }, [stackNavigation]);

  const openVocabularyDetail = useCallback(
    (vocabularyId: string) => {
      stackNavigation.navigate(APP_ROUTES.VOCABULARY_DETAIL, { vocabularyId });
    },
    [stackNavigation],
  );

  const topTopics = useMemo(() => dashboard.topics.slice(0, 4), [dashboard.topics]);
  const recentVocabulary = useMemo(() => dashboard.vocabulary.slice(0, 4), [dashboard.vocabulary]);
  const dueReviews = useMemo(() => dashboard.dueReviews.slice(0, 3), [dashboard.dueReviews]);
  const topicStats = useMemo(() => {
    return dashboard.topics.reduce<Record<string, { wordCount: number; dueCount: number }>>(
      (accumulator, topic) => {
        const wordCount = dashboard.vocabulary.filter(item =>
          item.topicIds.includes(topic.id),
        ).length;
        const dueCount = dashboard.dueReviews.filter(item =>
          item.vocabulary.topicIds.includes(topic.id),
        ).length;
        accumulator[topic.id] = { wordCount, dueCount };
        return accumulator;
      },
      {},
    );
  }, [dashboard.dueReviews, dashboard.topics, dashboard.vocabulary]);
  const masteryPercent = useMemo(
    () => Math.max(0, Math.min(100, dashboard.stats.masteryPercent)),
    [dashboard.stats.masteryPercent],
  );
  const bestReviewStreak = useMemo(
    () => dashboard.dueReviews.reduce((max, item) => Math.max(max, item.review.streak), 0),
    [dashboard.dueReviews],
  );
  const activeLearningCount = Math.max(
    dashboard.stats.totalSaved - dashboard.stats.mastered,
    dashboard.stats.dueToday,
  );

  const formatReviewDate = (item: ReviewQueueItem) => {
    if (!item.review.nextReviewAt) {
      return t('home_reviewNow');
    }

    return new Date(item.review.nextReviewAt).toLocaleDateString(locale);
  };

  const formatUpdatedAt = (item: VocabularyItem) =>
    new Date(item.updatedAt).toLocaleDateString(locale);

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
        <View style={[styles.heroGlowPrimary, { backgroundColor: colors.primaryLight }]} />
        <View style={[styles.heroGlowSecondary, { backgroundColor: colors.infoLight }]} />
        <AppText variant="h4" color={colors.textPrimary} style={styles.heroTitle}>
          {t('home_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('home_superSummary', {
            dueToday: dashboard.stats.dueToday,
            mastered: dashboard.stats.mastered,
          })}
        </AppText>

        <View style={styles.heroActions}>
          <Button label={t('home_exploreModules')} onPress={openLearnTab} />
          <Button
            label={t('home_startReview')}
            onPress={openReviewTab}
            variant="secondary"
            style={styles.heroSecondaryAction}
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

      <View style={styles.statsRow}>
        <StatCard
          label={t('home_dailyGoalLabel')}
          value={String(Math.max(10, dashboard.stats.dueToday || 10))}
          tone={colors.primary}
          icon="flash-outline"
        />
        <StatCard
          label={t('vocabulary_dueToday')}
          value={String(dashboard.stats.dueToday)}
          tone={colors.warning}
          icon="time-outline"
        />
        <StatCard
          label={t('vocabulary_savedWords')}
          value={String(dashboard.stats.totalSaved)}
          tone={colors.info}
          icon="library-outline"
        />
      </View>

      <View style={styles.sectionBlock}>
        <View
          style={[
            styles.sectionFrame,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'],
              borderColor: colors.border,
              padding: spacing[5],
            },
          ]}
        >
          <View style={styles.sectionHeaderInline}>
            <View style={styles.sectionHeaderContent}>
              <AppText variant="h6">{t('home_continueLearningTitle')}</AppText>
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionHint}>
                {t('home_continueLearningHint')}
              </AppText>
            </View>
          </View>

          <View style={styles.quickActionsRow}>
            <Button
              label={t('home_openLearn')}
              onPress={openLearnTab}
              variant="primary"
              style={styles.quickActionButton}
            />
            <Button
              label={t('home_openReview')}
              onPress={openReviewTab}
              variant="outline"
              style={styles.quickActionButton}
            />
          </View>
        </View>
      </View>

      <View style={styles.dashboardHighlights}>
        <View
          style={[
            styles.progressCard,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'],
              borderColor: colors.border,
              padding: spacing[5],
            },
          ]}
        >
          <View style={styles.progressCopyBlock}>
            <AppText variant="h5" color={colors.textPrimary} style={styles.progressTitle}>
              {t('home_masteryTitle')}
            </AppText>
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.progressHint}>
              {t('home_masteryCompact', {
                mastered: dashboard.stats.mastered,
                total: dashboard.stats.totalSaved,
              })}
            </AppText>
          </View>

          <View style={styles.progressRingWrap}>
            <View
              style={[
                styles.progressRingBase,
                {
                  borderColor: colors.surfaceSecondary,
                  backgroundColor: colors.background,
                },
              ]}
            >
              <View
                style={[
                  styles.progressRingOverlay,
                  {
                    borderColor: colors.primary,
                    borderRightColor: colors.transparent,
                    borderBottomColor: masteryPercent < 50 ? colors.transparent : colors.primary,
                    transform: [{ rotate: `${Math.max(8, masteryPercent * 3.6)}deg` }],
                  },
                ]}
              />
              <View
                style={[
                  styles.progressRingCenter,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <AppText variant="h5" color={colors.textPrimary} align="center">
                  {`${masteryPercent}%`}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center">
                  {t('home_masteryLabel')}
                </AppText>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.insightsColumn}>
          <InsightCard
            title={t('home_streakTitle')}
            value={
              bestReviewStreak > 0
                ? `${bestReviewStreak} ${t('home_streakUnit')}`
                : t('home_streakEmptyValue')
            }
            icon="flame-outline"
            accentColor={colors.warning}
            backgroundColor={colors.warningLight}
          />
          <InsightCard
            title={t('home_focusTitle')}
            value={`${activeLearningCount}`}
            icon="sparkles-outline"
            accentColor={colors.info}
            backgroundColor={colors.infoLight}
          />
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <View
          style={[
            styles.sectionFrame,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'],
              borderColor: colors.border,
              padding: spacing[5],
            },
          ]}
        >
          <View style={styles.sectionHeader}>
            <AppText variant="h6">{t('home_coursesTitle')}</AppText>
          </View>
          {topTopics.length > 0 ? (
            <View style={styles.topicGrid}>
              {topTopics.map(topic => (
                <TopicCourseCard
                  key={topic.id}
                  topic={topic}
                  wordCount={topicStats[topic.id]?.wordCount ?? 0}
                  dueCount={topicStats[topic.id]?.dueCount ?? 0}
                />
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
                {t('home_coursesEmpty')}
              </AppText>
            </View>
          )}
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderInline}>
          <View style={styles.sectionHeaderContent}>
            <AppText variant="h6">{t('home_dueTitle')}</AppText>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={openReviewTab}
            style={[
              styles.sectionAction,
              { backgroundColor: colors.primaryLight, borderRadius: borderRadius.full },
            ]}
          >
            <AppText variant="labelSm" color={colors.primary}>
              {t('home_viewAll')}
            </AppText>
          </TouchableOpacity>
        </View>
        {dueReviews.length > 0 ? (
          dueReviews.map(item => (
            <VocabularyPreviewCard
              key={item.review.id}
              title={item.vocabulary.word}
              subtitle={item.vocabulary.meanings[0]}
              meta={t('vocabulary_detail_reviewMeta', {
                stage: t(`vocabulary_stage_${item.review.stage}`),
                date: formatReviewDate(item),
              })}
              onPress={() => openVocabularyDetail(item.vocabulary.id)}
            />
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
              {t('vocabulary_noReviews')}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderInline}>
          <View style={styles.sectionHeaderContent}>
            <AppText variant="h6">{t('home_recentTitle')}</AppText>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={openVocabularyLibrary}
            style={[
              styles.sectionAction,
              { backgroundColor: colors.primaryLight, borderRadius: borderRadius.full },
            ]}
          >
            <AppText variant="labelSm" color={colors.primary}>
              {t('home_viewAll')}
            </AppText>
          </TouchableOpacity>
        </View>
        {recentVocabulary.length > 0 ? (
          recentVocabulary.map(item => (
            <VocabularyPreviewCard
              key={item.id}
              title={item.word}
              subtitle={item.meanings.slice(0, 2).join(' · ')}
              meta={t('vocabulary_updatedAt', { date: formatUpdatedAt(item) })}
              onPress={() => openVocabularyDetail(item.id)}
            />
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
              {t('vocabulary_emptyVault')}
            </AppText>
          </View>
        )}
      </View>
    </Screen>
  );
});

HomeScreen.displayName = 'HomeScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(24),
  } as ViewStyle,
  heroCard: {
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  } as ViewStyle,
  heroGlowPrimary: {
    position: 'absolute',
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    top: -scale(54),
    right: -scale(36),
    opacity: 0.85,
  } as ViewStyle,
  heroGlowSecondary: {
    position: 'absolute',
    width: scale(140),
    height: scale(140),
    borderRadius: scale(70),
    left: -scale(28),
    bottom: -scale(48),
    opacity: 0.7,
  } as ViewStyle,
  heroTitle: {
    maxWidth: '80%',
  } as TextStyle,
  heroSubtitle: {
    marginTop: scale(10),
    maxWidth: '88%',
  } as TextStyle,
  heroActions: {
    marginTop: scale(22),
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: scale(12),
  } as ViewStyle,
  heroSecondaryAction: {
    flex: 1,
  } as ViewStyle,
  banner: {
    marginTop: verticalScale(16),
    padding: scale(14),
  } as ViewStyle,
  statsRow: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: verticalScale(20),
  } as ViewStyle,
  dashboardHighlights: {
    marginTop: verticalScale(20),
    gap: scale(12),
  } as ViewStyle,
  progressCard: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(18),
  } as ViewStyle,
  progressCopyBlock: {
    flex: 1,
    minWidth: 0,
  } as ViewStyle,
  progressTitle: {
    marginTop: scale(8),
  } as TextStyle,
  progressHint: {
    marginTop: scale(8),
  } as TextStyle,
  progressRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  progressRingBase: {
    width: scale(104),
    height: scale(104),
    borderRadius: scale(52),
    borderWidth: scale(10),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  } as ViewStyle,
  progressRingOverlay: {
    position: 'absolute',
    width: scale(104),
    height: scale(104),
    borderRadius: scale(52),
    borderWidth: scale(10),
  } as ViewStyle,
  progressRingCenter: {
    width: scale(72),
    height: scale(72),
    borderRadius: scale(36),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(8),
  } as ViewStyle,
  insightsColumn: {
    gap: scale(12),
  } as ViewStyle,
  insightCard: {
    minHeight: verticalScale(110),
  } as ViewStyle,
  insightCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  } as ViewStyle,
  insightIconWrap: {
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  insightValue: {
    marginTop: scale(14),
  } as TextStyle,
  statCard: {
    flex: 1,
    borderWidth: 1,
  } as ViewStyle,
  statIconWrap: {
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  statLabel: {
    marginTop: scale(4),
  } as TextStyle,
  sectionBlock: {
    marginTop: verticalScale(24),
  } as ViewStyle,
  sectionFrame: {
    borderWidth: 1,
  } as ViewStyle,
  sectionHeader: {
    marginBottom: scale(12),
  } as ViewStyle,
  sectionHeaderInline: {
    marginBottom: scale(12),
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
    flexWrap: 'wrap',
  } as ViewStyle,
  sectionHeaderContent: {
    flex: 1,
    minWidth: 0,
  } as ViewStyle,
  sectionHint: {
    marginTop: scale(6),
  } as TextStyle,
  sectionAction: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
    alignSelf: 'flex-start',
  } as ViewStyle,
  quickActionsRow: {
    flexDirection: 'row',
    gap: scale(12),
  } as ViewStyle,
  quickActionButton: {
    flex: 1,
  } as ViewStyle,
  topicGrid: {
    gap: scale(12),
  } as ViewStyle,
  topicCard: {
    borderWidth: 1,
  } as ViewStyle,
  topicCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(10),
  } as ViewStyle,
  topicCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    flex: 1,
  } as ViewStyle,
  topicColorDot: {
    width: scale(12),
    height: scale(12),
    borderRadius: scale(6),
  } as ViewStyle,
  topicBadge: {
    minWidth: scale(34),
    height: scale(28),
    paddingHorizontal: scale(8),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: scale(14),
  } as ViewStyle,
  topicMetaRow: {
    flexDirection: 'row',
    gap: scale(8),
    marginTop: scale(14),
    flexWrap: 'wrap',
  } as ViewStyle,
  topicMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(10),
    paddingVertical: scale(7),
    borderRadius: scale(999),
  } as ViewStyle,
  topicMetaText: {
    marginLeft: scale(6),
  } as TextStyle,
  previewCard: {
    borderWidth: 1,
    marginBottom: scale(12),
  } as ViewStyle,
  previewSubtitle: {
    marginTop: scale(6),
  } as TextStyle,
  previewMeta: {
    marginTop: scale(10),
  } as TextStyle,
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
});

export default HomeScreen;
