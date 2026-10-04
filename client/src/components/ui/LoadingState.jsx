import React from 'react';
import { ScanLine } from 'lucide-react';

/**
 * Reusable LoadingState Component for PlateGuard AI
 * Renders an AI scanning loader with message and optional skeleton lines.
 */
export const LoadingState = ({
  message = 'Processing vehicle intelligence...',
  size = 'md',
  skeletonRows = 0,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 gap-4 w-full ${className}`}>
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#146CFF] to-[#0D1D36] border border-[#20D9FF]/40 flex items-center justify-center shadow-lg shadow-[#146CFF]/30 animate-pulse-slow">
          <ScanLine className="w-6 h-6 text-[#20D9FF] animate-pulse" />
        </div>
        <div className="absolute -inset-2 rounded-2xl border border-[#20D9FF]/20 animate-ping opacity-25" />
      </div>

      <span className="text-xs font-semibold text-[#94A3B8] tracking-wider uppercase">
        {message}
      </span>

      {skeletonRows > 0 && (
        <div className="w-full flex flex-col gap-2 mt-4 max-w-lg">
          {Array.from({ length: skeletonRows }).map((_, i) => (
            <div
              key={i}
              className="h-8 rounded-lg bg-white/[0.04] border border-white/5 animate-pulse"
              style={{ opacity: 1 - i * 0.15 }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default LoadingState;
