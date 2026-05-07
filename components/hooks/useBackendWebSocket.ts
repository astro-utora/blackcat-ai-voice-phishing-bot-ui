import { useCallback, useEffect, useRef } from 'react';
import { useStreamingAvatarContext, Message, MessageSender } from './context';
import { useWebSocketConnection } from './useWebSocketConnection';
import { useWebSocketMessages } from './useWebSocketMessages';
import { useAvatarSpeechQueue } from './useAvatarSpeechQueue';
import { useWebSocketReconnection } from './useWebSocketReconnection';
import { useWebSocketHeartbeat } from './useWebSocketHeartbeat';
import { useAudioPlayer } from './useAudioPlayer';

// Development logging utility
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

// Generate unique message IDs with collision resistance (preserving original function)
const generateMessageId = (timestamp: number, role: string, content: string): string => {
  const contentHash = content.split('').reduce((hash, char) => {
    return ((hash << 5) - hash) + char.charCodeAt(0);
  }, 0);
  
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  
  return `${timestamp}-${role}-${Math.abs(contentHash)}-${randomSuffix}`;
};

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface WebSocketMessage {
  type: string;
  phone_number?: string;
  call_id?: string;
  data?: any;
  timestamp: number;
}

interface AudioChunkData {
  audio: string;  // Base64 encoded audio data
  direction: 'inbound' | 'outbound';
  timestamp: number;
}

interface AudioChunkMessage extends WebSocketMessage {
  type: 'audio_chunk';
  call_id: string;
  data: AudioChunkData;
}

interface CallEvent {
  type: 'call_started' | 'call_ended';
  phone_number?: string;
  persona_id?: string;
  pretext_id?: string;
  duration?: number;
  total_messages?: number;
  timestamp: number;
}

interface UseBackendWebSocketProps {
  phone_number?: string;
  autoConnect?: boolean;
  backendUrl?: string;
  onAvatarSessionStop?: () => Promise<void> | void;
  enableAudioPlayback?: boolean;
  muteAvatarSpeech?: boolean;  // Mute avatar TTS while keeping animation
}

export const useBackendWebSocket = ({ 
  phone_number, 
  autoConnect = false,
  backendUrl = process.env.NEXT_PUBLIC_BACKEND_WS_URL || 'ws://127.0.0.1:8000',
  onAvatarSessionStop,
  enableAudioPlayback = true,
  muteAvatarSpeech = false
}: UseBackendWebSocketProps) => {
  const { 
    avatarRef, 
    addMessage, 
    clearMessages, 
    callState,
    setCallState
  } = useStreamingAvatarContext();
  
  // Track processed messages to avoid duplicates (preserving original logic)
  const lastProcessedTimestamp = useRef<number>(0);
  
  // Use ref to store the callback to avoid dependency issues (preserving original pattern)
  const onAvatarSessionStopRef = useRef(onAvatarSessionStop);
  onAvatarSessionStopRef.current = onAvatarSessionStop;

  // Generate WebSocket endpoint URL (preserving original function)
  const getWebSocketUrl = useCallback(() => {
    if (phone_number) {
      return `${backendUrl}/ws/conversation/${phone_number}`;
    }
    return `${backendUrl}/ws/conversation`;
  }, [phone_number, backendUrl]);

  const websocketUrl = getWebSocketUrl();

  // Initialize all the smaller hooks
  const { 
    ws, 
    isConnected, 
    isConnecting,
    connectionError, 
    connect, 
    disconnect: baseDisconnect, 
    sendMessage 
  } = useWebSocketConnection({
    url: websocketUrl,
    autoConnect: false, // We'll handle auto-connect logic
  });

  const { registerHandler, handleMessage } = useWebSocketMessages();
  const { makeAvatarSpeak, interruptAvatar, clearQueue } = useAvatarSpeechQueue();
  const { attemptReconnect, resetAttempts, isReconnecting, reconnectAttempts } = useWebSocketReconnection({
    connect,
    maxAttempts: 5,
    baseDelay: 1000,
    autoReconnect: autoConnect,
  });
  const { lastPingTime, handlePong } = useWebSocketHeartbeat({
    ws,
    isConnected,
    interval: 30000,
  });
  
  // Initialize audio player for audio chunk playback
  const { 
    playAudioChunk, 
    isInitialized: isAudioInitialized, 
    isPlaying: isAudioPlaying,
    error: audioError 
  } = useAudioPlayer({
    sampleRate: 16000,
    enabled: enableAudioPlayback,
  });

  // Enhanced disconnect with avatar session cleanup (preserving original logic)
  const disconnect = useCallback(async (shouldStopAvatar = false) => {
    log.info('Disconnecting from backend WebSocket', { shouldStopAvatar });
    
    try {
      // Stop avatar session first if requested (preserving original order)
      if (shouldStopAvatar && onAvatarSessionStopRef.current) {
        try {
          log.info('Stopping avatar session before WebSocket disconnect');
          await onAvatarSessionStopRef.current();
        } catch (error) {
          log.error('Error stopping avatar session:', error);
        }
      }
      
      // Clear avatar-related state immediately (preserving original cleanup)
      clearQueue();
      
      // Disconnect WebSocket
      baseDisconnect();
    } catch (error) {
      log.error('Error during disconnect:', error);
    }
  }, [baseDisconnect, clearQueue]);

  // Handle individual conversation updates (preserving original logic)
  const handleConversationUpdate = useCallback((data: ConversationMessage) => {
    log.debug('Conversation update received:', {
      role: data.role,
      content: data.content,
      timestamp: data.timestamp
    });
    
    // Create unique message ID for better duplicate detection (preserving original function)
    const messageId = generateMessageId(data.timestamp, data.role, data.content);
    
    // Check against processed messages by timestamp (preserving original duplicate prevention)
    if (data.timestamp <= lastProcessedTimestamp.current) {
      log.debug('Skipping duplicate/old message by timestamp:', data.content.substring(0, 50));
      return;
    }
    
    // Update last processed timestamp
    lastProcessedTimestamp.current = data.timestamp;

    // Convert backend message format to internal format (preserving original conversion)
    const message: Message = {
      id: messageId,
      sender: data.role === 'user' ? MessageSender.USER : MessageSender.ASSISTANT,
      content: data.content,
      timestamp: data.timestamp,
    };

    log.debug('Adding message to history:', message);
    addMessage(message);

    // If this is an assistant message, make the avatar speak (with mute option for animation only)
    if (data.role === 'assistant' && avatarRef.current) {
      if (muteAvatarSpeech) {
        log.info('Assistant message detected, animating avatar without speech (audio chunks only)');
        makeAvatarSpeak(data.content, { muted: true });
      } else {
        log.info('Assistant message detected, queuing avatar speech...');
        makeAvatarSpeak(data.content);
      }
    } else if (data.role === 'assistant') {
      log.error('Assistant message received but avatarRef is null!');
    } else {
      log.debug('User message, no avatar speech needed');
    }
  }, [addMessage, makeAvatarSpeak, avatarRef, muteAvatarSpeech]);

  // Handle conversation history (preserving original logic)
  const handleConversationHistory = useCallback((history: ConversationMessage[]) => {
    log.info('Loading conversation history:', history.length, 'messages');
    
    // Clear existing messages
    clearMessages();
    
    // Convert and add all historical messages (preserving original conversion)
    history.forEach((msg) => {
      const message: Message = {
        id: generateMessageId(msg.timestamp, msg.role, msg.content),
        sender: msg.role === 'user' ? MessageSender.USER : MessageSender.ASSISTANT,
        content: msg.content,
        timestamp: msg.timestamp,
      };
      addMessage(message);
    });

    // Update last processed timestamp to most recent message (preserving original logic)
    if (history.length > 0) {
      lastProcessedTimestamp.current = Math.max(...history.map(msg => msg.timestamp));
    }
  }, [addMessage, clearMessages]);

  // Handle audio chunk events 
  const handleAudioChunk = useCallback((message: AudioChunkMessage) => {
    if (!enableAudioPlayback) {
      log.debug('Audio playback disabled, skipping audio chunk');
      return;
    }

    const { audio, direction, timestamp } = message.data;
    const callId = message.call_id;

    log.debug('Audio chunk received:', {
      callId,
      direction,
      audioLength: audio.length,
      timestamp,
      isAudioInitialized,
    });

    // Play audio chunk immediately
    if (isAudioInitialized) {
      playAudioChunk(audio, direction).catch((error) => {
        log.error('Failed to play audio chunk:', error);
      });
    } else {
      log.warn('Audio player not initialized, skipping audio chunk playback');
    }
  }, [enableAudioPlayback, isAudioInitialized, playAudioChunk]);

  // Handle call events (preserving original logic)
  const handleCallEvent = useCallback((event: CallEvent) => {
    log.info('Call event received:', event);
    
    if (event.type === 'call_started') {
      log.info('Call started - resetting conversation state');
      setCallState({
        phone_number: event.phone_number || null,
        is_active: true,
      });
      // Reset conversation when new call starts (preserving original behavior)
      clearMessages();
      lastProcessedTimestamp.current = 0;
    } else if (event.type === 'call_ended') {
      log.info('Call ended - cleaning up avatar and WebSocket');
      
      // Update call state to inactive first (preserving original order)
      setCallState({ 
        phone_number: callState.phone_number,
        is_active: false 
      });
      
      // Properly disconnect with avatar session cleanup (preserving original timing)
      setTimeout(async () => {
        log.info('Initiating full cleanup after call ended');
        await disconnect(true); // Pass true to stop avatar session
      }, 500); // Reduced from 1000ms to 500ms (preserving original timing)
    }
  }, [setCallState, clearMessages, disconnect, callState]);

  // Register all message handlers (preserving all original handlers)
  useEffect(() => {
    registerHandler('connection_established', (message: WebSocketMessage) => {
      log.info('Backend connection established for phone:', message.phone_number);
      if (message.phone_number) {
        setCallState({ 
          phone_number: message.phone_number,
          is_active: true 
        });
      }
    });

    registerHandler('conversation_update', (message: WebSocketMessage) => {
      handleConversationUpdate(message.data);
    });

    registerHandler('conversation_history', (message: WebSocketMessage) => {
      handleConversationHistory(message.data.history);
    });

    registerHandler('call_event', (message: WebSocketMessage) => {
      handleCallEvent(message.data);
    });

    registerHandler('pong', () => {
      handlePong();
    });

    registerHandler('error', (message: WebSocketMessage) => {
      log.error('Backend WebSocket error:', message.data);
    });

    registerHandler('audio_chunk', (message: WebSocketMessage) => {
      handleAudioChunk(message as AudioChunkMessage);
    });

  }, [registerHandler, setCallState, handleConversationUpdate, handleConversationHistory, handleCallEvent, handlePong, handleAudioChunk]);

  // Set up WebSocket message handling
  useEffect(() => {
    if (!ws) return;

    ws.addEventListener('message', handleMessage);
    
    return () => {
      ws.removeEventListener('message', handleMessage);
    };
  }, [ws, handleMessage]);

  // Handle reconnection on connection loss (preserving original reconnection logic)
  useEffect(() => {
    if (!isConnected && autoConnect && !isReconnecting && reconnectAttempts < 5) {
      // Only attempt reconnection if it was an unexpected disconnection
      if (ws && ws.readyState === WebSocket.CLOSED) {
        attemptReconnect();
      }
    }
  }, [isConnected, autoConnect, isReconnecting, reconnectAttempts, attemptReconnect, ws]);

  // Reset reconnection attempts on successful connection (preserving original behavior)
  useEffect(() => {
    if (isConnected) {
      resetAttempts();
    }
  }, [isConnected, resetAttempts]);

  // Auto-connect effect (preserving original auto-connect logic)
  useEffect(() => {
    if (autoConnect && !ws && !isConnected && !isReconnecting) {
      connect();
    }
  }, [autoConnect, connect, ws, isConnected, isReconnecting]);

  // Request conversation history (preserving original function)
  const requestHistory = useCallback(() => {
    if (phone_number) {
      sendMessage({ type: 'get_history', phone_number });
    }
  }, [phone_number, sendMessage]);

  // Request connection status (preserving original function)
  const requestStatus = useCallback(() => {
    sendMessage({ type: 'get_status' });
  }, [sendMessage]);

  return {
    // Connection state (preserving original return interface)
    isConnected,
    isConnecting,
    connectionError,
    lastPingTime,
    isReconnecting,
    reconnectAttempts,
    
    // Connection methods
    connect,
    disconnect: (shouldStopAvatar?: boolean) => disconnect(shouldStopAvatar),
    
    // Communication methods
    sendMessage,
    requestHistory,
    requestStatus,
    
    // Avatar control
    makeAvatarSpeak,
    interruptAvatar,
    
    // Call state
    callState,
    
    // Audio playback state
    isAudioInitialized,
    isAudioPlaying,
    audioError,
  };
};