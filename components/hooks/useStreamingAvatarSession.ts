import StreamingAvatar, {
  ConnectionQuality,
  StartAvatarRequest,
  StreamingEvents,
} from "@heygen/streaming-avatar";
import { useCallback, useRef } from "react";

import {
  StreamingAvatarSessionState,
  useStreamingAvatarContext,
} from "./context";
import { useMessageHistory } from "./useMessageHistory";

export const useStreamingAvatarSession = () => {
  const {
    avatarRef,
    basePath,
    sessionState,
    setSessionState,
    stream,
    setStream,
    setIsAvatarTalking,
    setConnectionQuality,
    clearMessages,
  } = useStreamingAvatarContext();

  // Add a ref to track the video element for audio control
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  useMessageHistory();

  const init = useCallback(
    (token: string) => {
      avatarRef.current = new StreamingAvatar({
        token,
        basePath: basePath,
      });

      return avatarRef.current;
    },
    [basePath, avatarRef],
  );

  const handleStream = useCallback(
    ({ detail }: { detail: MediaStream }) => {
      setStream(detail);
      setSessionState(StreamingAvatarSessionState.CONNECTED);
    },
    [setSessionState, setStream],
  );

  // Method to control avatar audio volume
  const setAvatarVolume = useCallback((volume: number, videoElement?: HTMLVideoElement | null) => {
    const target = videoElement || videoElementRef.current;
    if (target) {
      target.volume = Math.max(0, Math.min(1, volume));
      console.log(`Avatar volume set to: ${volume}`);
    } else {
      console.warn('No video element found to set volume');
    }
  }, []);

  const stop = useCallback(async () => {
    console.log('Stopping avatar session...');
    
    // Remove event listeners first
    avatarRef.current?.off(StreamingEvents.STREAM_READY, handleStream);
    avatarRef.current?.off(StreamingEvents.STREAM_DISCONNECTED, stop);
    
    // Clear UI state immediately
    clearMessages();
    setIsAvatarTalking(false);
    setStream(null);
    setSessionState(StreamingAvatarSessionState.INACTIVE);
    
    // Only try to stop avatar if we have a valid session
    if (avatarRef.current && sessionState !== StreamingAvatarSessionState.INACTIVE) {
      try {
        await avatarRef.current.stopAvatar();
        console.log('Avatar session stopped successfully');
      } catch (error) {
        // Handle common errors gracefully
        const errorMessage = (error as Error).message || String(error);
        if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
          console.log('Avatar session was already stopped or token expired');
        } else if (errorMessage.includes('No active session') || errorMessage.includes('session_id')) {
          console.log('No active avatar session to stop');
        } else {
          console.warn('Error stopping avatar session (non-critical):', errorMessage);
        }
        // Don't throw - this is cleanup, so we want it to always succeed
      }
    } else {
      console.log('Avatar session already inactive, no need to stop');
    }
  }, [
    handleStream,
    setSessionState,
    setStream,
    avatarRef,
    clearMessages,
    setIsAvatarTalking,
    sessionState,
  ]);

  const start = useCallback(
    async (config: StartAvatarRequest, token?: string) => {
      if (sessionState !== StreamingAvatarSessionState.INACTIVE) {
        throw new Error("There is already an active session");
      }

      if (!avatarRef.current) {
        if (!token) {
          throw new Error("Token is required");
        }
        init(token);
      }

      if (!avatarRef.current) {
        throw new Error("Avatar is not initialized");
      }

      setSessionState(StreamingAvatarSessionState.CONNECTING);
      avatarRef.current.on(StreamingEvents.STREAM_READY, handleStream);
      avatarRef.current.on(StreamingEvents.STREAM_DISCONNECTED, stop);
      avatarRef.current.on(
        StreamingEvents.CONNECTION_QUALITY_CHANGED,
        ({ detail }: { detail: ConnectionQuality }) =>
          setConnectionQuality(detail),
      );
      avatarRef.current.on(StreamingEvents.AVATAR_START_TALKING, () => {
        setIsAvatarTalking(true);
      });
      avatarRef.current.on(StreamingEvents.AVATAR_STOP_TALKING, () => {
        setIsAvatarTalking(false);
      });

      await avatarRef.current.createStartAvatar(config);

      return avatarRef.current;
    },
    [
      init,
      handleStream,
      stop,
      setSessionState,
      avatarRef,
      sessionState,
      setConnectionQuality,
      setIsAvatarTalking,
    ],
  );

  return {
    avatarRef,
    sessionState,
    stream,
    initAvatar: init,
    startAvatar: start,
    stopAvatar: stop,
    setAvatarVolume,
    videoElementRef,
  };
};
