import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View, type TextStyle, type ViewStyle } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import Video from 'react-native-video';
import type { OnLoadData, OnProgressData, VideoRef } from 'react-native-video';
import { AppHeader, AppText, Button, Screen } from '@src/components';
import { useTheme } from '@hooks/useTheme';
import { useI18n } from '@src/i18n';
import type { AppStackParamList } from '@src/navigation/types';
import { scale, verticalScale } from '@utils/scale';
import { subtitleRepository } from '../repository/SubtitleRepository';
import { clampPlaybackPosition, resolveCurrentSubtitle } from '../services/subtitlePlaybackService';
import type { MediaItem, MediaSubtitle, SavedSentenceWithContext } from '../types';

const PLAYBACK_SPEEDS = [0.75, 1, 1.25] as const;

const formatDuration = (durationSeconds: number): string => {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

const SubtitleBilingualScreen = memo(() => {
  const { colors, borderRadius, spacing, shadows } = useTheme();
  const { t } = useI18n();
  const route = useRoute<RouteProp<AppStackParamList, 'SubtitleBilingual'>>();
  const videoRef = useRef<VideoRef | null>(null);
  const pendingSeekSecondsRef = useRef<number | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [selectedMediaId, setSelectedMediaId] = useState(route.params?.mediaId ?? '');
  const [showTranslation, setShowTranslation] = useState(true);
  const [playbackSpeedIndex, setPlaybackSpeedIndex] = useState(1);
  const [savedSentences, setSavedSentences] = useState<SavedSentenceWithContext[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [mediaDurationMs, setMediaDurationMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  useEffect(() => {
    const nextMediaItems = subtitleRepository.getMediaItems();
    setMediaItems(nextMediaItems);
    setSelectedMediaId(
      currentValue => currentValue || route.params?.mediaId || nextMediaItems[0]?.id || '',
    );
  }, [route.params?.mediaId]);

  useEffect(() => {
    const nextSubtitles = subtitleRepository.getMediaSubtitles(selectedMediaId);
    const initialSubtitleId = route.params?.selectedSubtitleId || nextSubtitles[0]?.id || '';
    const initialSubtitle =
      nextSubtitles.find(item => item.id === initialSubtitleId) ?? nextSubtitles[0];

    const nextElapsedMs = initialSubtitle?.startMs ?? 0;

    pendingSeekSecondsRef.current = nextElapsedMs / 1000;
    setElapsedMs(nextElapsedMs);
    setMediaDurationMs(0);
    setIsPlaying(false);
    setPlaybackError(null);
  }, [route.params?.selectedSubtitleId, selectedMediaId]);

  useEffect(() => {
    subtitleRepository
      .getSavedSentences()
      .then(setSavedSentences)
      .catch(() => undefined);
  }, []);

  const selectedMedia = useMemo(
    () => mediaItems.find(item => item.id === selectedMediaId) ?? mediaItems[0],
    [mediaItems, selectedMediaId],
  );

  const subtitles = useMemo(
    () => subtitleRepository.getMediaSubtitles(selectedMedia?.id ?? ''),
    [selectedMedia?.id],
  );

  const selectedSubtitle = useMemo<MediaSubtitle | null>(
    () => resolveCurrentSubtitle(subtitles, elapsedMs),
    [elapsedMs, subtitles],
  );

  const fallbackMediaDurationMs = (selectedMedia?.durationSeconds ?? 0) * 1000;
  const resolvedMediaDurationMs = mediaDurationMs || fallbackMediaDurationMs;

  const currentSubtitleIndex = useMemo(
    () => subtitles.findIndex(item => item.id === selectedSubtitle?.id),
    [selectedSubtitle?.id, subtitles],
  );

  const progressPercent = useMemo(() => {
    if (resolvedMediaDurationMs <= 0) {
      return 0;
    }

    return Math.min(100, (elapsedMs / resolvedMediaDurationMs) * 100);
  }, [elapsedMs, resolvedMediaDurationMs]);

  const handleSelectMedia = (mediaId: string) => {
    const nextSubtitles = subtitleRepository.getMediaSubtitles(mediaId);
    const nextElapsedMs = nextSubtitles[0]?.startMs ?? 0;

    pendingSeekSecondsRef.current = nextElapsedMs / 1000;
    setSelectedMediaId(mediaId);
    setElapsedMs(nextElapsedMs);
    setMediaDurationMs(0);
    setIsPlaying(false);
    setPlaybackError(null);
  };

  const jumpToSubtitle = (subtitleId: string) => {
    const targetSubtitle = subtitles.find(item => item.id === subtitleId);

    if (!targetSubtitle) {
      return;
    }

    pendingSeekSecondsRef.current = targetSubtitle.startMs / 1000;
    setElapsedMs(targetSubtitle.startMs);
    videoRef.current?.seek(targetSubtitle.startMs / 1000);
  };

  const handleVideoLoad = (data: OnLoadData) => {
    const nextDurationMs = Math.round(data.duration * 1000);

    setMediaDurationMs(nextDurationMs);

    if (pendingSeekSecondsRef.current !== null) {
      videoRef.current?.seek(pendingSeekSecondsRef.current);
      setElapsedMs(clampPlaybackPosition(nextDurationMs, pendingSeekSecondsRef.current * 1000));
      pendingSeekSecondsRef.current = null;
    }
  };

  const handleVideoProgress = (data: OnProgressData) => {
    const nextElapsedMs = clampPlaybackPosition(
      resolvedMediaDurationMs || Math.round(data.currentTime * 1000),
      data.currentTime * 1000,
    );

    setElapsedMs(nextElapsedMs);
  };

  const handleVideoEnd = () => {
    setElapsedMs(resolvedMediaDurationMs);
    setIsPlaying(false);
  };

  const togglePlayback = () => {
    if (!selectedMedia?.mediaUri) {
      setPlaybackError(t('subtitle_mediaUnavailable'));
      return;
    }

    setPlaybackError(null);

    if (!isPlaying && elapsedMs >= resolvedMediaDurationMs && resolvedMediaDurationMs > 0) {
      pendingSeekSecondsRef.current = 0;
      videoRef.current?.seek(0);
      setElapsedMs(0);
    }

    setIsPlaying(currentValue => !currentValue);
  };

  const handleChangeSubtitle = (direction: 'prev' | 'next') => {
    if (!subtitles.length || currentSubtitleIndex < 0) {
      return;
    }

    const nextIndex =
      direction === 'next'
        ? (currentSubtitleIndex + 1) % subtitles.length
        : (currentSubtitleIndex - 1 + subtitles.length) % subtitles.length;

    jumpToSubtitle(subtitles[nextIndex]?.id ?? '');
  };

  const handleSaveSentence = async () => {
    if (!selectedMedia || !selectedSubtitle) {
      return;
    }

    await subtitleRepository.saveSentence(selectedMedia.id, selectedSubtitle.id);
    const nextSavedSentences = await subtitleRepository.getSavedSentences();
    setSavedSentences(nextSavedSentences);
  };

  return (
    <Screen
      scrollable
      style={[styles.screen, { backgroundColor: colors.background }]}
      header={
        <AppHeader title={t('subtitle_title')} subtitle={t('subtitle_subtitle')} showBackButton />
      }
      headerContainerStyle={styles.headerContainer}
      contentContainerStyle={styles.contentContainer}
      contentInsets={{
        top: { mode: 'comfortable', min: verticalScale(24), padding: verticalScale(8) },
        bottom: { mode: 'comfortable', min: spacing[5], padding: spacing[5] },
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
          {t('subtitle_title')}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
          {t('subtitle_subtitle')}
        </AppText>
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('subtitle_libraryTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('subtitle_libraryHint')}
          </AppText>
        </View>

        <View style={styles.cardList}>
          {mediaItems.map(item => {
            const isActive = item.id === selectedMedia?.id;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.88}
                onPress={() => handleSelectMedia(item.id)}
                style={[
                  styles.mediaCard,
                  {
                    backgroundColor: isActive ? colors.primaryLight : colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: isActive ? colors.primary : colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
                <View style={styles.mediaCardTopRow}>
                  <AppText variant="h6" color={colors.textPrimary}>
                    {item.title}
                  </AppText>
                  <AppText variant="labelSm" color={colors.textSecondary}>
                    {formatDuration(item.durationSeconds)}
                  </AppText>
                </View>
                <AppText variant="bodySm" color={colors.textSecondary} style={styles.mediaMeta}>
                  {`${t(`subtitle_difficulty_${item.difficulty}` as const)} · ${item.tags.join(' · ')}`}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {selectedMedia && selectedSubtitle ? (
        <View style={styles.sectionBlock}>
          <View
            style={[
              styles.playerCard,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'],
                borderColor: colors.border,
                padding: spacing[5],
              },
            ]}
          >
            <View style={styles.playerTopRow}>
              <View>
                <AppText variant="labelSm" color={colors.textSecondary}>
                  {selectedMedia.title}
                </AppText>
                <AppText variant="h6" color={colors.textPrimary} style={styles.playerTitle}>
                  {t('subtitle_playerTitle')}
                </AppText>
              </View>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() =>
                  setPlaybackSpeedIndex(currentValue => (currentValue + 1) % PLAYBACK_SPEEDS.length)
                }
                style={[
                  styles.speedPill,
                  { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.full },
                ]}
              >
                <AppText variant="labelSm" color={colors.textPrimary}>
                  {`${PLAYBACK_SPEEDS[playbackSpeedIndex]}x`}
                </AppText>
              </TouchableOpacity>
            </View>

            <View style={styles.progressMetaRow}>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {`${Math.floor(elapsedMs / 1000)}s / ${Math.floor(resolvedMediaDurationMs / 1000)}s`}
              </AppText>
              <AppText variant="bodySm" color={colors.textSecondary}>
                {t('subtitle_currentSentenceLabel', {
                  index: Math.max(currentSubtitleIndex + 1, 1),
                  total: subtitles.length,
                })}
              </AppText>
            </View>
            {selectedMedia.mediaUri ? (
              <View
                style={[
                  styles.videoFrame,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderRadius: borderRadius.xl,
                  },
                ]}
              >
                <Video
                  key={selectedMedia.id}
                  ref={videoRef}
                  source={{ uri: selectedMedia.mediaUri }}
                  paused={!isPlaying}
                  rate={PLAYBACK_SPEEDS[playbackSpeedIndex]}
                  resizeMode="cover"
                  controls={false}
                  onLoad={handleVideoLoad}
                  onProgress={handleVideoProgress}
                  onEnd={handleVideoEnd}
                  onError={() => {
                    setPlaybackError(t('subtitle_playbackError'));
                    setIsPlaying(false);
                  }}
                  style={styles.videoPlayer}
                />
              </View>
            ) : null}

            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.full },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: borderRadius.full,
                    width: `${progressPercent}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.controlRow}>
              <Button
                label={isPlaying ? t('subtitle_pauseAction') : t('subtitle_playAction')}
                onPress={togglePlayback}
                variant="secondary"
                style={styles.controlButton}
              />
              <Button
                label={t('subtitle_prevAction')}
                onPress={() => handleChangeSubtitle('prev')}
                variant="secondary"
                style={styles.controlButton}
              />
              <Button
                label={
                  showTranslation ? t('subtitle_modeBilingual') : t('subtitle_modeEnglishOnly')
                }
                onPress={() => setShowTranslation(currentValue => !currentValue)}
                variant="secondary"
                style={styles.controlButton}
              />
              <Button
                label={t('subtitle_nextAction')}
                onPress={() => handleChangeSubtitle('next')}
                variant="secondary"
                style={styles.controlButton}
              />
            </View>

            {playbackError ? (
              <AppText variant="bodySm" color={colors.error} style={styles.translationText}>
                {playbackError}
              </AppText>
            ) : null}

            <View
              style={[
                styles.subtitleCard,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: borderRadius.xl,
                  padding: spacing[4],
                },
              ]}
            >
              <AppText variant="body" color={colors.textPrimary}>
                {selectedSubtitle.text}
              </AppText>
              {showTranslation && selectedSubtitle.translation ? (
                <AppText
                  variant="bodySm"
                  color={colors.textSecondary}
                  style={styles.translationText}
                >
                  {selectedSubtitle.translation}
                </AppText>
              ) : null}
            </View>

            <View style={styles.detailBlock}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('subtitle_keywordsTitle')}
              </AppText>
              <AppText variant="body" color={colors.textPrimary} style={styles.detailText}>
                {(selectedSubtitle.keywords ?? []).join(' · ')}
              </AppText>
            </View>

            <View style={styles.detailBlock}>
              <AppText variant="labelSm" color={colors.textSecondary}>
                {t('subtitle_grammarNoteTitle')}
              </AppText>
              <AppText variant="bodySm" color={colors.textPrimary} style={styles.detailText}>
                {selectedSubtitle.grammarNote}
              </AppText>
            </View>

            <View style={styles.controlRow}>
              <Button
                label={t('subtitle_repeatAction')}
                onPress={() => jumpToSubtitle(selectedSubtitle.id)}
                variant="secondary"
                style={styles.controlButton}
              />
              <Button
                label={t('subtitle_saveSentenceAction')}
                onPress={handleSaveSentence}
                style={styles.controlButton}
              />
            </View>

            <View style={styles.sectionHeader}>
              <AppText variant="h6">{t('subtitle_timelineTitle')}</AppText>
              <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
                {t('subtitle_timelineHint')}
              </AppText>
            </View>

            <View style={styles.cardList}>
              {subtitles.map((item, index) => {
                const isActive = item.id === selectedSubtitle.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.88}
                    onPress={() => jumpToSubtitle(item.id)}
                    style={[
                      styles.timelineCard,
                      {
                        backgroundColor: isActive ? colors.primaryLight : colors.surfaceSecondary,
                        borderRadius: borderRadius.xl,
                        borderColor: isActive ? colors.primary : colors.border,
                        padding: spacing[4],
                      },
                    ]}
                  >
                    <AppText variant="labelSm" color={colors.textSecondary}>
                      {`${index + 1}. ${Math.floor(item.startMs / 1000)}s`}
                    </AppText>
                    <AppText variant="body" color={colors.textPrimary} style={styles.timelineText}>
                      {item.text}
                    </AppText>
                    {showTranslation && item.translation ? (
                      <AppText
                        variant="bodySm"
                        color={colors.textSecondary}
                        style={styles.translationText}
                      >
                        {item.translation}
                      </AppText>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <AppText variant="h6">{t('subtitle_savedSentencesTitle')}</AppText>
          <AppText variant="bodySm" color={colors.textSecondary} style={styles.sectionSubtitle}>
            {t('subtitle_savedSentencesHint')}
          </AppText>
        </View>

        {savedSentences.length > 0 ? (
          <View style={styles.cardList}>
            {savedSentences.slice(0, 5).map(item => (
              <View
                key={item.id}
                style={[
                  styles.savedCard,
                  {
                    backgroundColor: colors.surface,
                    borderRadius: borderRadius.xl,
                    borderColor: colors.border,
                    padding: spacing[4],
                  },
                ]}
              >
                <AppText variant="labelSm" color={colors.textSecondary}>
                  {item.mediaTitle}
                </AppText>
                <AppText variant="body" color={colors.textPrimary} style={styles.savedText}>
                  {item.text}
                </AppText>
                {item.translation ? (
                  <AppText
                    variant="bodySm"
                    color={colors.textSecondary}
                    style={styles.translationText}
                  >
                    {item.translation}
                  </AppText>
                ) : null}
              </View>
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
              {t('subtitle_emptySaved')}
            </AppText>
          </View>
        )}
      </View>
    </Screen>
  );
});

SubtitleBilingualScreen.displayName = 'SubtitleBilingualScreen';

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
  heroCard: {
    borderWidth: 1,
  } as ViewStyle,
  heroSubtitle: {
    marginTop: scale(10),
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
  cardList: {
    gap: scale(12),
  } as ViewStyle,
  mediaCard: {
    borderWidth: 1,
  } as ViewStyle,
  mediaCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: scale(12),
  } as ViewStyle,
  mediaMeta: {
    marginTop: scale(8),
  } as TextStyle,
  playerCard: {
    borderWidth: 1,
  } as ViewStyle,
  playerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: scale(12),
  } as ViewStyle,
  playerTitle: {
    marginTop: scale(6),
  } as TextStyle,
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: scale(12),
    marginTop: scale(16),
  } as ViewStyle,
  progressTrack: {
    marginTop: scale(10),
    height: verticalScale(8),
    overflow: 'hidden',
  } as ViewStyle,
  progressFill: {
    height: '100%',
  } as ViewStyle,
  speedPill: {
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  } as ViewStyle,
  videoFrame: {
    marginTop: scale(16),
    overflow: 'hidden',
    aspectRatio: 16 / 9,
  } as ViewStyle,
  videoPlayer: {
    width: '100%',
    height: '100%',
  } as ViewStyle,
  controlRow: {
    flexDirection: 'row',
    gap: scale(10),
    marginTop: scale(16),
  } as ViewStyle,
  controlButton: {
    flex: 1,
  } as ViewStyle,
  subtitleCard: {
    marginTop: scale(16),
  } as ViewStyle,
  translationText: {
    marginTop: scale(8),
  } as TextStyle,
  detailBlock: {
    marginTop: scale(16),
  } as ViewStyle,
  detailText: {
    marginTop: scale(8),
  } as TextStyle,
  timelineCard: {
    borderWidth: 1,
  } as ViewStyle,
  timelineText: {
    marginTop: scale(8),
  } as TextStyle,
  savedCard: {
    borderWidth: 1,
  } as ViewStyle,
  savedText: {
    marginTop: scale(8),
  } as TextStyle,
  emptyCard: {} as ViewStyle,
});

export default SubtitleBilingualScreen;
