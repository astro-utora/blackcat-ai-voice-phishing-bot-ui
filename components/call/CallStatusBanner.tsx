interface CallStatusBannerProps {
  phoneNumber?: string | null;
}

export function CallStatusBanner({ phoneNumber }: CallStatusBannerProps) {
  return (
    <div className="bg-amber-900/20 border border-amber-500/20 rounded-xl p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
          <span className="text-amber-400 font-medium">Call Completed</span>
        </div>
        <div className="text-xs text-amber-300">
          {phoneNumber && `Call to ${phoneNumber}`}
        </div>
      </div>
    </div>
  );
}