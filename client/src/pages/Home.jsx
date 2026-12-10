import React from 'react';
import { Link } from 'react-router-dom';
import { ScanLine, ShieldCheck, ParkingSquare, Video, ArrowRight, Database, Lock } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';
import Button from '../components/ui/Button';

export const Home = () => {
  const pillars = [
    {
      icon: ScanLine,
      title: 'Optical ANPR Pipeline',
      desc: 'YOLOv8 detection, OpenCV bilateral & CLAHE enhancement, Sobel contour validation, and EasyOCR extraction.',
    },
    {
      icon: Lock,
      title: '12-Step Access Decision Engine',
      desc: 'Organization-scoped registry lookup, suspended/watchlist denials, gate & time checks, and repeated-denial alerts.',
    },
    {
      icon: ParkingSquare,
      title: 'Priority-Based Smart Parking',
      desc: 'Deterministic bay assignment in Emergency → Accessible → EV → VIP → Staff → Standard priority order.',
    },
    {
      icon: Video,
      title: 'Multi-Camera Bounded Ingestion',
      desc: 'Per-camera isolated bounded queues, target FPS frame sampling, stale-frame dropping, and health telemetry.',
    },
    {
      icon: Database,
      title: 'PostgreSQL Multi-Tenant Isolation',
      desc: 'Strict organization-scoped queries, composite indexing, and immutable audit trails across every domain.',
    },
    {
      icon: ShieldCheck,
      title: 'Unified Vehicle Timeline',
      desc: 'Links optical recognitions, access decisions, entry/exit dwell durations, parking sessions, and alerts.',
    },
  ];

  return (
    <PageLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-12">
        <div className="max-w-3xl flex flex-col gap-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] uppercase tracking-wider">
            <span>IEEE Vehicle-Centric Architecture</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] tracking-tight leading-tight">
            AI-Based Vehicle-Centric Intelligent Access and Parking Management
          </h1>
          <p className="text-base text-[#475569] leading-relaxed">
            PlateGuard AI unifies YOLOv8 + EasyOCR plate recognition, zero-trust perimeter policies, transactional entry/exit lifecycles, priority parking allocation, and multi-camera telemetry into one multi-tenant PostgreSQL platform.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/login">
              <Button variant="primary" size="lg">
                Open Operations Console
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary" size="lg">
                Register Organization
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pillars.map((p) => {
            const IconComp = p.icon;
            return (
              <Panel key={p.title} className="p-5 flex flex-col gap-2.5">
                <div className="w-8 h-8 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
                  <IconComp className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{p.title}</h2>
                <p className="text-xs text-[#475569] leading-relaxed">{p.desc}</p>
              </Panel>
            );
          })}
        </div>
      </div>
    </PageLayout>
  );
};

export default Home;
