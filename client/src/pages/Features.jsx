import React from 'react';
import { Link } from 'react-router-dom';
import { ScanLine, Lock, ParkingSquare, Video, ShieldAlert, FileSpreadsheet, ArrowRight } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';
import Button from '../components/ui/Button';

export const Features = () => {
  const capabilities = [
    { icon: ScanLine, title: 'YOLOv8 + OpenCV + EasyOCR Pipeline', desc: 'Vehicle/plate localization, bilateral denoising, CLAHE contrast enhancement, Sobel contour filtering, and alphanumeric normalization.' },
    { icon: Lock, title: '12-Step Access Decision Engine', desc: 'Organization-scoped registry checks, unknown/suspended/watchlist denials, gate & time checks, and repeated-denial escalation.' },
    { icon: ParkingSquare, title: 'Priority-Based Smart Parking', desc: 'Deterministic slot assignment following Emergency → Accessible → EV → VIP → Staff → Standard priority order.' },
    { icon: Video, title: 'Multi-Camera Bounded Ingestion', desc: 'Per-camera isolated bounded queues, target FPS frame sampling, stale-frame dropping, and health monitoring.' },
    { icon: ShieldAlert, title: 'Duplicate-Merged Security Alerts', desc: 'Automated alerts across 9 operational conditions with duplicate open alert merging and full triage lifecycle.' },
    { icon: FileSpreadsheet, title: 'Audit Trails & CSV Reports', desc: 'Immutable operator and access audit events persisted in PostgreSQL with RFC-4180 CSV export.' },
  ];

  return (
    <PageLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 flex flex-col gap-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">Platform Capabilities</h1>
          <p className="text-sm text-[#475569] mt-2">
            Every capability maps directly to the vehicle-centric architecture implemented in FastAPI and PostgreSQL.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {capabilities.map((c) => {
            const Icon = c.icon;
            return (
              <Panel key={c.title} className="p-5 flex flex-col gap-2.5">
                <div className="w-8 h-8 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{c.title}</h2>
                <p className="text-xs text-[#475569] leading-relaxed">{c.desc}</p>
              </Panel>
            );
          })}
        </div>
        <div>
          <Link to="/login">
            <Button variant="primary" size="md">
              Launch Operations Console
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </PageLayout>
  );
};

export default Features;
