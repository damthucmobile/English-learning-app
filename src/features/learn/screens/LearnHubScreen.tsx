import React, { memo } from 'react';
import { StyleSheet, TouchableOpacity, View, type TextStyle, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, Button, Screen } from '@src/components';
import { APP_ROUTES } from '@constants/routes';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';

interface ModuleCardProps {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  badge: string;
  accentColor: string;
  backgroundColor: string;
  onPress?: () => void;
  disabled?: boolean;
}

const ModuleCard = ({
  title,
  description,
  icon,
  badge,
  accentColor,
  backgroundColor,
  onPress,
  disabled = false,
}: ModuleCardProps) => {
  const { colors, borderRadius, spacing } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={disabled ? 1 : 0.88}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.moduleCard,
        disabled ? styles.moduleCardDisabled : null,
        {
          backgroundColor,
          borderRadius: borderRadius['2xl'],
          borderColor: colors.border,
          padding: spacing[4],
        },
      ]}
    >
      <View style={styles.moduleCardTopRow}>
        <View style={[styles.moduleIconWrap, { backgroundColor: colors.surface }]}>
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>
        <View style={[styles.moduleBadge, { backgroundColor: colors.surface }]}>
          <AppText variant="labelSm" color={accentColor}>
            {badge}
          </AppText>
        </View>
      </View>
      <AppText variant="h6" color={colors.textPrimary} style={styles.moduleTitle}>
        {title}
      </AppText>
      <AppText variant="bodySm" color={colors.textSecondary} style={styles.moduleDescription}>
        {description}
      </AppText>
    </TouchableOpacity>
  );
};

const LearnHubScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(24), padding: verticalScale(8) },
        bottom: { mode: 'tab-bar', min: spacing[5], padding: spacing[5] },
      }}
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
          {t('learn_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('learn_subtitle')}
        </AppText>
        <Button
          label={t('learn_openVocabulary')}
          onPress={() => navigation.navigate(APP_ROUTES.VOCABULARY_HOME)}
        />
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('learn_modulesTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('learn_modulesHint')}
          </AppText>
        </View>

        <View style={styles.moduleGrid}>
          <ModuleCard
            title={t('learn_moduleVocabularyTitle')}
            description={t('learn_moduleVocabularyDescription')}
            icon="book-outline"
            badge={t('learn_availableNow')}
            accentColor={colors.primary}
            backgroundColor={colors.primaryLight}
            onPress={() => navigation.navigate(APP_ROUTES.VOCABULARY_HOME)}
          />
          <ModuleCard
            title={t('learn_moduleGrammarTitle')}
            description={t('learn_moduleGrammarDescription')}
            icon="create-outline"
            badge={t('learn_availableNow')}
            accentColor={colors.warning}
            backgroundColor={colors.warningLight}
            onPress={() => navigation.navigate(APP_ROUTES.GRAMMAR_CORRECTION)}
          />
          <ModuleCard
            title={t('learn_moduleIpaTitle')}
            description={t('learn_moduleIpaDescription')}
            icon="ear-outline"
            badge={t('learn_availableNow')}
            accentColor={colors.info}
            backgroundColor={colors.infoLight}
            onPress={() => navigation.navigate(APP_ROUTES.IPA_TRAINER)}
          />
          <ModuleCard
            title={t('learn_moduleSpeakingTitle')}
            description={t('learn_moduleSpeakingDescription')}
            icon="chatbubbles-outline"
            badge={'Bị khoá'}
            accentColor={colors.success}
            backgroundColor={colors.successLight}
            onPress={() => navigation.navigate(APP_ROUTES.SPEAKING_PRACTICE)}
            disabled={true}
          />
          <ModuleCard
            title={t('learn_moduleSubtitleTitle')}
            description={t('learn_moduleSubtitleDescription')}
            icon="play-circle-outline"
            badge={'Bị khoá'}
            accentColor={colors.primary}
            backgroundColor={colors.surfaceSecondary}
            onPress={() => navigation.navigate(APP_ROUTES.SUBTITLE_BILINGUAL)}
            disabled={true}
          />
        </View>
      </View>
    </Screen>
  );
});

LearnHubScreen.displayName = 'LearnHubScreen';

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
    marginBottom: scale(20),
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
  moduleGrid: {
    gap: scale(12),
  } as ViewStyle,
  moduleCard: {
    borderWidth: 1,
  } as ViewStyle,
  moduleCardDisabled: {
    opacity: 0.76,
  } as ViewStyle,
  moduleCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as ViewStyle,
  moduleIconWrap: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(18),
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  moduleBadge: {
    paddingHorizontal: scale(10),
    paddingVertical: scale(6),
    borderRadius: scale(999),
  } as ViewStyle,
  moduleTitle: {
    marginTop: scale(14),
  } as TextStyle,
  moduleDescription: {
    marginTop: scale(8),
  } as TextStyle,
});

export default LearnHubScreen;
