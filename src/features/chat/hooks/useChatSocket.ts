import { useEffect, useCallback, useState } from 'react';
import { socketManager } from '@services/socket';
import { useAppSelector } from '@hooks/useAppSelector';
import { Logger } from '@utils/logger';

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

/**
 * Example hook: real-time chat over Socket.io.
 *
 * Usage:
 *   const { messages, sendMessage, isConnected } = useChatSocket(roomId);
 */
export const useChatSocket = (roomId: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const user = useAppSelector(state => state.auth.user);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      await socketManager.connect();
      if (!mounted) return;

      setIsConnected(socketManager.isConnected);

      // Join the chat room
      socketManager.emit('room:join', { roomId });

      // Listen for new messages
      socketManager.on('message:new', (message: unknown) => {
        if (!mounted) return;
        setMessages(prev => [...prev, message as ChatMessage]);
      });

      // Track connection state
      socketManager.on('connect', () => mounted && setIsConnected(true));
      socketManager.on('disconnect', () => mounted && setIsConnected(false));
    };

    init().catch(err => Logger.error('useChatSocket init failed', err, 'ChatSocket'));

    return () => {
      mounted = false;
      socketManager.emit('room:leave', { roomId });
      socketManager.off('message:new');
      socketManager.off('connect');
      socketManager.off('disconnect');
    };
  }, [roomId]);

  const sendMessage = useCallback(
    (text: string) => {
      if (!user) return;
      socketManager.emit('message:send', {
        roomId,
        text,
        senderId: user.id,
      });
    },
    [roomId, user],
  );

  return { messages, sendMessage, isConnected };
};
