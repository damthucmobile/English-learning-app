import firestore from '@react-native-firebase/firestore';
import type { ReviewSchedule, VocabularyItem } from '@features/vocabulary/types';

const USERS_COLLECTION = 'users';
const VOCABULARY_COLLECTION = 'vocabulary';
const REVIEWS_COLLECTION = 'reviews';

class FirebaseVocabularyService {
  private vocabularyCollection(userId: string) {
    return firestore().collection(USERS_COLLECTION).doc(userId).collection(VOCABULARY_COLLECTION);
  }

  private reviewsCollection(userId: string) {
    return firestore().collection(USERS_COLLECTION).doc(userId).collection(REVIEWS_COLLECTION);
  }

  async getVocabulary(userId: string): Promise<VocabularyItem[]> {
    const snapshot = await this.vocabularyCollection(userId).get();
    return snapshot.docs.map(doc => doc.data() as VocabularyItem);
  }

  async getReviews(userId: string): Promise<ReviewSchedule[]> {
    const snapshot = await this.reviewsCollection(userId).get();
    return snapshot.docs.map(doc => doc.data() as ReviewSchedule);
  }

  async upsertVocabularyItems(userId: string, items: VocabularyItem[]): Promise<void> {
    if (items.length === 0) {
      return;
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

    await batch.commit();
  }

  async upsertReviewSchedules(userId: string, reviews: ReviewSchedule[]): Promise<void> {
    if (reviews.length === 0) {
      return;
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

    await batch.commit();
  }
}

export const firebaseVocabularyService = new FirebaseVocabularyService();
