import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  TouchableOpacity,
  View,
  type ListRenderItem,
  type TextInput,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppHeader, AppInput, AppText, Loader, Screen } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackScreenProps } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import SavedWordCard from '../components/SavedWordCard';
import { useSavedVocabularyLibrary } from '../hooks/useSavedVocabularyLibrary';
import { useVocabularyItemActions } from '../hooks/useVocabularyItemActions';
import type { TopicItem, VocabularyItem } from '../types';
import { getVocabularyReviewFlags } from '../utils/reviewStatus';

type Props = AppStackScreenProps<typeof APP_ROUTES.VOCABULARY_SEARCH>;

interface SearchEmptyState {
  message: string;
  hint?: string;
  tone: 'default' | 'error';
}

const SEARCH_SEPARATOR_PATTERN = /[\s/\\.,;:(){}"'`~!@#$%^&*+=?|_-]+/g;

const normalizeSearchValue = (value: string, locale: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLocaleLowerCase(locale)
    .replace(SEARCH_SEPARATOR_PATTERN, '')
    .trim();

const buildSearchIndex = (item: VocabularyItem, topicMap: Map<string, TopicItem>, locale: string) =>
  normalizeSearchValue(
    [
      item.word,
      item.phonetic,
      ...item.meanings,
      ...item.examples,
      ...item.synonyms,
      ...item.antonyms,
      ...item.topicIds.map(topicId => topicMap.get(topicId)?.name ?? ''),
    ].join(' '),
    locale,
  );

const VocabularySearchScreen = ({ navigation }: Props) => {
  const { colors, borderRadius } = useTheme();
  const { locale, t } = useI18n();
  const inputRef = useRef<TextInput>(null);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = useMemo(
    () => normalizeSearchValue(deferredQuery, locale),
    [deferredQuery, locale],
  );
  const { dashboard, error, isLoading, isRefreshing, onRefresh } = useSavedVocabularyLibrary();
  const { deleteVocabulary, isSubmitting, markKnown, markUnknown } = useVocabularyItemActions({
    onRefresh,
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const topicMap = useMemo(
    () => new Map(dashboard.topics.map(topic => [topic.id, topic])),
    [dashboard.topics],
  );
  const filteredVocabulary = useMemo(() => {
    if (!normalizedQuery) {
      return dashboard.vocabulary;
    }

    return dashboard.vocabulary.filter(item =>
      buildSearchIndex(item, topicMap, locale).includes(normalizedQuery),
    );
  }, [dashboard.vocabulary, locale, normalizedQuery, topicMap]);

  const openVocabularyDetail = useCallback(
    (vocabularyId: string) => {
      navigation.navigate(APP_ROUTES.VOCABULARY_DETAIL, { vocabularyId });
    },
    [navigation],
  );

  const renderItem: ListRenderItem<VocabularyItem> = useCallback(
    ({ item }) => {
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
    },
    [
      dashboard.reviewStageByVocabularyId,
      deleteVocabulary,
      isSubmitting,
      markKnown,
      markUnknown,
      openVocabularyDetail,
      topicMap,
    ],
  );

  const emptyState = useMemo<SearchEmptyState>(() => {
    if (error) {
      return {
        message: error,
        hint: undefined,
        tone: 'error',
      };
    }

    if (!normalizedQuery) {
      return {
        message: t('vocabulary_searchSavedIdleTitle'),
        hint: t('vocabulary_searchSavedIdleHint'),
        tone: 'default',
      };
    }

    return {
      message: t('vocabulary_searchSavedEmptyTitle'),
      hint: t('vocabulary_searchSavedEmptyHint', { query: deferredQuery.trim() }),
      tone: 'default',
    };
  }, [deferredQuery, error, normalizedQuery, t]);

  return (
    <Screen
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={<AppHeader title={t('vocabulary_searchSavedTitle')} showBackButton />}
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.screenContent}
      contentInsets={{ bottom: { mode: 'safe', min: verticalScale(16) } }}
    >
      <View style={styles.searchBoxContainer}>
        <AppInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          placeholder={t('vocabulary_searchSavedPlaceholder')}
          containerStyle={styles.searchInput}
          leftIcon={<Ionicons name="search-outline" size={18} color={colors.textSecondary} />}
          rightIcon={
            query.trim().length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setQuery('')}
                accessibilityRole="button"
                accessibilityLabel={t('common_close')}
              >
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            ) : null
          }
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Loader inline />
        </View>
      ) : (
        <FlatList
          data={error ? [] : filteredVocabulary}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            (error || filteredVocabulary.length === 0) && styles.listEmptyContent,
          ]}
          onRefresh={onRefresh}
          refreshing={isRefreshing}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor:
                    emptyState.tone === 'error' ? colors.errorLight : colors.surfaceSecondary,
                  borderRadius: borderRadius.xl,
                },
              ]}
            >
              <AppText
                variant="body"
                align="center"
                color={emptyState.tone === 'error' ? colors.error : colors.textPrimary}
              >
                {emptyState.message}
              </AppText>
              {emptyState.hint ? (
                <AppText
                  variant="bodySm"
                  align="center"
                  color={emptyState.tone === 'error' ? colors.error : colors.textSecondary}
                  style={styles.emptyHint}
                >
                  {emptyState.hint}
                </AppText>
              ) : null}
            </View>
          }
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  } as ViewStyle,
  headerContainer: {
    paddingHorizontal: scale(20),
  } as ViewStyle,
  screenContent: {
    flex: 1,
  } as ViewStyle,
  searchBoxContainer: {
    paddingHorizontal: scale(20),
    paddingBottom: verticalScale(12),
  } as ViewStyle,
  searchInput: {
    marginBottom: 0,
  } as ViewStyle,
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  listContent: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(12),
    paddingBottom: verticalScale(32),
  } as ViewStyle,
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  } as ViewStyle,
  emptyCard: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(24),
  } as ViewStyle,
  emptyHint: {
    marginTop: verticalScale(8),
  } as TextStyle,
});

export default VocabularySearchScreen;
