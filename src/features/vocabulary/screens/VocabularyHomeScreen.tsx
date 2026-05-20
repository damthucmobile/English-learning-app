import React, { memo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
  type ListRenderItem,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppInput } from '@components/Input';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { AppHeader, BottomSheet, HeaderGlyph, Screen } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import VocabularyQuickCheckModal from '@features/vocabulary/components/VocabularyQuickCheckModal';
import { useTheme } from '@hooks/useTheme';
import { useI18n, type TranslationKey } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import SavedWordCard from '../components/SavedWordCard';
import { useVocabularyItemActions } from '../hooks/useVocabularyItemActions';
import { useVocabularyDashboard } from '../hooks/useVocabularyDashboard';
import type { ReviewQueueItem, TopicItem, VocabularyItem } from '../types';
import { getVocabularyReviewFlags } from '../utils/reviewStatus';

interface TopicChipProps {
  topic: TopicItem;
  selected: boolean;
  onPress?: (topicId: string) => void;
}

interface StatCardProps {
  label: string;
  value: string;
  tone: string;
}

interface ReviewCardProps {
  item: ReviewQueueItem;
  onAnswer: (vocabularyId: string, isCorrect: boolean) => void;
  onReview: (vocabularyId: string) => void;
  onPlayAudio: (audioUrl: string) => void;
  isAudioPlaying: boolean;
}

const TopicChip = ({ topic, selected, onPress }: TopicChipProps) => {
  const { borderRadius, colors, spacing } = useTheme();
  const containerStyle: ViewStyle = {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    marginBottom: spacing[2],
    backgroundColor: selected ? topic.color : colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: selected ? topic.color : colors.border,
  };
  const textColor = selected ? colors.textInverse : colors.textPrimary;

  if (!onPress) {
    return (
      <View style={containerStyle}>
        <AppText variant="labelSm" color={textColor}>
          {topic.name}
        </AppText>
      </View>
    );
  }

  return (
    <TouchableOpacity style={containerStyle} activeOpacity={0.85} onPress={() => onPress(topic.id)}>
      <AppText variant="labelSm" color={textColor}>
        {topic.name}
      </AppText>
    </TouchableOpacity>
  );
};

const StatCard = ({ label, value, tone }: StatCardProps) => {
  const { borderRadius, colors, spacing } = useTheme();
  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  };
  const valueStyle: TextStyle = {
    color: tone,
    marginBottom: spacing[1],
  };

  return (
    <View style={containerStyle}>
      <AppText variant="h4" style={valueStyle}>
        {value}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary}>
        {label}
      </AppText>
    </View>
  );
};

const ReviewCard = ({ item, onAnswer, onReview, onPlayAudio, isAudioPlaying }: ReviewCardProps) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { t } = useI18n();
  const containerStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  };
  const actionsStyle: ViewStyle = {
    flexDirection: 'row',
    marginTop: spacing[4],
    gap: spacing[3],
  };
  const metaStyle: TextStyle = {
    marginTop: spacing[2],
  };

  return (
    <View style={containerStyle}>
      <View style={styles.reviewHeaderRow}>
        <View style={styles.reviewHeaderContent}>
          <AppText variant="label" color={colors.textSecondary}>
            {t(`vocabulary_stage_${item.review.stage}`)}
          </AppText>
          <AppText variant="h5" style={metaStyle}>
            {item.vocabulary.word}
          </AppText>
          {item.vocabulary.phonetic ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={metaStyle}>
              {item.vocabulary.phonetic}
            </AppText>
          ) : null}
        </View>
        {item.vocabulary.audio ? (
          <TouchableOpacity
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={
              isAudioPlaying
                ? t('vocabulary_stopPronunciationAccessibility')
                : t('vocabulary_playPronunciationAccessibility')
            }
            onPress={() => onPlayAudio(item.vocabulary.audio)}
            style={[
              styles.reviewAudioButton,
              {
                backgroundColor: isAudioPlaying ? colors.primary : colors.surfaceSecondary,
                borderColor: isAudioPlaying ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name={isAudioPlaying ? 'volume-high' : 'volume-medium-outline'}
              size={18}
              color={isAudioPlaying ? colors.textInverse : colors.primary}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      <AppText variant="body" style={metaStyle}>
        {item.vocabulary.meanings[0]}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary} style={metaStyle}>
        {t('vocabulary_streakMastery', {
          streak: item.review.streak,
          mastery: item.review.masteryLevel,
        })}
      </AppText>
      <View style={actionsStyle}>
        <Button
          label={t('vocabulary_answerAgain')}
          variant="outline"
          size="sm"
          fullWidth
          onPress={() => onReview(item.vocabulary.id)}
          style={styles.flexButton}
        />
        <Button
          label={t('vocabulary_answerKnown')}
          size="sm"
          fullWidth
          onPress={() => onAnswer(item.vocabulary.id, true)}
          style={styles.flexButton}
        />
      </View>
    </View>
  );
};

const VocabularyHomeScreen = memo(() => {
  const { borderRadius, colors, spacing } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const [isQuickCheckVisible, setIsQuickCheckVisible] = useState(false);
  const {
    cancelSaveWord,
    confirmSaveWord,
    dashboard,
    error,
    activeAudioUrl,
    isAudioPlaying,
    isBusy,
    isRefreshing,
    isTopicPickerVisible,
    openAudio,
    playAudioUrl,
    preview,
    saveWord,
    searchTerm,
    searchWord,
    selectedTopicIds,
    setSearchTerm,
    submitReview,
    successMessage,
    toggleTopic,
    onRefresh,
  } = useVocabularyDashboard();
  const { deleteVocabulary, isSubmitting, markKnown, markUnknown } = useVocabularyItemActions({
    onRefresh,
  });

  const topicMap = new Map(dashboard.topics.map(topic => [topic.id, topic]));
  const openVocabularyDetail = (vocabularyId: string) => {
    navigation.navigate(APP_ROUTES.VOCABULARY_DETAIL, { vocabularyId });
  };

  const openSavedVocabularyLibrary = () => {
    navigation.navigate(APP_ROUTES.VOCABULARY_SAVED_LIST);
  };
  const recentSavedVocabulary = dashboard.vocabulary.slice(0, 6);
  const renderRecentSavedItem: ListRenderItem<VocabularyItem> = ({ item }) => {
    const reviewFlags = getVocabularyReviewFlags(dashboard.reviewStageByVocabularyId[item.id]);

    return (
      <SavedWordCard
        item={item}
        topicMap={topicMap}
        onPress={openVocabularyDetail}
        canMarkKnown={reviewFlags.canMarkKnown}
        canMarkUnknown={reviewFlags.canMarkUnknown}
        onMarkKnown={markKnown}
        onMarkUnknown={markUnknown}
        onDelete={deleteVocabulary}
        isActionDisabled={isSubmitting}
      />
    );
  };

  const sectionHeaderStyle: TextStyle = {
    marginBottom: spacing[3],
  };
  const bannerStyle: ViewStyle = {
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginTop: spacing[3],
    backgroundColor: error ? colors.errorLight : colors.successLight,
  };
  const statRowStyle: ViewStyle = {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[5],
  };
  const previewCardStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing[5],
  };
  const pronunciationButtonStyle: ViewStyle = {
    width: scale(42),
    height: scale(42),
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isAudioPlaying ? colors.primary : colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: isAudioPlaying ? colors.primary : colors.border,
  };
  const partOfSpeechKeyMap: Record<string, TranslationKey> = {
    verb: 'vocabulary_partOfSpeech_verb',
    noun: 'vocabulary_partOfSpeech_noun',
    adjective: 'vocabulary_partOfSpeech_adjective',
    adverb: 'vocabulary_partOfSpeech_adverb',
    pronoun: 'vocabulary_partOfSpeech_pronoun',
    preposition: 'vocabulary_partOfSpeech_preposition',
    conjunction: 'vocabulary_partOfSpeech_conjunction',
    interjection: 'vocabulary_partOfSpeech_interjection',
  };
  const partOfSpeechLabel = preview?.partOfSpeech
    ? t(partOfSpeechKeyMap[preview.partOfSpeech.toLowerCase()] ?? 'vocabulary_meanings')
    : '';

  return (
    <>
      <Screen
        scrollable
        style={[styles.screen, { backgroundColor: colors.background }]}
        header={
          <AppHeader
            title={t('vocabulary_headerTitle')}
            showBackButton
            actions={[
              {
                key: 'vocabulary-quick-check',
                icon: <HeaderGlyph name="flash-outline" />,
                accessibilityLabel: t('vocabulary_quickCheckAction'),
                onPress: () => setIsQuickCheckVisible(true),
              },
            ]}
          />
        }
        headerContainerStyle={styles.headerContainer}
        contentContainerStyle={styles.contentContainer}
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
        <View>
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroHeaderContent}>
              <AppText variant="h4" style={styles.heroTitle}>
                {t('vocabulary_heroTitle')}
              </AppText>
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.heroSubtitle}>
                {t('vocabulary_heroSubtitle')}
              </AppText>
            </View>
          </View>

          <View style={styles.searchRow}>
            <AppInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t('vocabulary_searchPlaceholder')}
              returnKeyType="search"
              onSubmitEditing={searchWord}
              containerStyle={styles.searchInputWrap}
              leftIcon={<Ionicons name="search-outline" size={18} color={colors.textSecondary} />}
              rightIcon={
                searchTerm.trim().length > 0 ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setSearchTerm('')}
                    accessibilityRole="button"
                    accessibilityLabel={t('common_close')}
                  >
                    <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                  </TouchableOpacity>
                ) : null
              }
            />
            <Button
              label={t('vocabulary_lookupWord')}
              onPress={searchWord}
              isLoading={isBusy}
              fullWidth
              style={styles.searchButton}
            />
          </View>

          <View
            style={[
              styles.heroHelperCard,
              {
                backgroundColor: colors.surfaceSecondary,
                borderRadius: borderRadius.xl,
              },
            ]}
          >
            <AppText variant="bodySm" color={colors.textPrimary}>
              {t('vocabulary_searchHelper')}
            </AppText>
          </View>

          {error || successMessage ? (
            <View style={bannerStyle}>
              <AppText variant="bodySm" color={error ? colors.error : colors.success}>
                {error ?? successMessage}
              </AppText>
            </View>
          ) : null}
        </View>

        {preview ? (
          <View style={previewCardStyle}>
            <AppText variant="labelSm" color={colors.primary}>
              {t('vocabulary_dictionaryPreview')}
            </AppText>
            <View style={styles.previewHeader}>
              <View style={styles.previewHeaderContent}>
                <AppText variant="h4">{preview.word}</AppText>
                {preview.summaryMeaning ? (
                  <AppText variant="h6" color={colors.primary} style={styles.summaryMeaningInline}>
                    {preview.summaryMeaning}
                  </AppText>
                ) : null}
                {preview.phonetic ? (
                  <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                    {[partOfSpeechLabel, preview.phonetic].filter(Boolean).join(' · ')}
                  </AppText>
                ) : partOfSpeechLabel ? (
                  <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                    {partOfSpeechLabel}
                  </AppText>
                ) : null}
              </View>

              {preview.audio ? (
                <TouchableOpacity
                  activeOpacity={0.82}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isAudioPlaying
                      ? t('vocabulary_stopPronunciationAccessibility')
                      : t('vocabulary_playPronunciationAccessibility')
                  }
                  onPress={openAudio}
                  style={pronunciationButtonStyle}
                >
                  <Ionicons
                    name={isAudioPlaying ? 'volume-high' : 'volume-medium-outline'}
                    size={22}
                    color={isAudioPlaying ? colors.textInverse : colors.primary}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
            <AppText variant="label" style={styles.previewSectionLabel}>
              {t('vocabulary_detailedMeanings')}
            </AppText>
            <View style={{ marginTop: spacing[4] }}>
              {preview.meanings.map((meaning, index) => (
                <AppText key={meaning} variant="body" style={styles.listItem}>
                  {index + 1}. {meaning}
                </AppText>
              ))}
            </View>

            {preview.examples.length > 0 ? (
              <>
                <AppText variant="label" style={sectionHeaderStyle}>
                  {t('vocabulary_examples')}
                </AppText>
                {preview.examples.map(example => (
                  <AppText
                    key={example}
                    variant="bodySm"
                    color={colors.textSecondary}
                    style={styles.listItem}
                  >
                    "{example}"
                  </AppText>
                ))}
              </>
            ) : null}

            {preview.synonyms.length > 0 ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                {t('vocabulary_synonyms', { items: preview.synonyms.join(', ') })}
              </AppText>
            ) : null}

            {preview.antonyms.length > 0 ? (
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
                {t('vocabulary_antonyms', { items: preview.antonyms.join(', ') })}
              </AppText>
            ) : null}

            <View style={styles.previewFooter}>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {t('vocabulary_saveHint')}
              </AppText>
              <Button label={t('vocabulary_saveWord')} onPress={saveWord} isLoading={isBusy} />
            </View>
          </View>
        ) : null}

        <View style={statRowStyle}>
          <StatCard
            label={t('vocabulary_savedWords')}
            value={String(dashboard.stats.totalSaved)}
            tone={colors.primary}
          />
          <StatCard
            label={t('vocabulary_dueToday')}
            value={String(dashboard.stats.dueToday)}
            tone={colors.warning}
          />
          <StatCard
            label={t('vocabulary_unremembered')}
            value={String(dashboard.stats.unremembered)}
            tone={colors.error}
          />
        </View>

        <View style={styles.section}>
          <AppText variant="h5" style={sectionHeaderStyle}>
            {t('vocabulary_reviewQueue')}
          </AppText>
          {dashboard.dueReviews.length > 0 ? (
            dashboard.dueReviews.map(item => (
              <ReviewCard
                key={item.review.id}
                item={item}
                onAnswer={submitReview}
                onReview={openVocabularyDetail}
                onPlayAudio={playAudioUrl}
                isAudioPlaying={activeAudioUrl === item.vocabulary.audio}
              />
            ))
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
              ]}
            >
              <AppText variant="body" align="center">
                {t('vocabulary_noReviews')}
              </AppText>
              <AppText
                variant="bodySm"
                align="center"
                color={colors.textSecondary}
                style={styles.metaSpacing}
              >
                {t('vocabulary_noReviewsHint')}
              </AppText>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderInline}>
            <View style={styles.sectionHeaderContent}>
              <AppText variant="h5" style={sectionHeaderStyle}>
                {t('vocabulary_recentlySaved')}
              </AppText>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={openSavedVocabularyLibrary}
              style={[styles.sectionAction]}
            >
              <AppText variant="labelSm" color={colors.primary}>
                {t('home_viewAll')}
              </AppText>
            </TouchableOpacity>
          </View>
          {dashboard.vocabulary.length > 0 ? (
            <FlatList
              data={recentSavedVocabulary}
              keyExtractor={item => item.id}
              renderItem={renderRecentSavedItem}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              removeClippedSubviews
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={3}
            />
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
              ]}
            >
              <AppText variant="body" align="center">
                {t('vocabulary_emptyVault')}
              </AppText>
              <AppText
                variant="bodySm"
                align="center"
                color={colors.textSecondary}
                style={styles.metaSpacing}
              >
                {t('vocabulary_emptyVaultHint')}
              </AppText>
            </View>
          )}
        </View>
      </Screen>

      <VocabularyQuickCheckModal
        visible={isQuickCheckVisible}
        onClose={() => setIsQuickCheckVisible(false)}
        vocabulary={dashboard.vocabulary}
        onMarkUnknown={markUnknown}
        isSubmitting={isSubmitting}
      />

      <BottomSheet
        visible={isTopicPickerVisible}
        onClose={cancelSaveWord}
        title={t('vocabulary_topicPickerTitle')}
        subtitle={t('vocabulary_topicPickerHint')}
        footer={
          <View style={styles.topicPickerActions}>
            <Button
              label={t('vocabulary_topicPickerCancel')}
              onPress={cancelSaveWord}
              variant="secondary"
              fullWidth
              style={styles.flexButton}
            />
            <Button
              label={t('vocabulary_topicPickerConfirm')}
              onPress={confirmSaveWord}
              isLoading={isBusy}
              fullWidth
              style={styles.flexButton}
            />
          </View>
        }
      >
        <View style={styles.topicRow}>
          {dashboard.topics.map(topic => (
            <TopicChip
              key={topic.id}
              topic={topic}
              selected={selectedTopicIds.includes(topic.id)}
              onPress={toggleTopic}
            />
          ))}
        </View>
      </BottomSheet>
    </>
  );
});

VocabularyHomeScreen.displayName = 'VocabularyHomeScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(32),
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(20),
  } as ViewStyle,
  heroTitle: {
    maxWidth: '92%',
  } as TextStyle,
  heroSubtitle: {
    marginTop: scale(6),
    lineHeight: scale(22),
  } as TextStyle,
  heroHelperCard: {
    marginTop: scale(14),
    paddingHorizontal: scale(14),
    paddingVertical: scale(12),
  } as ViewStyle,
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
  } as ViewStyle,
  heroHeaderContent: {
    flex: 1,
  } as ViewStyle,
  searchRow: {
    gap: scale(10),
    marginTop: scale(16),
  } as ViewStyle,
  searchInputWrap: {
    marginBottom: 0,
  } as ViewStyle,
  searchButton: {
    minHeight: scale(48),
  } as ViewStyle,
  flexButton: {
    flex: 1,
  } as ViewStyle,
  topicRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  } as ViewStyle,
  reviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
  } as ViewStyle,
  reviewHeaderContent: {
    flex: 1,
  } as ViewStyle,
  reviewAudioButton: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(18),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  } as ViewStyle,
  listItem: {
    marginBottom: scale(8),
  } as TextStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: scale(12),
  } as ViewStyle,
  previewHeaderContent: {
    flex: 1,
  } as ViewStyle,
  summaryMeaningInline: {
    marginTop: scale(8),
  } as TextStyle,
  previewSectionLabel: {
    marginTop: scale(18),
    marginBottom: scale(10),
  } as TextStyle,
  previewFooter: {
    marginTop: scale(20),
    gap: scale(12),
  } as ViewStyle,
  topicPickerActions: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: scale(20),
  } as ViewStyle,
  sectionHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(12),
  } as ViewStyle,
  sectionHeaderContent: {
    flex: 1,
  } as ViewStyle,
  sectionAction: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  } as ViewStyle,
  section: {
    marginTop: scale(24),
  } as ViewStyle,
  emptyCard: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(24),
  } as ViewStyle,
});

export default VocabularyHomeScreen;
