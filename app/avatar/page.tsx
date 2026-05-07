"use client";

import AppContainer from "@/components/AppContainer";

export default function Avatar() {
  return (
    <div className="w-screen h-screen flex flex-col bg-white overflow-hidden">
      {/* Optimized for 1920x1080 booth display */}
      <div className="w-full max-w-[1920px] h-full flex flex-col mx-auto">
        <div className="w-full h-full">
          <AppContainer />
        </div>
      </div>
    </div>
  );
}
