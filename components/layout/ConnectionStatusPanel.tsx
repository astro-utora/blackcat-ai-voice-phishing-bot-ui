import { StreamingAvatarSessionState, CallState } from "../hooks";

interface ConnectionStatusPanelProps {
  sessionState: StreamingAvatarSessionState;
  isWebSocketConnected: boolean;
  isWebSocketConnecting: boolean;
  connectionError: string | null;
  callState: CallState;
  hasHadActiveSession: boolean;
}

export function ConnectionStatusPanel({
  sessionState,
  isWebSocketConnected,
  isWebSocketConnecting,
  connectionError,
  callState,
  hasHadActiveSession,
}: ConnectionStatusPanelProps) {
  return (
    <div className="bg-white border border-gray-300 rounded-xl p-4">
      <h3 className="text-sm font-medium text-gray-900 mb-2">Connection Status</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Avatar Session:</span>
          <span className={`capitalize ${
            sessionState === StreamingAvatarSessionState.CONNECTED ? 'text-green-400' : 
            sessionState === StreamingAvatarSessionState.CONNECTING ? 'text-yellow-400' : 
            !callState.is_active && hasHadActiveSession ? 'text-amber-400' :
            'text-gray-600'
          }`}>
            {!callState.is_active && hasHadActiveSession ? 'Call Ended' : sessionState}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">WebSocket Status:</span>
          <span className={`${
            isWebSocketConnected ? 'text-green-400' : 
            isWebSocketConnecting ? 'text-yellow-400' :
            connectionError ? 'text-red-400' : 
            !callState.is_active && hasHadActiveSession ? 'text-amber-400' :
            'text-gray-600'
          }`}>
            {isWebSocketConnected ? 'Connected' : 
             isWebSocketConnecting ? 'Connecting...' :
             connectionError ? 'Error' : 
             !callState.is_active && hasHadActiveSession ? 'Call Ended' :
             'Disconnected'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Call Active:</span>
          <span className={callState.is_active ? 'text-green-400' : 'text-gray-600'}>
            {callState.is_active ? 'Yes' : 'No'}
          </span>
        </div>
      </div>
      {connectionError && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-xs">
          {connectionError}
        </div>
      )}
    </div>
  );
}