import AsyncStorage from '@react-native-async-storage/async-storage';
import { Logger } from './logger';

/**
 * Type-safe AsyncStorage wrapper.
 * All methods are fire-and-forget safe — they log errors instead of throwing.
 */
export const Storage = {
  /**
   * Store a serialisable value. Objects are JSON-encoded automatically.
   */
  async set<T>(key: string, value: T): Promise<boolean> {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      Logger.error(`Storage.set failed for key "${key}"`, error, 'Storage');
      return false;
    }
  },

  /**
   * Retrieve a value. Returns `null` if not found or on error.
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value === null) return null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as unknown as T;
      }
    } catch (error) {
      Logger.error(`Storage.get failed for key "${key}"`, error, 'Storage');
      return null;
    }
  },

  /** Remove a single key */
  async remove(key: string): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      Logger.error(`Storage.remove failed for key "${key}"`, error, 'Storage');
      return false;
    }
  },

  /** Wipe all stored data (use with caution) */
  async clear(): Promise<boolean> {
    try {
      await AsyncStorage.clear();
      return true;
    } catch (error) {
      Logger.error('Storage.clear failed', error, 'Storage');
      return false;
    }
  },

  /** Check whether a key exists */
  async has(key: string): Promise<boolean> {
    const value = await AsyncStorage.getItem(key);
    return value !== null;
  },
};
