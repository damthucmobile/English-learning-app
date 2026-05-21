import React, { createContext, useCallback, useContext, useMemo } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
  type ListRenderItem,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { AppHeader, AppText, HeaderGlyph, Loader, Screen, TopTabBar } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList, AppStackScreenProps } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import SavedWordCard from '../components/SavedWordCard';
import { useSavedVocabularyLibrary } from '../hooks/useSavedVocabularyLibrary';
import { useVocabularyItemActions } from '../hooks/useVocabularyItemActions';
import type { ReviewStage, TopicItem, VocabularyItem } from '../types';
import { getVocabularyReviewFlags } from '../utils/reviewStatus';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

const ALL_TOPICS_ID = 'all-topics';
const TopicTabs = createMaterialTopTabNavigator();

type Props = AppStackScreenProps<typeof APP_ROUTES.VOCABULARY_SAVED_LIST>;

interface TopicTabRoute {
  key: string;
  title: string;
}

interface SavedVocabularyTabsContextValue {
  vocabularyByTopic: Map<string, VocabularyItem[]>;
  reviewStageByVocabularyId: Record<string, ReviewStage>;
  topicMap: Map<string, TopicItem>;
  isRefreshing: boolean;
  onRefresh: () => void;
  onPressItem: (vocabularyId: string) => void;
  onMarkKnown: (item: VocabularyItem) => Promise<void>;
  onMarkUnknown: (item: VocabularyItem) => Promise<void>;
  onDelete: (item: VocabularyItem) => void;
  isActionDisabled: boolean;
  emptyMessage: string;
  emptyHint: string;
  filteredEmptyMessage: string;
  filteredEmptyHint: string;
}

const SavedVocabularyTabsContext = createContext<SavedVocabularyTabsContextValue | null>(null);

interface SavedVocabularyListProps {
  vocabulary: VocabularyItem[];
  reviewStageByVocabularyId: Record<string, ReviewStage>;
  topicMap: Map<string, TopicItem>;
  emptyMessage: string;
  emptyHint: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onPressItem: (vocabularyId: string) => void;
  onMarkKnown: (item: VocabularyItem) => Promise<void>;
  onMarkUnknown: (item: VocabularyItem) => Promise<void>;
  onDelete: (item: VocabularyItem) => void;
  isActionDisabled: boolean;
}

interface SavedVocabularyStateCardProps {
  message: string;
  tone?: 'default' | 'error';
  hint?: string;
}

const SavedVocabularyStateCard = ({
  message,
  tone = 'default',
  hint,
}: SavedVocabularyStateCardProps) => {
  const { borderRadius, colors } = useTheme();

  return (
    <View
      style={[
        styles.stateCard,
        {
          backgroundColor: tone === 'error' ? colors.errorLight : colors.surfaceSecondary,
          borderRadius: borderRadius.xl,
        },
      ]}
    >
      <AppText
        variant="body"
        color={tone === 'error' ? colors.error : colors.textPrimary}
        align="center"
      >
        {message}
      </AppText>
      {hint ? (
        <AppText
          variant="bodySm"
          align="center"
          color={tone === 'error' ? colors.error : colors.textSecondary}
          style={styles.metaSpacing}
        >
          {hint}
        </AppText>
      ) : null}
    </View>
  );
};

const SavedVocabularyList = ({
  vocabulary,
  reviewStageByVocabularyId,
  topicMap,
  emptyMessage,
  emptyHint,
  isRefreshing,
  onRefresh,
  onPressItem,
  onMarkKnown,
  onMarkUnknown,
  onDelete,
  isActionDisabled,
}: SavedVocabularyListProps) => {
  const { colors } = useTheme();

  const renderItem: ListRenderItem<VocabularyItem> = useCallback(
    ({ item }) => {
      const reviewFlags = getVocabularyReviewFlags(reviewStageByVocabularyId[item.id]);

      return (
        <SavedWordCard
          item={item}
          topicMap={topicMap}
          onPress={onPressItem}
          canMarkKnown={reviewFlags.canMarkKnown}
          canMarkUnknown={reviewFlags.canMarkUnknown}
          onMarkKnown={onMarkKnown}
          onMarkUnknown={onMarkUnknown}
          onDelete={onDelete}
          isActionDisabled={isActionDisabled}
        />
      );
    },
    [
      isActionDisabled,
      onDelete,
      onMarkKnown,
      onMarkUnknown,
      onPressItem,
      reviewStageByVocabularyId,
      topicMap,
    ],
  );

  return (
    <FlatList
      data={vocabulary}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.listContent,
        vocabulary.length === 0 ? styles.listEmptyContent : null,
      ]}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      ListEmptyComponent={<SavedVocabularyStateCard message={emptyMessage} hint={emptyHint} />}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews
    />
  );
};

const SavedVocabularyTabScene = ({ route }: { route: { name: string } }) => {
  const context = useContext(SavedVocabularyTabsContext);

  if (!context) {
    return null;
  }

  const vocabulary = context.vocabularyByTopic.get(route.name) ?? [];
  const emptyMessage =
    route.name === ALL_TOPICS_ID ? context.emptyMessage : context.filteredEmptyMessage;
  const emptyHint = route.name === ALL_TOPICS_ID ? context.emptyHint : context.filteredEmptyHint;

  return (
    <SavedVocabularyList
      vocabulary={vocabulary}
      reviewStageByVocabularyId={context.reviewStageByVocabularyId}
      topicMap={context.topicMap}
      emptyMessage={emptyMessage}
      emptyHint={emptyHint}
      isRefreshing={context.isRefreshing}
      onRefresh={context.onRefresh}
      onPressItem={context.onPressItem}
      onMarkKnown={context.onMarkKnown}
      onMarkUnknown={context.onMarkUnknown}
      onDelete={context.onDelete}
      isActionDisabled={context.isActionDisabled}
    />
  );
};

const VocabularySavedListScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { colors } = useTheme();
  const { t } = useI18n();
  const layout = useWindowDimensions();
  const { dashboard, error, isLoading, isRefreshing, onRefresh } = useSavedVocabularyLibrary();
  const { deleteVocabulary, isSubmitting, markKnown, markUnknown } = useVocabularyItemActions({
    onRefresh,
  });

  const topicMap = useMemo(
    () => new Map(dashboard.topics.map(topic => [topic.id, topic])),
    [dashboard.topics],
  );
  const vocabularyByTopic = useMemo(() => {
    const nextMap = new Map<string, VocabularyItem[]>();

    nextMap.set(ALL_TOPICS_ID, dashboard.vocabulary);

    dashboard.topics.forEach(topic => {
      nextMap.set(topic.id, []);
    });

    dashboard.vocabulary.forEach(item => {
      item.topicIds.forEach(topicId => {
        const currentTopicVocabulary = nextMap.get(topicId);

        if (currentTopicVocabulary) {
          currentTopicVocabulary.push(item);
        }
      });
    });

    return nextMap;
  }, [dashboard.topics, dashboard.vocabulary]);
  const topicTabs = useMemo<TopicTabRoute[]>(
    () => [
      { key: ALL_TOPICS_ID, title: t('vocabulary_allTopics') },
      ...dashboard.topics.map(topic => ({ key: topic.id, title: topic.name })),
    ],
    [dashboard.topics, t],
  );

  const openVocabularyDetail = useCallback(
    (vocabularyId: string) => {
      navigation.navigate(APP_ROUTES.VOCABULARY_DETAIL, { vocabularyId });
    },
    [navigation],
  );
  const openVocabularySearch = useCallback(() => {
    navigation.navigate(APP_ROUTES.VOCABULARY_SEARCH);
  }, [navigation]);
  const tabsContextValue = useMemo<SavedVocabularyTabsContextValue>(
    () => ({
      vocabularyByTopic,
      reviewStageByVocabularyId: dashboard.reviewStageByVocabularyId,
      topicMap,
      isRefreshing,
      onRefresh,
      onPressItem: openVocabularyDetail,
      onMarkKnown: markKnown,
      onMarkUnknown: markUnknown,
      onDelete: deleteVocabulary,
      isActionDisabled: isSubmitting,
      emptyMessage: t('vocabulary_emptyVault'),
      emptyHint: t('vocabulary_emptyVaultHint'),
      filteredEmptyMessage: t('vocabulary_filteredEmpty'),
      filteredEmptyHint: t('vocabulary_filteredEmptyHint'),
    }),
    [
      dashboard.reviewStageByVocabularyId,
      deleteVocabulary,
      isRefreshing,
      isSubmitting,
      markKnown,
      markUnknown,
      onRefresh,
      openVocabularyDetail,
      t,
      topicMap,
      vocabularyByTopic,
    ],
  );

  return (
    <Screen
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader
          title={t('vocabulary_recentlySaved')}
          showBackButton
          actions={[
            {
              key: 'search-saved-vocabulary',
              icon: <HeaderGlyph name="search-outline" />,
              accessibilityLabel: t('vocabulary_searchSavedAccessibility'),
              onPress: openVocabularySearch,
            },
          ]}
        />
      }
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.screenContent}
    >
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Loader inline />
        </View>
      ) : error ? (
        <SavedVocabularyStateCard message={error} tone="error" />
      ) : (
        <View style={[styles.tabsContainer, { backgroundColor: colors.background }]}>
          <SavedVocabularyTabsContext.Provider value={tabsContextValue}>
            <TopicTabs.Navigator
              tabBar={TopTabBar}
              initialLayout={{ width: layout.width }}
              screenOptions={{
                lazy: true,
                lazyPreloadDistance: 1,
                sceneStyle: { backgroundColor: colors.background },
              }}
            >
              {topicTabs.map(route => (
                <TopicTabs.Screen
                  key={route.key}
                  name={route.key}
                  component={SavedVocabularyTabScene}
                  options={{ title: route.title }}
                />
              ))}
            </TopicTabs.Navigator>
          </SavedVocabularyTabsContext.Provider>
        </View>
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
  tabsContainer: {
    flex: 1,
  } as ViewStyle,
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  listContent: {
    paddingHorizontal: scale(20),
    paddingTop: verticalScale(16),
    paddingBottom: verticalScale(32),
  } as ViewStyle,
  listEmptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  } as ViewStyle,
  stateCard: {
    paddingHorizontal: scale(20),
    paddingVertical: scale(24),
    marginHorizontal: scale(20),
    marginVertical: verticalScale(16),
  } as ViewStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
});

export default VocabularySavedListScreen;
