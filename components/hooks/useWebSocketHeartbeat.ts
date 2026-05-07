import { useCallback, useEffect, useRef, useState } from 'react';

// Development logging utility
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

interface UseWebSocketHeartbeatProps {
  ws: WebSocket | null;
  isConnected: boolean;
  interval?: number;
}

export const useWebSocketHeartbeat = ({
  ws,
  isConnected,
  interval = 30000, // 30 seconds (preserving original timing)
}: UseWebSocketHeartbeatProps) => {
  const [lastPingTime, setLastPingTime] = useState<number | null>(null);
  
  // Ping interval ref (preserving original ref usage)
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stop ping interval (preserving original function)
  const stopPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  // Start ping interval (preserving original logic)
  const startPingInterval = useCallback(() => {
    stopPingInterval();
    pingIntervalRef.current = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, interval);
  }, [stopPingInterval, ws, interval]);

  // Handle pong response (preserving original behavior)
  const handlePong = useCallback(() => {
    setLastPingTime(Date.now());
    log.debug('Received pong from backend');
  }, []);

  // Start/stop ping based on connection status
  useEffect(() => {
    if (isConnected && ws) {
      startPingInterval();
    } else {
      stopPingInterval();
    }

    // Cleanup on unmount or connection change
    return () => {
      stopPingInterval();
    };
  }, [isConnected, ws, startPingInterval, stopPingInterval]);

  return {
    lastPingTime,
    startPingInterval,
    stopPingInterval,
    handlePong,
  };
};