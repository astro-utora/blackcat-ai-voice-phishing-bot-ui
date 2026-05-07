import { useCallback, useRef, useState } from 'react';

// Development logging utility
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

interface UseWebSocketReconnectionProps {
  connect: () => void;
  maxAttempts?: number;
  baseDelay?: number;
  autoReconnect?: boolean;
}

export const useWebSocketReconnection = ({
  connect,
  maxAttempts = 5,
  baseDelay = 1000,
  autoReconnect = true,
}: UseWebSocketReconnectionProps) => {
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [isReconnecting, setIsReconnecting] = useState(false);
  
  // Timeout ref for cleanup (preserving original behavior)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear reconnection timeout (preserving original function)
  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  // Attempt reconnection with exponential backoff (preserving original logic)
  const attemptReconnect = useCallback(() => {
    if (!autoReconnect) {
      log.debug('Auto-reconnect is disabled');
      return;
    }

    if (reconnectAttempts >= maxAttempts) {
      log.error('Max reconnection attempts reached');
      setIsReconnecting(false);
      return;
    }
    
    const delay = baseDelay * Math.pow(2, reconnectAttempts); // Exponential backoff
    setIsReconnecting(true);
    setReconnectAttempts(prev => prev + 1);
    
    log.info(`Attempting reconnection ${reconnectAttempts + 1}/${maxAttempts} in ${delay}ms...`);
    
    reconnectTimeoutRef.current = setTimeout(() => {
      connect();
    }, delay);
  }, [reconnectAttempts, maxAttempts, baseDelay, autoReconnect, connect]);

  // Reset reconnection attempts on successful connection (preserving original behavior)
  const resetAttempts = useCallback(() => {
    setReconnectAttempts(0);
    setIsReconnecting(false);
    clearReconnectTimeout();
  }, [clearReconnectTimeout]);

  // Stop reconnection attempts
  const stopReconnecting = useCallback(() => {
    setIsReconnecting(false);
    clearReconnectTimeout();
  }, [clearReconnectTimeout]);

  return {
    reconnectAttempts,
    isReconnecting,
    attemptReconnect,
    resetAttempts,
    stopReconnecting,
    clearReconnectTimeout,
  };
};