import React, { memo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AppInput } from '@components/Input';
import { Button } from '@components/Button';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { scale, verticalScale } from '@utils/scale';
import { STAGE_LABELS } from '../constants';
import { useVocabularyDashboard } from '../hooks/useVocabularyDashboard';
import type { ReviewQueueItem, TopicItem, VocabularyItem } from '../types';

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
}

interface SavedWordCardProps {
  item: VocabularyItem;
  topicMap: Map<string, TopicItem>;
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

const ReviewCard = ({ item, onAnswer }: ReviewCardProps) => {
  const { borderRadius, colors, spacing } = useTheme();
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
      <AppText variant="label" color={colors.textSecondary}>
        {STAGE_LABELS[item.review.stage]}
      </AppText>
      <AppText variant="h5" style={metaStyle}>
        {item.vocabulary.word}
      </AppText>
      {item.vocabulary.phonetic ? (
        <AppText variant="bodySm" color={colors.textSecondary} style={metaStyle}>
          {item.vocabulary.phonetic}
        </AppText>
      ) : null}
      <AppText variant="body" style={metaStyle}>
        {item.vocabulary.meanings[0]}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary} style={metaStyle}>
        Streak {item.review.streak} · Mastery {item.review.masteryLevel}%
      </AppText>
      <View style={actionsStyle}>
        <Button
          label="Again"
          variant="outline"
          size="sm"
          fullWidth
          onPress={() => onAnswer(item.vocabulary.id, false)}
          style={styles.flexButton}
        />
        <Button
          label="I knew it"
          size="sm"
          fullWidth
          onPress={() => onAnswer(item.vocabulary.id, true)}
          style={styles.flexButton}
        />
      </View>
    </View>
  );
};

const SavedWordCard = ({ item, topicMap }: SavedWordCardProps) => {
  const { borderRadius, colors, spacing } = useTheme();
  const containerStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  };
  const tags = item.topicIds
    .map(topicId => topicMap.get(topicId))
    .filter((topic): topic is TopicItem => Boolean(topic));
  const updatedLabel = new Date(item.updatedAt).toLocaleDateString();

  return (
    <View style={containerStyle}>
      <AppText variant="h6">{item.word}</AppText>
      {item.phonetic ? (
        <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
          {item.phonetic}
        </AppText>
      ) : null}
      <AppText variant="body" style={styles.metaSpacing}>
        {item.meanings.slice(0, 2).join(' · ')}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} style={styles.metaSpacing}>
        Updated {updatedLabel}
      </AppText>
      <View style={styles.topicRow}>
        {tags.map(topic => (
          <TopicChip key={topic.id} topic={topic} selected={true} />
        ))}
      </View>
    </View>
  );
};

const VocabularyHomeScreen = memo(() => {
  const { borderRadius, colors, spacing } = useTheme();
  const {
    dashboard,
    error,
    isBusy,
    isRefreshing,
    openAudio,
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

  const topicMap = new Map(dashboard.topics.map(topic => [topic.id, topic]));

  const heroStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing[5],
    borderWidth: 1,
    borderColor: colors.border,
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

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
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
      <View style={heroStyle}>
        <AppText variant="h3">Build your vocabulary every day</AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          Search a word, preview clean dictionary data, assign topics, and automatically schedule
          spaced repetition reviews.
        </AppText>

        <AppInput
          label="Search vocabulary"
          value={searchTerm}
          onChangeText={setSearchTerm}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Type an English word"
          returnKeyType="search"
          onSubmitEditing={searchWord}
        />

        <View style={styles.actionRow}>
          <Button
            label="Lookup word"
            onPress={searchWord}
            isLoading={isBusy}
            style={styles.flexButton}
          />
          <Button
            label="Refresh"
            variant="secondary"
            onPress={onRefresh}
            style={styles.flexButton}
          />
        </View>

        {error || successMessage ? (
          <View style={bannerStyle}>
            <AppText variant="bodySm" color={error ? colors.error : colors.success}>
              {error ?? successMessage}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={statRowStyle}>
        <StatCard
          label="Saved words"
          value={String(dashboard.stats.totalSaved)}
          tone={colors.primary}
        />
        <StatCard
          label="Due today"
          value={String(dashboard.stats.dueToday)}
          tone={colors.warning}
        />
        <StatCard label="Mastered" value={String(dashboard.stats.mastered)} tone={colors.success} />
      </View>

      {preview ? (
        <View style={previewCardStyle}>
          <AppText variant="label" color={colors.textSecondary}>
            Dictionary preview
          </AppText>
          <AppText variant="h4" style={styles.metaSpacing}>
            {preview.word}
          </AppText>
          {preview.phonetic ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              {preview.phonetic}
            </AppText>
          ) : null}

          {preview.audio ? (
            <Button label="Open pronunciation" variant="ghost" size="sm" onPress={openAudio} />
          ) : null}

          <AppText variant="label" style={sectionHeaderStyle}>
            Assign topics
          </AppText>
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

          <AppText variant="label" style={sectionHeaderStyle}>
            Meanings
          </AppText>
          {preview.meanings.map(meaning => (
            <AppText key={meaning} variant="body" style={styles.listItem}>
              • {meaning}
            </AppText>
          ))}

          {preview.examples.length > 0 ? (
            <>
              <AppText variant="label" style={sectionHeaderStyle}>
                Examples
              </AppText>
              {preview.examples.map(example => (
                <AppText
                  key={example}
                  variant="bodySm"
                  color={colors.textSecondary}
                  style={styles.listItem}
                >
                  “{example}”
                </AppText>
              ))}
            </>
          ) : null}

          {preview.synonyms.length > 0 ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              Synonyms: {preview.synonyms.join(', ')}
            </AppText>
          ) : null}

          {preview.antonyms.length > 0 ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              Antonyms: {preview.antonyms.join(', ')}
            </AppText>
          ) : null}

          <View style={styles.previewFooter}>
            <AppText variant="bodySm" color={colors.textSecondary}>
              Saving will persist this word locally and create a review plan: Day 0, +1, +3, +7,
              +14.
            </AppText>
            <Button label="Save vocabulary" onPress={saveWord} isLoading={isBusy} />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <AppText variant="h5" style={sectionHeaderStyle}>
          Review queue
        </AppText>
        {dashboard.dueReviews.length > 0 ? (
          dashboard.dueReviews.map(item => (
            <ReviewCard key={item.review.id} item={item} onAnswer={submitReview} />
          ))
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
            ]}
          >
            <AppText variant="body" align="center">
              No reviews due right now.
            </AppText>
            <AppText
              variant="bodySm"
              align="center"
              color={colors.textSecondary}
              style={styles.metaSpacing}
            >
              Save a word and the first review appears immediately.
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <AppText variant="h5" style={sectionHeaderStyle}>
          Topic library
        </AppText>
        <View style={styles.topicRow}>
          {dashboard.topics.map(topic => (
            <TopicChip key={topic.id} topic={topic} selected={false} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <AppText variant="h5" style={sectionHeaderStyle}>
          Recently saved
        </AppText>
        {dashboard.vocabulary.length > 0 ? (
          dashboard.vocabulary
            .slice(0, 6)
            .map(item => <SavedWordCard key={item.id} item={item} topicMap={topicMap} />)
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.xl },
            ]}
          >
            <AppText variant="body" align="center">
              Your vocabulary vault is empty.
            </AppText>
            <AppText
              variant="bodySm"
              align="center"
              color={colors.textSecondary}
              style={styles.metaSpacing}
            >
              Start with a lookup above to seed your first words.
            </AppText>
          </View>
        )}
      </View>
    </ScrollView>
  );
});

VocabularyHomeScreen.displayName = 'VocabularyHomeScreen';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  contentContainer: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(56),
    paddingBottom: verticalScale(32),
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(8),
    marginBottom: scale(20),
  } as TextStyle,
  actionRow: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: scale(4),
  } as ViewStyle,
  flexButton: {
    flex: 1,
  } as ViewStyle,
  topicRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  } as ViewStyle,
  listItem: {
    marginBottom: scale(8),
  } as TextStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
  previewFooter: {
    marginTop: scale(20),
    gap: scale(12),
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
