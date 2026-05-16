import auth, { type FirebaseAuthTypes } from '@react-native-firebase/auth';
import { Logger } from '@utils/logger';

class FirebaseAuthService {
  async signIn(email: string, password: string): Promise<FirebaseAuthTypes.UserCredential> {
    return auth().signInWithEmailAndPassword(email.trim(), password);
  }

  async signOut(): Promise<void> {
    await auth().signOut();
  }

  getCurrentUser(): FirebaseAuthTypes.User | null {
    return auth().currentUser;
  }

  get currentUserId(): string | null {
    return auth().currentUser?.uid ?? null;
  }

  onAuthStateChanged(callback: (user: FirebaseAuthTypes.User | null) => void): () => void {
    return auth().onAuthStateChanged(user => {
      Logger.info('Firebase auth state changed', user?.uid ?? 'signed-out', 'FirebaseAuth');
      callback(user);
    });
  }
}

export const firebaseAuthService = new FirebaseAuthService();
