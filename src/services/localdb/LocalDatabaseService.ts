import { QuickSQLite } from 'react-native-quick-sqlite';
import type { ReviewSchedule, VocabularyItem } from '@features/vocabulary/types';
import { Logger } from '@utils/logger';
import type { AuthUserProfile, ScheduledReviewReminder, SyncStatus } from '@services/firebase';

const DB_NAME = 'basern-core.db';

type SqlPrimitive = string | number | null;

type UserProfileRow = {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  locale: string | null;
  fcm_token: string | null;
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
  sync_status: SyncStatus;
};

type VocabularyRow = {
  id: string;
  word: string;
  phonetic: string;
  audio: string;
  meanings: string;
  examples: string;
  synonyms: string;
  antonyms: string;
  topic_ids: string;
  created_at: string;
  updated_at: string;
  reminder_enabled: number;
  reminder_at: string | null;
  last_synced_at: string | null;
  sync_status: SyncStatus;
};

type ReviewRow = {
  id: string;
  vocabulary_id: string;
  stage: string;
  next_review_at: string | null;
  last_reviewed_at: string | null;
  correct_count: number;
  wrong_count: number;
  streak: number;
  mastery_level: number;
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
  sync_status: SyncStatus;
};

const encodeList = (value: string[]): string => JSON.stringify(value);
const decodeList = (value: string): string[] => {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

const toAuthUserProfile = (row: UserProfileRow): AuthUserProfile => ({
  id: row.id,
  email: row.email,
  name: row.name,
  avatar: row.avatar ?? undefined,
  locale: row.locale ?? undefined,
  fcmToken: row.fcm_token,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastSyncedAt: row.last_synced_at,
  syncStatus: row.sync_status,
});

const toVocabularyItem = (row: VocabularyRow): VocabularyItem => ({
  id: row.id,
  word: row.word,
  phonetic: row.phonetic,
  audio: row.audio,
  meanings: decodeList(row.meanings),
  examples: decodeList(row.examples),
  synonyms: decodeList(row.synonyms),
  antonyms: decodeList(row.antonyms),
  topicIds: decodeList(row.topic_ids),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  reminderEnabled: row.reminder_enabled === 1,
  reminderAt: row.reminder_at,
  lastSyncedAt: row.last_synced_at,
  syncStatus: row.sync_status,
});

const toReviewSchedule = (row: ReviewRow): ReviewSchedule => ({
  id: row.id,
  vocabularyId: row.vocabulary_id,
  stage: row.stage as ReviewSchedule['stage'],
  nextReviewAt: row.next_review_at,
  lastReviewedAt: row.last_reviewed_at,
  correctCount: row.correct_count,
  wrongCount: row.wrong_count,
  streak: row.streak,
  masteryLevel: row.mastery_level,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastSyncedAt: row.last_synced_at,
  syncStatus: row.sync_status,
});

class LocalDatabaseService {
  private initialised = false;

  async init(): Promise<void> {
    if (this.initialised) {
      return;
    }

    QuickSQLite.open(DB_NAME);
    QuickSQLite.execute(DB_NAME, 'PRAGMA journal_mode = WAL;');
    QuickSQLite.execute(DB_NAME, 'PRAGMA foreign_keys = ON;');
    QuickSQLite.execute(
      DB_NAME,
      `CREATE TABLE IF NOT EXISTS user_profiles (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        avatar TEXT,
        locale TEXT,
        fcm_token TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_synced_at TEXT,
        sync_status TEXT NOT NULL
      );`,
    );
    QuickSQLite.execute(
      DB_NAME,
      `CREATE TABLE IF NOT EXISTS vocabulary_items (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        word TEXT NOT NULL,
        phonetic TEXT NOT NULL,
        audio TEXT NOT NULL,
        meanings TEXT NOT NULL,
        examples TEXT NOT NULL,
        synonyms TEXT NOT NULL,
        antonyms TEXT NOT NULL,
        topic_ids TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        reminder_enabled INTEGER NOT NULL DEFAULT 1,
        reminder_at TEXT,
        last_synced_at TEXT,
        sync_status TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES user_profiles(id) ON DELETE CASCADE
      );`,
    );
    QuickSQLite.execute(
      DB_NAME,
      'CREATE INDEX IF NOT EXISTS idx_vocabulary_user_updated ON vocabulary_items(user_id, updated_at);',
    );
    QuickSQLite.execute(
      DB_NAME,
      `CREATE TABLE IF NOT EXISTS review_schedules (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        vocabulary_id TEXT NOT NULL,
        stage TEXT NOT NULL,
        next_review_at TEXT,
        last_reviewed_at TEXT,
        correct_count INTEGER NOT NULL,
        wrong_count INTEGER NOT NULL,
        streak INTEGER NOT NULL,
        mastery_level REAL NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_synced_at TEXT,
        sync_status TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
        FOREIGN KEY(vocabulary_id) REFERENCES vocabulary_items(id) ON DELETE CASCADE
      );`,
    );
    QuickSQLite.execute(
      DB_NAME,
      'CREATE INDEX IF NOT EXISTS idx_reviews_user_next ON review_schedules(user_id, next_review_at);',
    );

    this.initialised = true;
    Logger.info('Local database initialised', DB_NAME, 'LocalDB');
  }

  private async ensureReady(): Promise<void> {
    if (!this.initialised) {
      await this.init();
    }
  }

  private async execute(sql: string, params: SqlPrimitive[] = []): Promise<void> {
    await this.ensureReady();
    QuickSQLite.execute(DB_NAME, sql, params);
  }

  private async query<T>(sql: string, params: SqlPrimitive[] = []): Promise<T[]> {
    await this.ensureReady();
    const result = QuickSQLite.execute(DB_NAME, sql, params);
    return ((result.rows?._array ?? []) as T[]) || [];
  }

  async withTransaction(work: () => Promise<void>): Promise<void> {
    await this.ensureReady();
    await QuickSQLite.transaction(DB_NAME, async () => {
      await work();
    });
  }

  async getUserProfile(userId: string): Promise<AuthUserProfile | null> {
    const rows = await this.query<UserProfileRow>(
      'SELECT * FROM user_profiles WHERE id = ? LIMIT 1;',
      [userId],
    );
    return rows[0] ? toAuthUserProfile(rows[0]) : null;
  }

  async upsertUserProfile(profile: AuthUserProfile, syncStatus: SyncStatus): Promise<void> {
    await this.execute(
      `INSERT INTO user_profiles (
        id, email, name, avatar, locale, fcm_token, created_at, updated_at, last_synced_at, sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        email = excluded.email,
        name = excluded.name,
        avatar = excluded.avatar,
        locale = excluded.locale,
        fcm_token = excluded.fcm_token,
        updated_at = excluded.updated_at,
        last_synced_at = excluded.last_synced_at,
        sync_status = excluded.sync_status;`,
      [
        profile.id,
        profile.email,
        profile.name,
        profile.avatar ?? null,
        profile.locale ?? null,
        profile.fcmToken ?? null,
        profile.createdAt,
        profile.updatedAt,
        profile.lastSyncedAt ?? null,
        syncStatus,
      ],
    );
  }

  async listVocabulary(userId: string): Promise<VocabularyItem[]> {
    const rows = await this.query<VocabularyRow>(
      'SELECT * FROM vocabulary_items WHERE user_id = ? ORDER BY updated_at DESC;',
      [userId],
    );
    return rows.map(toVocabularyItem);
  }

  async listReviews(userId: string): Promise<ReviewSchedule[]> {
    const rows = await this.query<ReviewRow>(
      'SELECT * FROM review_schedules WHERE user_id = ? ORDER BY updated_at DESC;',
      [userId],
    );
    return rows.map(toReviewSchedule);
  }

  async getReviewByVocabularyId(
    userId: string,
    vocabularyId: string,
  ): Promise<ReviewSchedule | null> {
    const rows = await this.query<ReviewRow>(
      'SELECT * FROM review_schedules WHERE user_id = ? AND vocabulary_id = ? LIMIT 1;',
      [userId, vocabularyId],
    );
    return rows[0] ? toReviewSchedule(rows[0]) : null;
  }

  async saveVocabularyItem(
    userId: string,
    item: VocabularyItem,
    syncStatus: SyncStatus,
  ): Promise<void> {
    await this.execute(
      `INSERT INTO vocabulary_items (
        id, user_id, word, phonetic, audio, meanings, examples, synonyms, antonyms, topic_ids,
        created_at, updated_at, reminder_enabled, reminder_at, last_synced_at, sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        word = excluded.word,
        phonetic = excluded.phonetic,
        audio = excluded.audio,
        meanings = excluded.meanings,
        examples = excluded.examples,
        synonyms = excluded.synonyms,
        antonyms = excluded.antonyms,
        topic_ids = excluded.topic_ids,
        updated_at = excluded.updated_at,
        reminder_enabled = excluded.reminder_enabled,
        reminder_at = excluded.reminder_at,
        last_synced_at = excluded.last_synced_at,
        sync_status = excluded.sync_status;`,
      [
        item.id,
        userId,
        item.word,
        item.phonetic,
        item.audio,
        encodeList(item.meanings),
        encodeList(item.examples),
        encodeList(item.synonyms),
        encodeList(item.antonyms),
        encodeList(item.topicIds),
        item.createdAt,
        item.updatedAt,
        item.reminderEnabled === false ? 0 : 1,
        item.reminderAt ?? null,
        item.lastSyncedAt ?? null,
        syncStatus,
      ],
    );
  }

  async saveReviewSchedule(
    userId: string,
    review: ReviewSchedule,
    syncStatus: SyncStatus,
  ): Promise<void> {
    await this.execute(
      `INSERT INTO review_schedules (
        id, user_id, vocabulary_id, stage, next_review_at, last_reviewed_at, correct_count, wrong_count,
        streak, mastery_level, created_at, updated_at, last_synced_at, sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        vocabulary_id = excluded.vocabulary_id,
        stage = excluded.stage,
        next_review_at = excluded.next_review_at,
        last_reviewed_at = excluded.last_reviewed_at,
        correct_count = excluded.correct_count,
        wrong_count = excluded.wrong_count,
        streak = excluded.streak,
        mastery_level = excluded.mastery_level,
        updated_at = excluded.updated_at,
        last_synced_at = excluded.last_synced_at,
        sync_status = excluded.sync_status;`,
      [
        review.id,
        userId,
        review.vocabularyId,
        review.stage,
        review.nextReviewAt ?? null,
        review.lastReviewedAt ?? null,
        review.correctCount,
        review.wrongCount,
        review.streak,
        review.masteryLevel,
        review.createdAt,
        review.updatedAt,
        review.lastSyncedAt ?? null,
        syncStatus,
      ],
    );
  }

  async deleteVocabularyItem(userId: string, vocabularyId: string): Promise<void> {
    await this.execute('DELETE FROM vocabulary_items WHERE user_id = ? AND id = ?;', [
      userId,
      vocabularyId,
    ]);
  }

  async deleteReviewByVocabularyId(userId: string, vocabularyId: string): Promise<void> {
    await this.execute('DELETE FROM review_schedules WHERE user_id = ? AND vocabulary_id = ?;', [
      userId,
      vocabularyId,
    ]);
  }

  async listPendingVocabulary(userId: string): Promise<VocabularyItem[]> {
    const rows = await this.query<VocabularyRow>(
      'SELECT * FROM vocabulary_items WHERE user_id = ? AND sync_status != ?;',
      [userId, 'synced'],
    );
    return rows.map(toVocabularyItem);
  }

  async listPendingReviews(userId: string): Promise<ReviewSchedule[]> {
    const rows = await this.query<ReviewRow>(
      'SELECT * FROM review_schedules WHERE user_id = ? AND sync_status != ?;',
      [userId, 'synced'],
    );
    return rows.map(toReviewSchedule);
  }

  async markVocabularySynced(userId: string, itemIds: string[]): Promise<void> {
    if (itemIds.length === 0) {
      return;
    }

    const placeholders = itemIds.map(() => '?').join(', ');
    await this.execute(
      `UPDATE vocabulary_items
       SET sync_status = ?, last_synced_at = ?
       WHERE user_id = ? AND id IN (${placeholders});`,
      ['synced', new Date().toISOString(), userId, ...itemIds],
    );
  }

  async markReviewsSynced(userId: string, reviewIds: string[]): Promise<void> {
    if (reviewIds.length === 0) {
      return;
    }

    const placeholders = reviewIds.map(() => '?').join(', ');
    await this.execute(
      `UPDATE review_schedules
       SET sync_status = ?, last_synced_at = ?
       WHERE user_id = ? AND id IN (${placeholders});`,
      ['synced', new Date().toISOString(), userId, ...reviewIds],
    );
  }

  async replaceVocabularySnapshot(userId: string, items: VocabularyItem[]): Promise<void> {
    await this.execute('DELETE FROM vocabulary_items WHERE user_id = ?;', [userId]);
    for (const item of items) {
      await this.saveVocabularyItem(userId, item, item.syncStatus ?? 'synced');
    }
  }

  async replaceReviewSnapshot(userId: string, reviews: ReviewSchedule[]): Promise<void> {
    await this.execute('DELETE FROM review_schedules WHERE user_id = ?;', [userId]);
    for (const review of reviews) {
      await this.saveReviewSchedule(userId, review, review.syncStatus ?? 'synced');
    }
  }

  async listScheduledReviewReminders(userId: string): Promise<ScheduledReviewReminder[]> {
    const rows = await this.query<
      ReviewRow & {
        word: string;
      }
    >(
      `SELECT rs.*, vi.word
       FROM review_schedules rs
       INNER JOIN vocabulary_items vi ON vi.id = rs.vocabulary_id
       WHERE rs.user_id = ?
         AND vi.reminder_enabled = 1
         AND rs.next_review_at IS NOT NULL
       ORDER BY rs.next_review_at ASC;`,
      [userId],
    );

    return rows
      .filter(row => Boolean(row.next_review_at))
      .map(row => ({
        reviewId: row.id,
        vocabularyId: row.vocabulary_id,
        word: row.word,
        nextReviewAt: row.next_review_at as string,
        stage: row.stage,
      }));
  }
}

export const localDatabaseService = new LocalDatabaseService();
