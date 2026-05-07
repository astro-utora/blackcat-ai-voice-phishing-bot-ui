import { Button } from "../ui/Button";
import { CallInfo } from "../call/CallConfig";

interface SessionHeaderProps {
  selectedCall: CallInfo;
  isWebSocketConnected: boolean;
  onBackToSelection: () => void;
}

export function SessionHeader({
  selectedCall,
  isWebSocketConnected,
  onBackToSelection,
}: SessionHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <Button
        onClick={onBackToSelection}
        className="!bg-gray-600 hover:!bg-gray-700"
      >
        ← Back to Selection
      </Button>
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <div className={`w-2 h-2 rounded-full ${
          isWebSocketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
        }`} />
        <span>{selectedCall.phone_number}</span>
      </div>
    </div>
  );
}