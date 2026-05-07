import { useCallback, useRef } from 'react';

// Development logging utility
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

interface WebSocketMessage {
  type: string;
  phone_number?: string;
  data?: any;
  timestamp: number;
}

type MessageHandler = (message: WebSocketMessage) => void;

export const useWebSocketMessages = () => {
  // Store message handlers by type
  const messageHandlers = useRef<Record<string, MessageHandler>>({});

  // Register a handler for a specific message type
  const registerHandler = useCallback((type: string, handler: MessageHandler) => {
    messageHandlers.current[type] = handler;
  }, []);

  // Unregister a handler for a specific message type
  const unregisterHandler = useCallback((type: string) => {
    delete messageHandlers.current[type];
  }, []);

  // Process incoming WebSocket message (preserving original parsing logic)
  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      log.debug('Backend WebSocket message:', message);
      
      const handler = messageHandlers.current[message.type];
      if (handler) {
        handler(message);
      } else {
        log.warn('Unknown backend message type:', message.type);
      }
    } catch (error) {
      log.error('Error parsing WebSocket message:', error);
    }
  }, []);

  // Clear all handlers
  const clearHandlers = useCallback(() => {
    messageHandlers.current = {};
  }, []);

  return {
    registerHandler,
    unregisterHandler,
    handleMessage,
    clearHandlers,
  };
};