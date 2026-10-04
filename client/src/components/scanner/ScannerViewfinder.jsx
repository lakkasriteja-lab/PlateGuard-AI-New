import React from 'react';
import { Camera, Sparkles, AlertTriangle } from 'lucide-react';

/**
 * ScannerViewfinder Component
 * Reusable optical camera & video viewfinder with live video stream, laser sweep, corner reticles,
 * and AI bounding box overlay.
 */
export const ScannerViewfinder = ({
  imageSrc,
  videoRef,
  isCameraActive = false,
  isScanning = false,
  detectedPlate = null,
  confidence = 0,
  isRealAI = false,
  device = 'CPU',
  noPlateDetected = false,
}) => {
  return (
    <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#20D9FF]/30 bg-black/80 shadow-2xl flex items-center justify-center select-none">
      {/* Live Video Stream */}
      {isCameraActive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
      ) : imageSrc ? (
        <img
          src={imageSrc}
          alt="Vehicle Camera Feed"
          className="w-full h-full object-contain bg-black/90"
        />
      ) : (
        <div className="flex flex-col items-center gap-3 text-[#94A3B8] p-6 text-center">
          <div className="p-4 rounded-2xl bg-[#146CFF]/15 border border-[#20D9FF]/30 text-[#20D9FF]">
            <Camera className="w-10 h-10 animate-pulse" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
            Optical Camera Viewfinder Ready
          </span>
          <p className="text-[11px] text-[#94A3B8] max-w-xs">
            Start live camera feed, upload a vehicle image, or select a preset scenario.
          </p>
        </div>
      )}

      {/* Live Camera Badge */}
      {isCameraActive && (
        <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 border border-emerald-500/40 text-[10px] font-mono font-bold text-emerald-400 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          LIVE CAMERA FEED
        </div>
      )}

      {/* Engine Status Watermark Top Right */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-[10px] font-mono backdrop-blur-md">
        {isRealAI ? (
          <span className="flex items-center gap-1 text-cyan-400 font-bold">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            REAL AI ({device})
          </span>
        ) : (
          <span className="text-amber-400 font-semibold">
            DEMO ENGINE
          </span>
        )}
      </div>

      {/* Viewfinder Reticle Corners */}
      <div className="absolute top-4 left-4 w-7 h-7 border-t-2 border-l-2 border-[#20D9FF] rounded-tl-md pointer-events-none" />
      <div className="absolute top-4 right-4 w-7 h-7 border-t-2 border-r-2 border-[#20D9FF] rounded-tr-md pointer-events-none" />
      <div className="absolute bottom-4 left-4 w-7 h-7 border-b-2 border-l-2 border-[#20D9FF] rounded-bl-md pointer-events-none" />
      <div className="absolute bottom-4 right-4 w-7 h-7 border-b-2 border-r-2 border-[#20D9FF] rounded-br-md pointer-events-none" />

      {/* Laser Scanning Sweep Line */}
      {isScanning && (
        <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#20D9FF] to-transparent shadow-[0_0_20px_#20D9FF] animate-laser pointer-events-none z-10" />
      )}

      {/* Detected Plate Target Bounding Box Overlay */}
      {detectedPlate && !isScanning && !noPlateDetected && (
        <div className="absolute bottom-1/4 inset-x-1/4 h-16 border-2 border-emerald-400 bg-emerald-500/15 rounded-xl flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.35)] animate-in zoom-in-95 z-10">
          <div className="absolute -top-5 left-2 px-2 py-0.5 rounded bg-emerald-500 text-black text-[10px] font-extrabold font-mono flex items-center gap-1 shadow-md">
            <Sparkles className="w-3 h-3" />
            AI DETECTED ({confidence}%)
          </div>
          <span className="font-plate text-lg sm:text-2xl font-extrabold text-white tracking-wider">
            {detectedPlate}
          </span>
        </div>
      )}

      {/* No Plate Detected Indicator */}
      {noPlateDetected && !isScanning && (
        <div className="absolute inset-x-1/4 bottom-1/4 p-3 rounded-xl border border-rose-500/40 bg-rose-950/70 backdrop-blur-md flex items-center justify-center gap-2 text-rose-300 z-10 shadow-lg">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider">No Plate Detected in Frame</span>
        </div>
      )}
    </div>
  );
};

export default ScannerViewfinder;

