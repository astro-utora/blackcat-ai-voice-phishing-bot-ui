import StreamingAvatar, {
  ConnectionQuality,
} from "@heygen/streaming-avatar";
import React, { useState } from "react";

export enum StreamingAvatarSessionState {
  INACTIVE = "inactive",
  CONNECTING = "connecting",
  CONNECTED = "connected",
}

export enum MessageSender {
  USER = "user",
  ASSISTANT = "assistant",
}

export interface Message {
  id: string;
  sender: MessageSender;
  content: string;
  timestamp: number;
}

// FastAPI WebSocket call state
export interface CallState {
  phone_number: string | null;
  is_active: boolean;
}

type StreamingAvatarContextProps = {
  avatarRef: React.MutableRefObject<StreamingAvatar | null>;
  basePath?: string;

  // Avatar session state
  sessionState: StreamingAvatarSessionState;
  setSessionState: (sessionState: StreamingAvatarSessionState) => void;
  stream: MediaStream | null;
  setStream: (stream: MediaStream | null) => void;

  // Conversation messages from FastAPI websocket
  messages: Message[];
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  clearMessages: () => void;

  // Avatar talking state
  isAvatarTalking: boolean;
  setIsAvatarTalking: (isAvatarTalking: boolean) => void;

  // Connection quality
  connectionQuality: ConnectionQuality;
  setConnectionQuality: (connectionQuality: ConnectionQuality) => void;

  // Call state for websocket
  callState: CallState;
  setCallState: (callState: CallState) => void;
};

const StreamingAvatarContext = React.createContext<StreamingAvatarContextProps>(
  {
    avatarRef: { current: null },
    sessionState: StreamingAvatarSessionState.INACTIVE,
    setSessionState: () => {},
    stream: null,
    setStream: () => {},
    messages: [],
    setMessages: () => {},
    addMessage: () => {},
    clearMessages: () => {},
    isAvatarTalking: false,
    setIsAvatarTalking: () => {},
    connectionQuality: ConnectionQuality.UNKNOWN,
    setConnectionQuality: () => {},
    callState: { phone_number: null, is_active: false },
    setCallState: () => {},
  },
);

StreamingAvatarContext.displayName = 'StreamingAvatarContext';

// Simplified state hooks for FastAPI websocket integration
const useStreamingAvatarSessionState = () => {
  const [sessionState, setSessionState] = useState(
    StreamingAvatarSessionState.INACTIVE,
  );
  const [stream, setStream] = useState<MediaStream | null>(null);

  return {
    sessionState,
    setSessionState,
    stream,
    setStream,
  };
};

const useStreamingAvatarMessageState = () => {
  const [messages, setMessages] = useState<Message[]>([]);

  const addMessage = (message: Message) => {
    setMessages((prev) => [...prev, message]);
  };

  const clearMessages = () => {
    setMessages([]);
  };

  return {
    messages,
    setMessages,
    addMessage,
    clearMessages,
  };
};

const useStreamingAvatarTalkingState = () => {
  const [isAvatarTalking, setIsAvatarTalking] = useState(false);

  return {
    isAvatarTalking,
    setIsAvatarTalking,
  };
};

const useStreamingAvatarConnectionQualityState = () => {
  const [connectionQuality, setConnectionQuality] = useState(
    ConnectionQuality.UNKNOWN,
  );

  return { connectionQuality, setConnectionQuality };
};

const useCallState = () => {
  const [callState, setCallState] = useState<CallState>({
    phone_number: null,
    is_active: false,
  });

  return { callState, setCallState };
};

export const StreamingAvatarProvider = ({
  children,
  basePath,
}: {
  children: React.ReactNode;
  basePath?: string;
}) => {
  const avatarRef = React.useRef<StreamingAvatar>(null);
  const sessionState = useStreamingAvatarSessionState();
  const messageState = useStreamingAvatarMessageState();
  const talkingState = useStreamingAvatarTalkingState();
  const connectionQualityState = useStreamingAvatarConnectionQualityState();
  const callStateHook = useCallState();

  return (
    <StreamingAvatarContext.Provider
      value={{
        avatarRef,
        basePath,
        ...sessionState,
        ...messageState,
        ...talkingState,
        ...connectionQualityState,
        ...callStateHook,
      }}
    >
      {children}
    </StreamingAvatarContext.Provider>
  );
};

export const useStreamingAvatarContext = () => {
  return React.useContext(StreamingAvatarContext);
};
