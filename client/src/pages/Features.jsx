import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Scan,
  ShieldCheck,
  ParkingSquare,
  Building2,
  Lock,
  Cpu,
  Zap,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
  Server,
  FileSpreadsheet,
  AlertOctagon,
  Eye,
  Camera,
  Activity,
} from 'lucide-react';

import PageLayout from '../components/layout/PageLayout';
import Container from '../components/ui/Container';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';

export const Features = () => {
  const [activeTab, setActiveTab] = useState('anpr');

  const mainFeatures = [
    {
      id: 'anpr',
      name: 'ANPR Neural Engine',
      icon: Scan,
      title: 'State-of-the-Art Optical Recognition',
      badge: 'Deep Learning v2.4',
      description:
        'Our customized YOLO-based plate localization combined with specialized OCR extracts license plates in under 45 milliseconds with over 99.4% accuracy across diverse lighting, weather, and plate styles.',
      highlights: [
        'Multi-font and international license plate recognition (IND HSRP, US, EU, GCC)',
        'Sub-45ms optical inference on edge TPU or cloud GPU',
        'Adaptive contrast balancing for night vision and glare reduction',
        'Built-in confidence scoring and fallback manual correction editor',
      ],
      metrics: [
        { label: 'Inference Speed', value: '42ms' },
        { label: 'Recognition Precision', value: '99.4%' },
        { label: 'Skew Angle Tolerance', value: '±45°' },
      ],
    },
    {
      id: 'access',
      name: 'Restricted Access Control',
      icon: ShieldCheck,
      title: 'Zero-Trust Vehicle Authorization',
      badge: 'Automated Security',
      description:
        'Instantly verify every incoming vehicle against organization-specific whitelist, blacklist, and visitor databases with automated barrier triggers and instantaneous security alarms.',
      highlights: [
        'Real-time barrier actuation via relay signals or dry contact',
        'Automated blacklist alarm and lockdown alerts with suspect tagging',
        'Visitor day pass management with QR receipt verification',
        'Departmental and VIP reserved bay access permissions',
      ],
      metrics: [
        { label: 'Decision Latency', value: '<10ms' },
        { label: 'Blacklist Alert Speed', value: 'Instant' },
        { label: 'Daily Pass Quota', value: 'Unlimited' },
      ],
    },
    {
      id: 'parking',
      name: 'Smart Parking & Dynamic Tariffs',
      icon: ParkingSquare,
      title: 'Automated Slot Allocation & Billing',
      badge: 'Automated Revenue',
      description:
        'Eliminate manual ticketing and cash collection. Automatically calculate elapsed parking duration, apply vehicle-type tariffs, and generate itemized digital receipts with QR code verification.',
      highlights: [
        'Live 2D slot occupancy matrix across customizable zones',
        'Vehicle-type-based pricing (Two-Wheelers, Sedans, SUVs, EVs, Logistics)',
        'Grace period calculation and customizable overtime penalty tariffs',
        'Automated digital invoice & receipt generation with QR validation',
      ],
      metrics: [
        { label: 'Checkout Time', value: '3 sec' },
        { label: 'Lost Ticket Leakage', value: '0.0%' },
        { label: 'Supported Zones', value: 'Up to 50' },
      ],
    },
    {
      id: 'tenant',
      name: 'Multi-Tenant Architecture',
      icon: Building2,
      title: 'Complete Enterprise Tenant Isolation',
      badge: 'SaaS Multi-Tenancy',
      description:
        'Designed for multi-building facilities, university campuses, shopping mall complexes, and regional parking operators with completely isolated data partitions and role-based permissions.',
      highlights: [
        'Strict organization-level data segregation and encryption',
        'Role-Based Access Control: Super Admin, Org Admin, Security Guard',
        'Customizable tariff schedules and capacity quotas per organization',
        'REST API & Webhooks for integrating with ERPs and gate hardware',
      ],
      metrics: [
        { label: 'Data Isolation', value: '100% DB-Level' },
        { label: 'Tenant Onboarding', value: '< 2 mins' },
        { label: 'API Uptime SLA', value: '99.95%' },
      ],
    },
  ];

  const currentFeature = mainFeatures.find((f) => f.id === activeTab) || mainFeatures[0];

  return (
    <PageLayout>
      <div className="flex flex-col gap-20 py-12 md:py-20">
        {/* =========================================================
            HEADER
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto gap-6">
              <Badge variant="cyan" className="px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                ENTERPRISE FEATURE SUITE
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC]">
                Next-Generation{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Vehicle Intelligence
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
                Explore the complete architectural capabilities of PlateGuard AI — combining deep learning ANPR, zero-trust barrier automation, dynamic revenue tariffs, and enterprise multi-tenancy.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link to="/app/scanner">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Test Live ANPR Scanner
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    Schedule Technical Demo
                  </Button>
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* =========================================================
            INTERACTIVE FEATURE EXPLORER TABS
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            {/* Tab Selector */}
            <div className="flex items-center justify-center gap-2 sm:gap-4 p-2 bg-[#0D1D36]/80 border border-white/10 rounded-2xl max-w-4xl mx-auto mb-12 backdrop-blur-xl overflow-x-auto">
              {mainFeatures.map((feat) => {
                const IconComp = feat.icon;
                const isSelected = activeTab === feat.id;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => setActiveTab(feat.id)}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#146CFF] to-[#0D1D36] text-white border border-[#20D9FF]/40 shadow-lg shadow-[#146CFF]/20'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <IconComp className={`w-4 h-4 ${isSelected ? 'text-[#20D9FF]' : 'text-[#94A3B8]'}`} />
                    {feat.name}
                  </button>
                );
              })}
            </div>

            {/* Tab Content Display */}
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/30 bg-[#0D1D36]/90 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#146CFF]/15 rounded-full blur-3xl pointer-events-none" />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
                {/* Left details */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                  <Badge variant="cyan" className="w-fit text-xs font-bold uppercase tracking-wider">
                    {currentFeature.badge}
                  </Badge>

                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F8FAFC]">
                    {currentFeature.title}
                  </h2>

                  <p className="text-[#94A3B8] text-base leading-relaxed">
                    {currentFeature.description}
                  </p>

                  <div className="space-y-3 pt-2">
                    {currentFeature.highlights.map((point) => (
                      <div key={point} className="flex items-start gap-3 text-sm text-[#F8FAFC]">
                        <CheckCircle2 className="w-5 h-5 text-[#20D9FF] shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex items-center gap-4">
                    <Link to="/app/dashboard">
                      <Button variant="primary" size="md">
                        Try in Sandbox Console
                        <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Right Metrics Panel */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="bg-[#07152B]/90 border border-white/10 rounded-2xl p-6 flex flex-col gap-6 shadow-inner">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                        Performance Telemetry
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Engine Online
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {currentFeature.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/5"
                        >
                          <span className="text-xs text-[#94A3B8] font-medium">{m.label}</span>
                          <span className="text-lg font-extrabold text-[#20D9FF] font-mono">{m.value}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl bg-gradient-to-r from-[#146CFF]/15 to-[#20D9FF]/10 border border-[#20D9FF]/20 text-xs text-[#94A3B8] leading-relaxed">
                      💡 All models run optimized INT8 quantization locally for instant edge execution or cloud scaling.
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </Container>
        </section>

        {/* =========================================================
            COMPREHENSIVE SPECIFICATION GRID
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="blue" className="mb-3 text-xs font-bold uppercase">
                Technical Specifications
              </Badge>
              <h2 className="text-3xl font-extrabold text-[#F8FAFC]">
                Built for High-Throughput Environments
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: Camera,
                  title: 'Camera Agnostic IP Support',
                  desc: 'Compatible with any standard ONVIF / RTSP camera stream or high-resolution USB/CCTV optical feed.',
                },
                {
                  icon: Zap,
                  title: 'Sub-Second Barrier Actuation',
                  desc: 'Direct relay triggers and dry-contact output integration opens access gates before vehicles come to a complete stop.',
                },
                {
                  icon: SlidersHorizontal,
                  title: 'Dynamic Rate Configurator',
                  desc: 'Configure multi-tier billing rules, peak-hour multiplier rates, flat weekend parking fees, and validation coupons.',
                },
                {
                  icon: Lock,
                  title: 'End-to-End Audit Encryption',
                  desc: 'All vehicle scans, snapshots, and timestamps are cryptographically hashed and stored in compliant partitions.',
                },
                {
                  icon: FileSpreadsheet,
                  title: 'Export in CSV & PDF Formats',
                  desc: 'Generate instant accounting summaries, daily revenue statements, and security incident reports in 1 click.',
                },
                {
                  icon: Server,
                  title: 'Hybrid Cloud or On-Premise',
                  desc: 'Deploy on cloud Kubernetes clusters or on-premise edge servers with offline fallback capabilities.',
                },
              ].map((item) => {
                const IconComp = item.icon;
                return (
                  <GlassCard
                    key={item.title}
                    className="p-6 border-white/10 hover:border-[#20D9FF]/40 transition-all duration-300 group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#146CFF]/20 to-[#0D1D36] border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF] mb-5 group-hover:scale-110 transition-transform">
                      <IconComp className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">{item.title}</h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
                  </GlassCard>
                );
              })}
            </div>
          </Container>
        </section>

        {/* =========================================================
            BOTTOM CALL TO ACTION
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/40 bg-gradient-to-br from-[#0D1D36] via-[#07152B] to-[#146CFF]/20 text-center flex flex-col items-center gap-6 shadow-2xl">
              <Badge variant="cyan" className="px-4 py-1 text-xs font-bold uppercase">
                Ready to Upgrade Your Mobility?
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] max-w-2xl">
                Experience PlateGuard AI in Action Inside the Live Console
              </h2>
              <p className="text-[#94A3B8] max-w-xl text-base">
                Try the ANPR scanning studio, explore the 2D smart parking lot matrix, and test automated fee calculation immediately.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link to="/app/dashboard">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Open Live Interactive Console
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="lg">
                    Register Your Organization
                  </Button>
                </Link>
              </div>
            </GlassCard>
          </Container>
        </section>
      </div>
    </PageLayout>
  );
};

export default Features;
