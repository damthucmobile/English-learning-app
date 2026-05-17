import firestore from '@react-native-firebase/firestore';
import type { ReviewSchedule, VocabularyItem } from '@features/vocabulary/types';
import { Logger } from '@utils/logger';

const USERS_COLLECTION = 'users';
const VOCABULARY_COLLECTION = 'vocabulary';
const REVIEWS_COLLECTION = 'reviews';

type FirestoreLikeError = {
  code?: string;
  userInfo?: {
    code?: string;
  };
};

class FirebaseVocabularyService {
  private vocabularyCollection(userId: string) {
    return firestore().collection(USERS_COLLECTION).doc(userId).collection(VOCABULARY_COLLECTION);
  }

  private reviewsCollection(userId: string) {
    return firestore().collection(USERS_COLLECTION).doc(userId).collection(REVIEWS_COLLECTION);
  }

  private isPermissionDenied(error: unknown): boolean {
    const firestoreError = error as FirestoreLikeError | undefined;
    const code = firestoreError?.code ?? firestoreError?.userInfo?.code;
    return code === 'firestore/permission-denied' || code === 'permission-denied';
  }

  async getVocabulary(userId: string): Promise<VocabularyItem[]> {
    try {
      const snapshot = await this.vocabularyCollection(userId).get();
      return snapshot.docs.map(doc => doc.data() as VocabularyItem);
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied reading remote vocabulary; using local snapshot only',
        { userId },
        'FirebaseVocabulary',
      );
      return [];
    }
  }

  async getReviews(userId: string): Promise<ReviewSchedule[]> {
    try {
      const snapshot = await this.reviewsCollection(userId).get();
      return snapshot.docs.map(doc => doc.data() as ReviewSchedule);
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied reading remote reviews; using local snapshot only',
        { userId },
        'FirebaseVocabulary',
      );
      return [];
    }
  }

  async upsertVocabularyItems(userId: string, items: VocabularyItem[]): Promise<boolean> {
    if (items.length === 0) {
      return true;
    }

    const batch = firestore().batch();

    items.forEach(item => {
      const ref = this.vocabularyCollection(userId).doc(item.id);
      batch.set(
        ref,
        {
          ...item,
          lastSyncedAt: new Date().toISOString(),
          syncStatus: 'synced',
        },
        { merge: true },
      );
    });

    try {
      await batch.commit();
      return true;
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied syncing vocabulary; keeping local pending items',
        { userId, count: items.length },
        'FirebaseVocabulary',
      );
      return false;
    }
  }

  async upsertReviewSchedules(userId: string, reviews: ReviewSchedule[]): Promise<boolean> {
    if (reviews.length === 0) {
      return true;
    }

    const batch = firestore().batch();

    reviews.forEach(review => {
      const ref = this.reviewsCollection(userId).doc(review.id);
      batch.set(
        ref,
        {
          ...review,
          lastSyncedAt: new Date().toISOString(),
          syncStatus: 'synced',
        },
        { merge: true },
      );
    });

    try {
      await batch.commit();
      return true;
    } catch (error) {
      if (!this.isPermissionDenied(error)) {
        throw error;
      }

      Logger.warn(
        'Firestore denied syncing reviews; keeping local pending reviews',
        { userId, count: reviews.length },
        'FirebaseVocabulary',
      );
      return false;
    }
  }
}

export const firebaseVocabularyService = new FirebaseVocabularyService();
