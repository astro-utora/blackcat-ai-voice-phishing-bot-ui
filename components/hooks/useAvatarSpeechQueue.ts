import { useCallback, useRef } from 'react';
import { TaskType, TaskMode } from '@heygen/streaming-avatar';
import { useStreamingAvatarContext } from './context';

// Development logging utility
const isDev = process.env.NODE_ENV === 'development';
const log = {
  info: (message: string, ...args: any[]) => isDev && console.log(message, ...args),
  warn: (message: string, ...args: any[]) => isDev && console.warn(message, ...args),
  error: (message: string, ...args: any[]) => console.error(message, ...args),
  debug: (message: string, ...args: any[]) => isDev && console.debug(message, ...args),
};

export const useAvatarSpeechQueue = () => {
  const { avatarRef, setIsAvatarTalking } = useStreamingAvatarContext();
  
  // Queue for managing avatar speech to avoid overlapping (preserving original refs)
  const speechQueueRef = useRef<Array<{ text: string; muted: boolean }>>([]);
  const isProcessingSpeechRef = useRef(false);

  // Process speech queue to handle multiple messages sequentially (preserving original logic)
  const processSpeechQueue = useCallback(async () => {
    if (isProcessingSpeechRef.current || speechQueueRef.current.length === 0) {
      return;
    }
    
    isProcessingSpeechRef.current = true;
    
    while (speechQueueRef.current.length > 0) {
      const speechItem = speechQueueRef.current.shift();
      if (!speechItem) continue;
      
      if (!avatarRef.current) {
        log.error('Avatar ref is null during speech processing');
        break;
      }
      
      try {
        setIsAvatarTalking(true);
        log.debug('Processing queued speech:', speechItem.text.substring(0, 50), 'muted:', speechItem.muted);
        
        // Always call speak - volume is controlled at video element level
        await avatarRef.current.speak({
          text: speechItem.text.trim(),
          taskType: TaskType.REPEAT,
          taskMode: TaskMode.SYNC,
        });
        
        if (speechItem.muted) {
          log.info('Avatar speaking with muted audio (volume controlled at video level):', speechItem.text.substring(0, 30));
        }
        
        log.debug('Queued speech successful');
        // Small delay between messages to avoid overwhelming the avatar (preserving original timing)
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        log.error('Queued speech error:', error);
        setIsAvatarTalking(false);
        break;
      }
    }
    
    setIsAvatarTalking(false);
    isProcessingSpeechRef.current = false;
  }, [avatarRef, setIsAvatarTalking]);

  // Make avatar speak with proper error handling and queuing (preserving original logic)
  const makeAvatarSpeak = useCallback(async (text: string, options?: { muted?: boolean }) => {
    log.debug('makeAvatarSpeak called with text:', text, 'options:', options);
    
    if (!avatarRef.current) {
      log.error('Avatar ref is null - cannot speak');
      return;
    }
    
    if (!text.trim()) {
      log.error('Text is empty or whitespace - cannot speak');
      return;
    }
    
    // Add to queue and process (preserving original behavior)
    speechQueueRef.current.push({ text: text.trim(), muted: options?.muted || false });
    processSpeechQueue();
  }, [avatarRef, processSpeechQueue]);

  // Interrupt avatar speaking and clear queue (preserving original logic)
  const interruptAvatar = useCallback(() => {
    if (avatarRef.current) {
      log.info('Interrupting avatar speech and clearing queue');
      try {
        avatarRef.current.interrupt();
      } catch (error) {
        log.error('Error interrupting avatar:', error);
      }
      setIsAvatarTalking(false);
      
      // Clear the speech queue and stop processing (preserving original behavior)
      speechQueueRef.current = [];
      isProcessingSpeechRef.current = false;
    }
  }, [avatarRef, setIsAvatarTalking]);

  // Clear speech queue without interrupting current speech
  const clearQueue = useCallback(() => {
    speechQueueRef.current = [];
  }, []);

  // Get current queue status
  const getQueueStatus = useCallback(() => ({
    queueLength: speechQueueRef.current.length,
    isProcessing: isProcessingSpeechRef.current,
  }), []);

  return {
    makeAvatarSpeak,
    interruptAvatar,
    clearQueue,
    getQueueStatus,
  };
};