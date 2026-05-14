import React, { memo, useCallback } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  StyleSheet,
  type ViewStyle,
  type ListRenderItem,
} from 'react-native';
import { useTheme } from '@hooks/useTheme';
import { AppText } from '@components/Text';
import { scale, verticalScale } from '@utils/scale';

// ---------------------------------------------------------------------------
// Demo data type
// ---------------------------------------------------------------------------
interface Post {
  id: string;
  title: string;
  excerpt: string;
}

const DEMO_DATA: Post[] = Array.from({ length: 30 }, (_, i) => ({
  id: String(i + 1),
  title: `Post ${i + 1}`,
  excerpt: `This is a brief excerpt for post number ${i + 1}. It demonstrates optimised FlatList rendering.`,
}));

const ITEM_HEIGHT = verticalScale(88);

// ---------------------------------------------------------------------------
// Post card (memoised to prevent unnecessary re-renders)
// ---------------------------------------------------------------------------
const PostCard = memo(({ item }: { item: Post }) => {
  const { colors, borderRadius, spacing, shadows } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.lg,
          padding: spacing[4],
          marginHorizontal: spacing[4],
          marginBottom: spacing[3],
          ...shadows.sm,
        },
      ]}
    >
      <AppText variant="label" color={colors.textPrimary}>
        {item.title}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary} style={{ marginTop: scale(4) }}>
        {item.excerpt}
      </AppText>
    </View>
  );
});

PostCard.displayName = 'PostCard';

// ---------------------------------------------------------------------------
// HomeScreen
// ---------------------------------------------------------------------------
const HomeScreen = memo(() => {
  const { colors, spacing } = useTheme();

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise<void>(resolve => setTimeout(resolve, 1000)); // Simulate network request
    setRefreshing(false);
  }, []);

  /**
   * FlatList Performance Best Practices:
   *  - keyExtractor: stable key from item id (never use index)
   *  - getItemLayout: skip dynamic layout measurement (requires fixed height)
   *  - removeClippedSubviews: unmount off-screen items (Android)
   *  - maxToRenderPerBatch: limit items rendered per JS frame
   *  - initialNumToRender: items rendered on first paint
   *  - windowSize: number of viewports to keep in memory
   *  - renderItem: wrapped in useCallback to maintain referential stability
   */
  const renderItem = useCallback<ListRenderItem<Post>>(({ item }) => <PostCard item={item} />, []);

  const keyExtractor = useCallback((item: Post) => item.id, []);

  const getItemLayout = useCallback(
    (_data: ArrayLike<Post> | null | undefined, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing[4],
            paddingTop: verticalScale(56),
            paddingBottom: spacing[4],
          },
        ]}
      >
        <AppText variant="h3" color={colors.textPrimary}>
          Home
        </AppText>
        <AppText variant="bodySm" color={colors.textSecondary}>
          {DEMO_DATA.length} posts
        </AppText>
      </View>

      {/* Optimised FlatList */}
      <FlatList
        data={DEMO_DATA}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        initialNumToRender={10}
        windowSize={10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: verticalScale(24) }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </View>
  );
});

HomeScreen.displayName = 'HomeScreen';

const styles = StyleSheet.create({
  container: { flex: 1 } as ViewStyle,
  header: { borderBottomWidth: 0 } as ViewStyle,
  card: { height: ITEM_HEIGHT } as ViewStyle,
});

export default HomeScreen;
