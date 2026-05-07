import { StartAvatarRequest, AvatarQuality } from "@heygen/streaming-avatar";
import { CallConfig, CallInfo } from "./CallConfig";
import { Button } from "../ui/Button";
import { useState } from "react";

interface SessionConfigProps {
  config: StartAvatarRequest;
  onConfigChange: (config: StartAvatarRequest) => void;
  onCallSelect: (callInfo: CallInfo) => void;
  isStartingSession: boolean;
  apiError?: string | null;
}

export function SessionConfig({
  config,
  onConfigChange,
  onCallSelect,
  isStartingSession,
  apiError,
}: SessionConfigProps) {
  const [selectedCall, setSelectedCall] = useState<CallInfo | null>(null);

  // Helper function to format text from snake_case to Title Case
  const formatText = (text: string): string => {
    return text
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Helper function to format persona with dash separator
  const formatPersona = (persona: string): string => {
    const words = persona.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1));
    if (words.length > 1) {
      return `${words[0]} - ${words.slice(1).join(' ')}`;
    }
    return words[0];
  };

  const handleCallSelection = (callInfo: CallInfo | null) => {
    setSelectedCall(callInfo);
    
    // Automatically update avatar configuration when call is selected
    if (callInfo && callInfo.avatar_id) {
      onConfigChange({
        ...config,
        avatarName: callInfo.avatar_id,
        quality: AvatarQuality.High
      });
    }
  };

  const handleStartSession = () => {
    if (selectedCall) {
      onCallSelect(selectedCall);
    }
  };

  const isValidToStart = selectedCall && !isStartingSession;

  return (
    <div className="w-full">
      {/* Single Unified Form Container */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden p-8">
        <div className="flex flex-col gap-6 w-full max-w-[550px] mx-auto">
          {/* Sample Call Selection */}
          <CallConfig
            onSelectionChange={handleCallSelection}
            disabled={isStartingSession}
          />

          {/* Start Session Button */}
          <div className="pt-4">
            <Button
              onClick={handleStartSession}
              disabled={!isValidToStart}
              className="w-full text-lg py-3 !bg-gray-800 hover:!bg-gray-900"
            >
              {isStartingSession ? 'Starting Session...' : 'Start Session'}
            </Button>
            
            {/* Error Message */}
            {apiError && (
              <div className="text-center text-sm text-red-600 mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <span className="font-medium">Error:</span> {apiError}
              </div>
            )}
            
            {selectedCall && !apiError && (
              <div className="flex justify-center mt-3">
                <div className="text-left text-sm text-gray-600">
                  Ready to start call: <span className="text-gray-900 font-medium">{selectedCall.phone_number}</span>
                  <br />
                  Persona: <span className="text-gray-900 font-medium">{formatPersona(selectedCall.persona_id)}</span>
                  <br />
                  Avatar: <span className="text-gray-900 font-medium">{selectedCall.avatar_id}</span> (High Quality)
                  <br />
                  Pretext: <span className="text-gray-900 font-medium">{formatText(selectedCall.pretext_id)}</span>
                  <br />
                  IVR Digits: <span className="text-gray-900 font-medium">{selectedCall.ivr_digits}</span>
                  <br />
                  Lags: <span className="text-gray-900 font-medium">{selectedCall.lags}</span>
                  {selectedCall.spoof_number && (
                    <>
                      <br />
                      Spoof Number: <span className="text-gray-900 font-medium">{selectedCall.spoof_number}</span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}