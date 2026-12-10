import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingState = ({ message = 'Loading operational data...', skeletonRows = 0, className = '' }) => {
  if (skeletonRows > 0) {
    return (
      <div className={`flex flex-col gap-2.5 w-full ${className}`} aria-busy="true" aria-label={message}>
        {Array.from({ length: skeletonRows }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 w-full rounded-md bg-white border border-[#E2E6EC] px-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-20 h-4 rounded bg-[#E2E6EC] animate-pulse" />
              <div className="w-36 h-3.5 rounded bg-[#F1F5F9] animate-pulse" />
            </div>
            <div className="w-16 h-5 rounded bg-[#E2E6EC] animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center py-10 gap-2.5 text-center ${className}`}>
      <Loader2 className="w-6 h-6 text-[#0F766E] animate-spin" />
      <span className="text-xs font-medium text-[#64748B]">{message}</span>
    </div>
  );
};

export default LoadingState;
