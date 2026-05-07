import { RefObject } from "react";
import { StreamingAvatarSessionState } from "../hooks";
import { AvatarVideo } from "./AvatarVideo";
import { LoadingIcon } from "../ui/Icons";
import { Button } from "../ui/Button";

interface AvatarSectionProps {
  sessionState: StreamingAvatarSessionState;
  mediaStreamRef: RefObject<HTMLVideoElement | null>;
  isStartingSession: boolean;
  onInterruptAvatar: () => void;
  onStopAvatarSession: () => void;
  onStartAvatarSession: () => void;
}

export function AvatarSection({
  sessionState,
  mediaStreamRef,
  isStartingSession,
  onInterruptAvatar,
  onStopAvatarSession,
  onStartAvatarSession,
}: AvatarSectionProps) {
  return (
    <div className="flex flex-col h-full rounded-xl bg-gradient-to-b from-gray-100 to-gray-200 overflow-hidden shadow-xl border border-gray-300">
      <div className="relative flex-1 overflow-hidden flex flex-col items-center justify-center min-h-[400px]">
        {sessionState !== StreamingAvatarSessionState.INACTIVE ? (
          <AvatarVideo ref={mediaStreamRef} />
        ) : (
          <div className="flex flex-col items-center gap-4">
            <LoadingIcon />
            <span className="text-gray-700 text-lg font-medium">Connecting to avatar...</span>
            <div className="text-sm text-gray-600">Preparing DEF CON demo...</div>
          </div>
        )}
      </div>
      
      {/* Avatar Controls - Enhanced for booth demo */}
      <div className="flex flex-col gap-4 items-center justify-center p-6 border-t border-gray-300 w-full bg-gray-50">
        {sessionState === StreamingAvatarSessionState.CONNECTED ? (
          <div className="flex flex-row gap-4 w-full">
            <Button
              onClick={onInterruptAvatar}
              className="flex-1 !bg-red-600 hover:!bg-red-700 !py-3 !text-base !font-semibold shadow-lg"
            >
              🛑 Interrupt Avatar
            </Button>
            <Button
              onClick={onStopAvatarSession}
              className="flex-1 !bg-gray-600 hover:!bg-gray-700 !py-3 !text-base !font-semibold shadow-lg"
            >
              ⏹️ End Session
            </Button>
          </div>
        ) : sessionState === StreamingAvatarSessionState.CONNECTING ? (
          <div className="flex flex-col items-center gap-3">
            <LoadingIcon />
            <span className="text-gray-700 text-lg font-medium">Starting avatar session...</span>
            <div className="text-sm text-gray-600">This may take a moment</div>
          </div>
        ) : (
          <Button
            onClick={onStartAvatarSession}
            disabled={isStartingSession}
            className="w-full !py-4 !text-lg !font-bold shadow-lg bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
          >
            {isStartingSession ? '⏳ Starting Avatar...' : '🚀 Start Avatar Session'}
          </Button>
        )}
      </div>
    </div>
  );
}