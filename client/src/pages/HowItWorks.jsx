import React from 'react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const HowItWorks = () => {
  const steps = [
    ['01', 'Image & Camera Ingestion', 'Validates binary magic bytes (JPEG/PNG/WEBP/BMP), enforces 10 MB limits, and samples frames through per-camera bounded queues.'],
    ['02', 'Optical ANPR Pipeline', 'Runs YOLOv8 detection, OpenCV bilateral denoising, CLAHE contrast enhancement, Sobel contour validation, and EasyOCR extraction.'],
    ['03', 'Vehicle-Centric Identity', 'Normalizes alphanumeric strings and resolves the persistent vehicle entity within the active organization scope.'],
    ['04', '12-Step Access Decision', 'Evaluates unknown, suspended, watchlist, policy, gate, and time rules; counts repeated denials and logs audit events.'],
    ['05', 'Entry, Priority Parking & Exit', 'Updates presence to INSIDE, assigns slots in Emergency → Accessible → EV → VIP → Staff → Standard order, and computes dwell on exit.'],
  ];

  return (
    <PageLayout>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">Vehicle-Centric Architecture Flow</h1>
          <p className="text-sm text-[#475569] mt-2">
            End-to-end execution pipeline from optical recognition through PostgreSQL persistence.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {steps.map(([num, title, desc]) => (
            <Panel key={num} className="p-4 flex items-start gap-4">
              <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]">
                {num}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">{desc}</p>
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </PageLayout>
  );
};

export default HowItWorks;
