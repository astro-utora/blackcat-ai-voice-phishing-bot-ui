export { useStreamingAvatarSession } from "./useStreamingAvatarSession";
export { useBackendWebSocket } from "./useBackendWebSocket";
export { useConnectionQuality } from "./useConnectionQuality";
export { useMessageHistory } from "./useMessageHistory";
export { useInterrupt } from "./useInterrupt";
export { useAudioPlayer } from "./useAudioPlayer";

// Modular WebSocket hooks (can be used independently if needed)
export { useWebSocketConnection } from "./useWebSocketConnection";
export { useWebSocketMessages } from "./useWebSocketMessages";
export { useAvatarSpeechQueue } from "./useAvatarSpeechQueue";
export { useWebSocketReconnection } from "./useWebSocketReconnection";
export { useWebSocketHeartbeat } from "./useWebSocketHeartbeat";
export {
  StreamingAvatarSessionState,
  StreamingAvatarProvider,
  useStreamingAvatarContext,
  MessageSender,
  type Message,
  type CallState,
} from "./context";
