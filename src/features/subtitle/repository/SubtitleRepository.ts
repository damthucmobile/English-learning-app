import { Storage } from '@utils/storage';
import { MEDIA_ITEMS, MEDIA_SUBTITLES } from '../data';
import type { MediaItem, MediaSubtitle, SavedSentence, SavedSentenceWithContext } from '../types';

const SAVED_SENTENCE_STORAGE_KEY = 'subtitle_saved_sentences_v1';

class SubtitleRepository {
  private async readSavedSentenceMap(): Promise<Record<string, SavedSentence>> {
    return (await Storage.get<Record<string, SavedSentence>>(SAVED_SENTENCE_STORAGE_KEY)) ?? {};
  }

  private async writeSavedSentenceMap(
    savedSentenceMap: Record<string, SavedSentence>,
  ): Promise<void> {
    await Storage.set(SAVED_SENTENCE_STORAGE_KEY, savedSentenceMap);
  }

  getMediaItems(): MediaItem[] {
    return MEDIA_ITEMS;
  }

  getMediaSubtitles(mediaId: string): MediaSubtitle[] {
    return MEDIA_SUBTITLES.filter(item => item.mediaId === mediaId);
  }

  getMediaItem(mediaId: string): MediaItem | undefined {
    return MEDIA_ITEMS.find(item => item.id === mediaId);
  }

  getSubtitle(subtitleId: string): MediaSubtitle | undefined {
    return MEDIA_SUBTITLES.find(item => item.id === subtitleId);
  }

  async saveSentence(mediaId: string, subtitleId: string): Promise<SavedSentence> {
    const subtitle = this.getSubtitle(subtitleId);

    if (!subtitle) {
      throw new Error(`Subtitle ${subtitleId} was not found.`);
    }

    const savedSentenceMap = await this.readSavedSentenceMap();
    const sentenceId = `${mediaId}-${subtitleId}`;

    const existingSentence = savedSentenceMap[sentenceId];

    if (existingSentence) {
      return existingSentence;
    }

    const savedSentence: SavedSentence = {
      id: sentenceId,
      mediaId,
      subtitleId,
      text: subtitle.text,
      translation: subtitle.translation,
      savedAt: new Date().toISOString(),
    };

    await this.writeSavedSentenceMap({
      ...savedSentenceMap,
      [sentenceId]: savedSentence,
    });

    return savedSentence;
  }

  async getSavedSentences(): Promise<SavedSentenceWithContext[]> {
    const savedSentenceMap = await this.readSavedSentenceMap();
    const savedSentences = Object.values(savedSentenceMap);

    return savedSentences
      .reduce<SavedSentenceWithContext[]>((items, savedSentence) => {
        const media = this.getMediaItem(savedSentence.mediaId);
        const subtitle = this.getSubtitle(savedSentence.subtitleId);

        if (!media || !subtitle) {
          return items;
        }

        items.push({
          ...savedSentence,
          mediaTitle: media.title,
          keywords: subtitle.keywords ?? [],
          ...(subtitle.grammarNote ? { grammarNote: subtitle.grammarNote } : {}),
        });

        return items;
      }, [])
      .sort((left, right) => right.savedAt.localeCompare(left.savedAt));
  }

  async getSavedSentenceById(savedSentenceId: string): Promise<SavedSentenceWithContext | null> {
    const savedSentences = await this.getSavedSentences();
    return savedSentences.find(item => item.id === savedSentenceId) ?? null;
  }
}

export const subtitleRepository = new SubtitleRepository();
