import { useCallback, useEffect, useRef, useState } from 'react';

// Development logging utility (keeping same as original)
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

interface UseWebSocketConnectionProps {
  url: string;
  autoConnect?: boolean;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: Event) => void;
  onMessage?: (event: MessageEvent) => void;
}

export const useWebSocketConnection = ({
  url,
  autoConnect = false,
  onOpen,
  onClose,
  onError,
  onMessage,
}: UseWebSocketConnectionProps) => {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  // Message queue for when WebSocket is not ready (preserving original behavior)
  const messageQueueRef = useRef<any[]>([]);
  
  // Cleanup refs
  const isDisconnectingRef = useRef(false);

  const connect = useCallback(() => {
    if (ws) {
      log.info('WebSocket already connected');
      return;
    }

    log.info('Connecting to WebSocket:', url);
    setIsConnecting(true);
    setConnectionError(null);
    
    try {
      const websocket = new WebSocket(url);
      
      websocket.onopen = () => {
        log.info('WebSocket connected');
        setIsConnected(true);
        setIsConnecting(false);
        setConnectionError(null);
        
        // Process any queued messages (preserving original behavior)
        setTimeout(() => {
          if (messageQueueRef.current.length > 0) {
            log.debug(`Processing ${messageQueueRef.current.length} queued messages`);
            while (messageQueueRef.current.length > 0) {
              const message = messageQueueRef.current.shift();
              websocket.send(JSON.stringify(message));
            }
          }
        }, 100);
        
        onOpen?.();
      };
      
      websocket.onmessage = (event) => {
        onMessage?.(event);
      };
      
      websocket.onclose = (event) => {
        log.info('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        setIsConnecting(false);
        setWs(null);
        
        // Clear connection errors if it was a clean disconnect (preserving original logic)
        if (event.code === 1000) {
          setConnectionError(null);
          log.info('Clean WebSocket disconnect');
        } else {
          const errorMsg = `WebSocket closed unexpectedly: ${event.reason || 'Unknown reason'} (Code: ${event.code})`;
          setConnectionError(errorMsg);
          log.error(errorMsg);
        }
        
        onClose?.(event);
      };
      
      websocket.onerror = (error) => {
        log.error('WebSocket error:', error);
        setIsConnecting(false);
        setConnectionError('WebSocket connection error');
        onError?.(error);
      };
      
      setWs(websocket);
    } catch (error) {
      log.error('Failed to create WebSocket connection:', error);
      setIsConnecting(false);
      setConnectionError('Failed to create WebSocket connection');
    }
  }, [url, ws, onOpen, onMessage, onClose, onError]);

  const disconnect = useCallback(() => {
    // Prevent multiple simultaneous disconnects (preserving original guard)
    if (isDisconnectingRef.current) {
      log.debug('Disconnect already in progress, skipping');
      return;
    }
    
    isDisconnectingRef.current = true;
    log.info('Disconnecting from WebSocket');
    
    try {
      if (ws) {
        ws.close(1000, 'User disconnected');
        setWs(null);
        setIsConnected(false);
        setIsConnecting(false);
        
        // Clear message queue on disconnect (preserving original behavior)
        messageQueueRef.current = [];
      }
    } finally {
      // Reset the guard after a short delay (preserving original timing)
      setTimeout(() => {
        isDisconnectingRef.current = false;
      }, 100);
    }
  }, [ws]);

  // Send message with queuing support (preserving original behavior)
  const sendMessage = useCallback((message: any) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    } else if (isConnected) {
      // Queue message if we're connected but WebSocket isn't ready
      log.debug('Queueing message for later delivery:', message.type);
      messageQueueRef.current.push(message);
    } else {
      log.warn('WebSocket not connected, cannot send message');
    }
  }, [ws, isConnected]);

  // Auto-connect effect (preserving original behavior)
  useEffect(() => {
    if (autoConnect && !ws && !isConnected) {
      connect();
    }
  }, [autoConnect, connect, ws, isConnected]);

  // Cleanup on unmount (preserving original behavior)
  useEffect(() => {
    return () => {
      if (ws) {
        ws.close(1000, 'Component unmounted');
      }
    };
  }, []); // Empty dependency array to only run on mount/unmount

  return {
    ws,
    isConnected,
    isConnecting,
    connectionError,
    connect,
    disconnect,
    sendMessage,
  };
};