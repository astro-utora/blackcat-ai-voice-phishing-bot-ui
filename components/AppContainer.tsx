import {
  AvatarQuality,
  StreamingEvents,
  VoiceEmotion,
  StartAvatarRequest,
  ElevenLabsModel,
} from "@heygen/streaming-avatar";
import { useEffect, useRef, useState } from "react";
import { useMemoizedFn, useUnmount } from "ahooks";

import { useStreamingAvatarSession } from "./hooks/useStreamingAvatarSession";
import { useBackendWebSocket } from "./hooks/useBackendWebSocket";
import { useInterrupt } from "./hooks/useInterrupt";
import { StreamingAvatarProvider, StreamingAvatarSessionState, useStreamingAvatarContext } from "./hooks";
import { CallInfo } from "./call/CallConfig";
import { ConversationHistory } from "./call/ConversationHistory";
import { SessionConfig } from "./call/SessionConfig";
import { SessionHeader } from "./layout/SessionHeader";
import { CallStatusBanner } from "./call/CallStatusBanner";
import { AvatarSection } from "./avatar/AvatarSection";
import { ConnectionStatusPanel } from "./layout/ConnectionStatusPanel";


import { AVATARS } from "@/app/lib/constants";

const DEFAULT_CONFIG: StartAvatarRequest = {
  quality: AvatarQuality.High,
  avatarName: AVATARS[0].avatar_id,
  knowledgeId: undefined,
  voice: {
    rate: 1.5,
    emotion: VoiceEmotion.EXCITED,
    model: ElevenLabsModel.eleven_flash_v2_5,
  },
  language: "en",
};

function AppContent() {
  const { initAvatar, startAvatar, stopAvatar, sessionState, stream, setAvatarVolume, videoElementRef } =
    useStreamingAvatarSession();
  const { interrupt } = useInterrupt();
  const { clearMessages } = useStreamingAvatarContext();

  const [config, setConfig] = useState<StartAvatarRequest>(DEFAULT_CONFIG);
  const [selectedCall, setSelectedCall] = useState<CallInfo | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [hasHadActiveSession, setHasHadActiveSession] = useState(false);
  const [cleanupInProgress, setCleanupInProgress] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);
  const [isEndingCall, setIsEndingCall] = useState(false);
  const [useAudioChunksOnly, setUseAudioChunksOnly] = useState(true); // Control audio source
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCallEndHandled = useRef<string | null>(null);

  const mediaStream = useRef<HTMLVideoElement>(null);

  const {
    isConnected: isWebSocketConnected,
    isConnecting: isWebSocketConnecting,
    connectionError,
    connect: connectWebSocket,
    disconnect: disconnectWebSocket,
    interruptAvatar,
    callState,
    isAudioInitialized,
    isAudioPlaying,
    audioError,
  } = useBackendWebSocket({
    phone_number: selectedCall?.phone_number,
    autoConnect: false,
    onAvatarSessionStop: stopAvatar, // Pass the avatar stop function for proper coordination
    enableAudioPlayback: useAudioChunksOnly, // Enable audio chunk playback
    muteAvatarSpeech: useAudioChunksOnly, // Mute avatar TTS when using audio chunks
  });

  // Fetch HeyGen access token
  async function fetchAccessToken() {
    try {
      const response = await fetch("/api/get-access-token", {
        method: "POST",
      });
      const token = await response.text();
      console.log("HeyGen Access Token obtained");
      return token;
    } catch (error) {
      console.error("Error fetching access token:", error);
      throw error;
    }
  }

  // Call the place call API
async function placeCall(callInfo: CallInfo) {
  try {
    // Find the selected avatar to get the avatar name for fallback
    const selectedAvatar = AVATARS.find(avatar => avatar.avatar_id === config.avatarName);
    const avatarName = selectedAvatar?.name || "default";
    
    // Get persona_id from personas API based on selected avatar
    let personaId = avatarName; // fallback to avatar name
    try {
      const personasResponse = await fetch('/api/personas');
      if (personasResponse.ok) {
        const personasData = await personasResponse.json();
        const matchingPersona = personasData.personas.find(
          (persona: any) => persona.avatar_id === config.avatarName
        );
        if (matchingPersona) {
          personaId = matchingPersona.id;
        }
      }
    } catch (error) {
      console.warn('Failed to fetch personas for persona_id:', error);
    }

    const requestBody = {
      phone_number: callInfo.phone_number,
      persona_id: personaId,
      pretext_id: callInfo.pretext_id,
      spoof_number: callInfo.spoof_number || "",
      use_random_target: false,
      use_random_spoof: !callInfo.spoof_number, // true if no spoof number selected
      dtmf_digits: callInfo.ivr_digits, // Map ivr_digits to dtmf_digits
      lags: callInfo.lags,
    };

    console.log("Placing call with payload:", requestBody);

    const response = await fetch("/api/place-call", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to place call: ${response.status}`);
    }

    const result = await response.json();
    console.log("Call placed successfully:", result);
    
    // Store the call_id and set call as active after successful placement
    setCurrentCallId(result.call_id);
    setIsCallActive(true);
    
    return result;
  } catch (error) {
    console.error("Error placing call:", error);
    throw error;
  }
}

  // End call API
  async function endCall(callId: string) {
    try {
      setIsEndingCall(true);
      console.log("Ending call with call_id:", callId);

      const response = await fetch(`/api/end-call/${callId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to end call: ${response.status}`);
      }

      const result = await response.json();
      console.log("Call ended successfully:", result);
      
      // Clear call state after successful termination
      setCurrentCallId(null);
      setIsCallActive(false);
      
      return result;
    } catch (error) {
      console.error("Error ending call:", error);
      throw error;
    } finally {
      setIsEndingCall(false);
    }
  }

  // Start avatar session
  const startAvatarSession = useMemoizedFn(async () => {
    if (sessionState !== StreamingAvatarSessionState.INACTIVE) {
      console.log("Avatar session already active");
      return;
    }

    setIsStartingSession(true);
    try {
      const newToken = await fetchAccessToken();
      const avatar = initAvatar(newToken);

      // Set up avatar event listeners
      avatar.on(StreamingEvents.AVATAR_START_TALKING, (e) => {
        console.log("Avatar started talking", e);
      });
      avatar.on(StreamingEvents.AVATAR_STOP_TALKING, (e) => {
        console.log("Avatar stopped talking", e);
      });
      avatar.on(StreamingEvents.STREAM_DISCONNECTED, () => {
        console.log("Avatar stream disconnected");
      });
      avatar.on(StreamingEvents.STREAM_READY, (event) => {
        console.log("Avatar stream ready:", event.detail);
      });

      await startAvatar(config);
      console.log("Avatar session started successfully");
    } catch (error) {
      console.error("Error starting avatar session:", error);
    } finally {
      setIsStartingSession(false);
    }
  });

  // Stop avatar session with graceful error handling
  const stopAvatarSession = useMemoizedFn(async () => {
    console.log("Stopping avatar session gracefully...");
    
    try {
      // End the call via API if we have an active call_id
      if (currentCallId && isCallActive) {
        try {
          await endCall(currentCallId);
          console.log("Call ended via API successfully");
        } catch (error) {
          console.warn("Error ending call via API (continuing with session cleanup):", error);
        }
      }

      // Always disconnect WebSocket first and stop avatar session
      disconnectWebSocketRef.current(true);
      
      // Give a moment for WebSocket to close gracefully
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Only try to stop avatar if there's an active session
      if (sessionState !== StreamingAvatarSessionState.INACTIVE) {
        await stopAvatarRef.current();
        console.log("Avatar session stopped successfully");
      } else {
        console.log("Avatar session already inactive");
      }
    } catch (error) {
      const errorMessage = (error as Error).message || String(error);
      if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
        console.log("Avatar session was already stopped or token expired - this is normal");
      } else {
        console.warn("Error stopping avatar session (continuing cleanup):", errorMessage);
      }
    } finally {
      // Always clear the selected call and reset session tracking
      setSelectedCall(null);
      setIsCallActive(false);
      setCurrentCallId(null);
      setHasHadActiveSession(false);
      setCleanupInProgress(false);
      console.log("🏠 Returned to call selection");
    }
  });

  // Handle call selection
  const handleCallSelect = async (callInfo: CallInfo) => {
    console.log("Call selected:", callInfo);
    setApiError(null); // Clear any previous errors
    setIsStartingSession(true);

    try {
      // First, place the call via the API
      await placeCall(callInfo);

      // If successful, proceed with the existing flow
      setSelectedCall(callInfo);

      // Start avatar session if not already started
      if (sessionState === StreamingAvatarSessionState.INACTIVE) {
        await startAvatarSession();
      }

      // Note: WebSocket will connect automatically when avatar session becomes CONNECTED
      // See useEffect below that watches sessionState
      // setIsStartingSession(false) is handled in startAvatarSession
    } catch (error) {
      // If place call fails, show error and stay on SessionConfig
      const errorMessage = error instanceof Error ? error.message : 'Failed to place call';
      console.error("Failed to place call:", errorMessage);
      setApiError(errorMessage);
      setIsStartingSession(false);
    }
  };

    // Connect WebSocket only AFTER avatar session is fully connected
  useEffect(() => {
    if (
      selectedCall &&
      sessionState === StreamingAvatarSessionState.CONNECTED &&
      !isWebSocketConnected
    ) {
      console.log('🔗 Avatar session ready, connecting WebSocket...');
      connectWebSocket();
    }
  }, [selectedCall, sessionState, isWebSocketConnected, connectWebSocket]);

  // Track when we have a fully active session (WebSocket connected + call active)
  useEffect(() => {
    if (isWebSocketConnected && callState.is_active && selectedCall) {
      console.log('Session is fully active - tracking for cleanup');
      setHasHadActiveSession(true);
    }
  }, [isWebSocketConnected, callState.is_active, selectedCall]);

  // Store functions in refs to avoid dependency issues
  const disconnectWebSocketRef = useRef(disconnectWebSocket);
  const stopAvatarRef = useRef(stopAvatar);
  disconnectWebSocketRef.current = disconnectWebSocket;
  stopAvatarRef.current = stopAvatar;

  // Handle call end UI updates (WebSocket hook handles actual disconnection)
  useEffect(() => {
    const callKey = selectedCall?.phone_number || 'unknown';
    
    if (!callState.is_active && selectedCall && hasHadActiveSession && !cleanupInProgress) {
      // Prevent handling the same call end multiple times
      if (lastCallEndHandled.current === callKey) {
        console.log('Call end already handled for', callKey, '- skipping');
        return;
      }
      
      console.log('Call ended - WebSocket hook will handle cleanup, just updating UI state');
      lastCallEndHandled.current = callKey;
      setCleanupInProgress(true);
      
      // Clear any existing cleanup timer
      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
      }
      
      // Just wait a bit and then mark cleanup as complete
      // The actual disconnection is handled by the WebSocket hook's call_ended event
      cleanupTimerRef.current = setTimeout(() => {
        console.log("Call cleanup completed - conversation available for review");
        setCleanupInProgress(false);
        cleanupTimerRef.current = null;
      }, 2000); // Reduced timeout since we're not doing heavy cleanup here
    }
    
    // Reset the guard when a new call starts
    if (callState.is_active && selectedCall) {
      lastCallEndHandled.current = null;
    }
  }, [callState.is_active, selectedCall, hasHadActiveSession, cleanupInProgress]);
  
  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current) {
        clearTimeout(cleanupTimerRef.current);
      }
    };
  }, []);

  // Set up video stream
  useEffect(() => {
    if (stream && mediaStream.current) {
      mediaStream.current.srcObject = stream;
      mediaStream.current.onloadedmetadata = () => {
        mediaStream.current!.play();
      };
    }
  }, [mediaStream, stream]);

  // Control avatar volume based on audio mode
  useEffect(() => {
    if (setAvatarVolume && mediaStream.current) {
      const volume = useAudioChunksOnly ? 0 : 1; // Mute avatar when using audio chunks
      setAvatarVolume(volume, mediaStream.current);
      console.log(`Avatar volume set to ${volume} (audio chunks only: ${useAudioChunksOnly})`);
    }
  }, [useAudioChunksOnly, setAvatarVolume, stream]); // Include stream to re-run when video is ready

  // Cleanup on unmount
  useUnmount(() => {
    stopAvatarSession();
  });

  // Show session config if no call is selected or avatar not connected
  if (!selectedCall || sessionState === StreamingAvatarSessionState.INACTIVE) {
    return (
      <SessionConfig
        config={config}
        onConfigChange={setConfig}
        onCallSelect={handleCallSelect}
        isStartingSession={isStartingSession}
        apiError={apiError}
      />
    );
  }

  const handleStartNewCall = () => {
    // Reset for new call
    setSelectedCall(null);
    setIsCallActive(false);
    setHasHadActiveSession(false);
    setCleanupInProgress(false);
    clearMessages();
  };

  // Show full-screen avatar view by default for DEF CON booth (even during loading)
  if (selectedCall) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-gray-100 to-white z-50 flex flex-col">
        {/* Minimal header with controls - responsive design */}
        <div className="absolute top-4 sm:top-6 left-4 sm:left-6 right-4 sm:right-6 z-10 flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-0">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 order-2 sm:order-1">
            <button
              onClick={stopAvatarSession}
              disabled={isEndingCall}
              className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl text-base sm:text-lg font-semibold transition-colors shadow-lg"
            >
              {isEndingCall ? 'Ending Call...' : 'End Call'}
            </button>
            
            {/* Audio Source Toggle */}
            <button
              onClick={() => setUseAudioChunksOnly(!useAudioChunksOnly)}
              className={`px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm sm:text-base font-medium transition-colors shadow-lg ${
                useAudioChunksOnly 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                  : 'bg-white hover:bg-gray-50 text-gray-900 border border-gray-300'
              }`}
              title={useAudioChunksOnly ? 'Using real-time audio chunks' : 'Using avatar text-to-speech'}
            >
              {useAudioChunksOnly ? 'Real Audio' : 'Avatar TTS'}
            </button>
          </div>
          
          {/* Simple live indicator with blinking red light */}
          <div className="flex items-center gap-2 sm:gap-3 bg-white bg-opacity-90 text-gray-900 border border-gray-300 px-4 sm:px-6 py-2 sm:py-3 rounded-lg order-1 sm:order-2">
            <div className="w-2 h-2 sm:w-3 sm:h-3 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-base sm:text-lg font-medium">LIVE</span>
          </div>
        </div>

        {/* Main content area with avatar and conversation history - responsive layout */}
        <div className="flex-1 flex flex-col lg:flex-row p-4 sm:p-6 lg:p-8 pt-20 sm:pt-22 lg:pt-24 gap-4 sm:gap-6 lg:gap-8">
          {/* Avatar section - takes up most of the space */}
          <div className="flex-1 flex items-center justify-center min-h-[300px] lg:min-h-0">
            <div className="w-full h-full max-h-[400px] sm:max-h-[600px] lg:max-h-[900px] aspect-video rounded-xl lg:rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-b from-gray-200 to-gray-100 border border-gray-300">
              {sessionState === StreamingAvatarSessionState.CONNECTED ? (
                <video
                  ref={mediaStream}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                  style={{
                    filter: 'brightness(1.1) contrast(1.05)',
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-900">
                  <div className="flex flex-col items-center gap-4 lg:gap-6">
                    <div className="w-12 h-12 lg:w-16 lg:h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                    <div className="text-center px-4">
                      <div className="text-lg sm:text-xl lg:text-2xl font-bold mb-2">Initializing Avatar...</div>
                      <div className="text-sm sm:text-base lg:text-lg text-gray-600">
                        {sessionState === StreamingAvatarSessionState.CONNECTING ? 'Connecting to avatar service...' : 'Preparing demo...'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Conversation History sidebar - responsive width and height */}
          <div className="w-full lg:w-96 xl:w-[28rem] flex flex-col h-[300px] sm:h-[400px] lg:h-auto">
            <div className="flex-1 overflow-hidden">
              <ConversationHistory 
                className="bg-white bg-opacity-90 border border-gray-300 rounded-xl h-full"
                maxHeight="100%"
                showTimestamps={true}
              />
            </div>
          </div>
        </div>
        
        {/* Footer with branding for booth - responsive */}
        <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 z-10 text-center">
          <div className="bg-white bg-opacity-90 text-gray-900 border border-gray-300 px-4 sm:px-8 py-2 sm:py-4 rounded-lg sm:rounded-xl text-sm sm:text-base lg:text-xl font-bold">
            <span className="block sm:inline">Voice Phishing Simulation Platform</span>
            <span className="hidden sm:inline"> - </span>
            <span className="block sm:inline">DEF CON Demo</span>
          </div>
        </div>
      </div>
    );
  }
}

export default function AppContainer() {
  return (
    <StreamingAvatarProvider basePath={process.env.NEXT_PUBLIC_BASE_API_URL}>
      <AppContent />
    </StreamingAvatarProvider>
  );
}
