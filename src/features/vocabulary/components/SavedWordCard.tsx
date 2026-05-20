import React, { memo } from 'react';
import { StyleSheet, TouchableOpacity, View, type TextStyle, type ViewStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Menu, MenuOption, MenuOptions, MenuTrigger } from 'react-native-popup-menu';
import { AppText } from '@components/Text';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import { scale } from '@utils/scale';
import type { TopicItem, VocabularyItem } from '../types';

export interface SavedWordCardProps {
  item: VocabularyItem;
  topicMap: Map<string, TopicItem>;
  onPress: (vocabularyId: string) => void;
  canMarkKnown?: boolean;
  canMarkUnknown?: boolean;
  onMarkKnown?: (item: VocabularyItem) => void | Promise<void>;
  onMarkUnknown?: (item: VocabularyItem) => void | Promise<void>;
  onDelete?: (item: VocabularyItem) => void;
  isActionDisabled?: boolean;
}

export const SavedWordCard = memo(
  ({
    item,
    topicMap,
    onPress,
    canMarkKnown = false,
    canMarkUnknown = false,
    onMarkKnown,
    onMarkUnknown,
    onDelete,
    isActionDisabled = false,
  }: SavedWordCardProps) => {
    const { borderRadius, colors, spacing } = useTheme();
    const { t, locale } = useI18n();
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
    const updatedLabel = new Date(item.updatedAt).toLocaleDateString(locale);
    const shouldShowActions = Boolean(onMarkKnown || onMarkUnknown || onDelete);
    const menuOptionsCustomStyles = {
      optionsContainer: {
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: spacing[2],
        minWidth: scale(190),
      },
      optionWrapper: {
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
      },
    };

    const renderMenuOption = ({
      iconName,
      label,
      tone = 'default',
      onSelect,
    }: {
      iconName: React.ComponentProps<typeof Ionicons>['name'];
      label: string;
      tone?: 'default' | 'danger';
      onSelect: () => void;
    }) => (
      <MenuOption onSelect={onSelect} disabled={isActionDisabled}>
        <View style={styles.optionRow}>
          <Ionicons
            name={iconName}
            size={18}
            color={tone === 'danger' ? colors.error : colors.textPrimary}
          />
          <AppText variant="body" color={tone === 'danger' ? colors.error : colors.textPrimary}>
            {label}
          </AppText>
        </View>
      </MenuOption>
    );

    return (
      <View style={containerStyle}>
        {shouldShowActions ? (
          <View style={styles.menuWrap}>
            <Menu>
              <MenuTrigger
                customStyles={{
                  TriggerTouchableComponent: TouchableOpacity,
                  triggerTouchable: {
                    accessibilityRole: 'button',
                    accessibilityLabel: t('vocabulary_actionMenuAccessibility', {
                      word: item.word,
                    }),
                    activeOpacity: 0.82,
                  },
                }}
              >
                <Ionicons
                  name="ellipsis-horizontal"
                  size={18}
                  color={colors.textSecondary}
                  style={isActionDisabled ? styles.actionIconDisabled : undefined}
                />
              </MenuTrigger>
              <MenuOptions customStyles={menuOptionsCustomStyles}>
                {canMarkKnown && onMarkKnown
                  ? renderMenuOption({
                      iconName: 'checkmark-circle-outline',
                      label: t('vocabulary_actionMarkKnown'),
                      onSelect: () => {
                        onMarkKnown(item);
                      },
                    })
                  : null}
                {canMarkUnknown && onMarkUnknown
                  ? renderMenuOption({
                      iconName: 'refresh-circle-outline',
                      label: t('vocabulary_actionMarkUnknown'),
                      onSelect: () => {
                        onMarkUnknown(item);
                      },
                    })
                  : null}
                {onDelete
                  ? renderMenuOption({
                      iconName: 'trash-outline',
                      label: t('vocabulary_actionDelete'),
                      tone: 'danger',
                      onSelect: () => {
                        onDelete(item);
                      },
                    })
                  : null}
              </MenuOptions>
            </Menu>
          </View>
        ) : null}

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onPress(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.word}. ${t('vocabulary_recentlySavedOpenDetailAccessibility')}`}
        >
          <View style={styles.headerRow}>
            <AppText variant="h6" style={styles.headerTitle}>
              {item.word}
            </AppText>
          </View>
          {item.phonetic ? (
            <AppText variant="bodySm" color={colors.textSecondary} style={styles.metaSpacing}>
              {item.phonetic}
            </AppText>
          ) : null}
          <AppText numberOfLines={2} variant="body" style={styles.metaSpacing}>
            {item.meanings.slice(0, 2).join(' · ')}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} style={styles.metaSpacing}>
            {t('vocabulary_updatedAt', { date: updatedLabel })}
          </AppText>
          <View style={styles.topicRow}>
            {tags.map(topic => (
              <View
                key={topic.id}
                style={[
                  styles.topicTag,
                  {
                    backgroundColor: topic.color,
                    borderColor: topic.color,
                    borderRadius: borderRadius.full,
                  },
                ]}
              >
                <AppText variant="labelSm" color={colors.textInverse}>
                  {topic.name}
                </AppText>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </View>
    );
  },
);

SavedWordCard.displayName = 'SavedWordCard';

const styles = StyleSheet.create({
  headerTitle: {
    flex: 1,
  } as TextStyle,
  topicRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: scale(12),
  } as ViewStyle,
  topicTag: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
    marginRight: scale(8),
    marginBottom: scale(8),
    borderWidth: 1,
  } as ViewStyle,
  metaSpacing: {
    marginTop: scale(8),
  } as TextStyle,
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(12),
  } as ViewStyle,
  menuWrap: {
    position: 'absolute',
    top: scale(12),
    right: scale(12),
    zIndex: 1,
  } as ViewStyle,
  actionIconDisabled: {
    opacity: 0.6,
  } as TextStyle,
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  } as ViewStyle,
});

export default SavedWordCard;
