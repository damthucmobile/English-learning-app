import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { APP_CONFIG } from '@constants/config';
import { SecureStorage } from '@services/storage';
import { Logger } from '@utils/logger';

type EventCallback = (...args: unknown[]) => void;

/**
 * Singleton socket manager.
 * Handles connection lifecycle, auth token injection, and event subscriptions.
 *
 * Usage:
 *   await socketManager.connect();
 *   socketManager.emit('message:send', { roomId, text });
 *   socketManager.on('message:new', handler);
 *   socketManager.disconnect();
 */
class SocketManager {
  private socket: Socket | null = null;
  private readonly listeners: Map<string, Set<EventCallback>> = new Map();

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // ---------------------------------------------------------------------------
  // Connection
  // ---------------------------------------------------------------------------
  async connect(): Promise<void> {
    if (this.socket?.connected) {
      Logger.warn('Socket already connected', null, 'Socket');
      return;
    }

    const token = await SecureStorage.getAccessToken();

    this.socket = io(APP_CONFIG.SOCKET_URL, {
      auth: { token }, // Server reads socket.handshake.auth.token
      transports: ['websocket'], // Skip long-polling for mobile performance
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10_000,
    });

    this.setupDefaultListeners();
    Logger.info('Socket connecting…', { url: APP_CONFIG.SOCKET_URL }, 'Socket');
  }

  disconnect(): void {
    if (!this.socket) return;
    this.socket.disconnect();
    this.socket = null;
    Logger.info('Socket disconnected', null, 'Socket');
  }

  /**
   * Reconnect with a fresh auth token (e.g. after token refresh).
   */
  async reconnect(): Promise<void> {
    this.disconnect();
    await this.connect();
  }

  // ---------------------------------------------------------------------------
  // Emit
  // ---------------------------------------------------------------------------
  emit<T = unknown>(event: string, data?: T): void {
    if (!this.socket?.connected) {
      Logger.warn(`Attempted to emit "${event}" but socket is not connected`, null, 'Socket');
      return;
    }
    this.socket.emit(event, data);
    Logger.debug(`↑ emit: ${event}`, data, 'Socket');
  }

  /**
   * Emit with acknowledgement callback.
   */
  emitWithAck<T = unknown, R = unknown>(event: string, data?: T): Promise<R> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error('Socket not connected'));
        return;
      }
      this.socket.emit(event, data, (response: R) => resolve(response));
      setTimeout(() => reject(new Error(`Ack timeout for event: ${event}`)), 10_000);
    });
  }

  // ---------------------------------------------------------------------------
  // Subscribe
  // ---------------------------------------------------------------------------
  on(event: string, callback: EventCallback): void {
    let eventListeners = this.listeners.get(event);

    if (!eventListeners) {
      eventListeners = new Set<EventCallback>();
      this.listeners.set(event, eventListeners);
    }

    eventListeners.add(callback);
    this.socket?.on(event, callback);
    Logger.debug(`Subscribed to "${event}"`, null, 'Socket');
  }

  off(event: string, callback?: EventCallback): void {
    if (callback) {
      this.listeners.get(event)?.delete(callback);
      this.socket?.off(event, callback);
    } else {
      this.listeners.delete(event);
      this.socket?.off(event);
    }
  }

  /** Remove all listeners (useful on screen unmount) */
  offAll(): void {
    this.listeners.forEach((_, event) => this.socket?.off(event));
    this.listeners.clear();
  }

  // ---------------------------------------------------------------------------
  // Internal
  // ---------------------------------------------------------------------------
  private setupDefaultListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      Logger.info('Socket connected', { id: this.socket?.id }, 'Socket');
      // Re-attach any existing listeners after a reconnect
      this.listeners.forEach((callbacks, event) => {
        callbacks.forEach(cb => this.socket?.on(event, cb));
      });
    });

    this.socket.on('disconnect', reason => {
      Logger.warn('Socket disconnected', { reason }, 'Socket');
    });

    this.socket.on('connect_error', error => {
      Logger.error('Socket connection error', error, 'Socket');
    });

    this.socket.on('reconnect', attempt => {
      Logger.info('Socket reconnected', { attempt }, 'Socket');
    });
  }
}

/** Singleton instance — import and use this across the app */
export const socketManager = new SocketManager();
