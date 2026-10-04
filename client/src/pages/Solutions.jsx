import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ShoppingBag,
  Activity,
  Building2,
  Home,
  ParkingSquare,
  ArrowRight,
  CheckCircle2,
  Calculator,
  IndianRupee,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Clock,
} from 'lucide-react';

import PageLayout from '../components/layout/PageLayout';
import Container from '../components/ui/Container';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';

export const Solutions = () => {
  // Interactive ROI Calculator State
  const [dailyVehicles, setDailyVehicles] = useState(850);
  const [avgTariff, setAvgTariff] = useState(40);
  const [unauthorizedAttempts, setUnauthorizedAttempts] = useState(12);

  // Computed ROI
  const monthlyRevenue = (dailyVehicles * 0.65 * avgTariff * 30).toLocaleString('en-IN');
  const hoursSavedMonthly = Math.round((dailyVehicles * 25 * 30) / 3600); // 25 secs per vehicle saved
  const leakagePrevented = (dailyVehicles * 0.12 * avgTariff * 30).toLocaleString('en-IN');

  const solutionsList = [
    {
      id: 'colleges',
      icon: GraduationCap,
      title: 'Colleges & Universities',
      subtitle: 'Campus-wide student, faculty, and visitor access control',
      description:
        'Manage thousands of daily student two-wheelers, faculty sedans, and delivery vans with automated semester pass validation and designated parking zones.',
      benefits: [
        'Automated faculty priority entry lanes without manual security bottlenecks',
        'Semester & annual digital parking pass validation for enrolled students',
        'Instant alert on unauthorized vehicles entering student hostel zones',
        'Visitor logging for seminars, guest lectures, and campus events',
      ],
      stats: '4,500+ Daily Campus Scans',
    },
    {
      id: 'malls',
      icon: ShoppingBag,
      title: 'Shopping Malls & Retail Hubs',
      subtitle: 'Dynamic weekend tariffs and zero-leakage automated billing',
      description:
        'Transform high-traffic mall parking into an effortless flow. Eliminate ticket loss disputes, calculate exact duration upon exit, and accept instant digital payments.',
      benefits: [
        'Dynamic pricing configuration for weekdays vs. peak weekend footfall',
        'Paperless digital parking receipts with instant QR code payment',
        'Zero revenue leakage with automatic license-plate duration matching',
        'VIP valet tracking and designated EV fast-charging bay management',
      ],
      stats: '99.8% Billing Accuracy',
    },
    {
      id: 'hospitals',
      icon: Activity,
      title: 'Hospitals & Healthcare Facilities',
      subtitle: 'Priority ambulance routes and doctor reserved access',
      description:
        'In healthcare, every second counts. PlateGuard AI guarantees instant barrier clearance for registered emergency ambulances and resident doctors around the clock.',
      benefits: [
        'Instant sub-second gate clearance for emergency ambulances',
        'Reserved parking bay enforcement for on-duty medical specialists',
        'Generous emergency grace periods for patient drop-off and triage',
        'Visitor pass management for patient family visitation hours',
      ],
      stats: '< 1 Second Clearance',
    },
    {
      id: 'techparks',
      icon: Building2,
      title: 'Commercial IT Parks & Towers',
      subtitle: 'Multi-tenant corporate vehicle authorization',
      description:
        'Support dozens of corporate tenants within a single tech park. Distribute slot quotas per company, allow employee vehicle self-registration, and streamline client parking.',
      benefits: [
        'Tenant-specific vehicle quotas and employee whitelist registries',
        'Pre-registered client and candidate visitor parking passes',
        'Detailed monthly occupancy and commute analytics for facility managers',
        'Integration with corporate badge readers and building access systems',
      ],
      stats: '100% Tenant Isolation',
    },
    {
      id: 'residential',
      icon: Home,
      title: 'Gated Residential Communities',
      subtitle: 'Resident peace of mind with intelligent visitor logging',
      description:
        'Empower residential societies with hands-free resident entry, automated visitor screening, and security alerts for suspicious or unverified vehicles.',
      benefits: [
        'Residents drive straight through with hands-free optical barrier opening',
        'Delivery and service vehicle tracking with automated time limits',
        'Blacklist alerts for unauthorized solicitors or flagged vehicles',
        'Clubhouse and guest parking bay availability tracking',
      ],
      stats: 'Zero Manual Gate Logbooks',
    },
    {
      id: 'operators',
      icon: ParkingSquare,
      title: 'Municipal & Commercial Parking Operators',
      subtitle: 'Multi-site central telemetry and automated revenue audit',
      description:
        'Manage multiple parking lots across the city from a centralized cloud dashboard. Track real-time occupancy, cash collection audits, and shift-wise staff performance.',
      benefits: [
        'Multi-facility central dashboard with aggregated live telemetry',
        'Shift-wise cashier and gate operator audit reconciliation',
        'Direct CSV and PDF accounting export for tax and financial filings',
        'Real-time capacity broadcast to mobile apps and digital LED signage',
      ],
      stats: 'Multi-Site Centralized',
    },
  ];

  return (
    <PageLayout>
      <div className="flex flex-col gap-20 py-12 md:py-20">
        {/* =========================================================
            HERO
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto gap-6">
              <Badge variant="cyan" className="px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                TAILORED INDUSTRY SOLUTIONS
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC]">
                Engineered for Modern{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Mobility Ecosystems
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
                Whether you manage a premier educational institution, a buzzing commercial mall, or a critical healthcare campus, PlateGuard AI adapts to your operational workflows.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link to="/app/dashboard">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Launch Interactive Demo
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <a href="#roi-calculator">
                  <Button variant="secondary" size="lg">
                    Calculate Organization ROI
                  </Button>
                </a>
              </div>
            </div>
          </Container>
        </section>

        {/* =========================================================
            SOLUTIONS GRID
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {solutionsList.map((sol) => {
                const IconComp = sol.icon;
                return (
                  <GlassCard
                    key={sol.id}
                    className="p-8 border-white/10 hover:border-[#20D9FF]/40 transition-all duration-300 flex flex-col justify-between group shadow-xl"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#146CFF]/20 to-[#0D1D36] border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF] group-hover:scale-110 transition-transform">
                          <IconComp className="w-6 h-6" />
                        </div>
                        <Badge variant="blue" className="text-[11px] font-semibold">
                          {sol.stats}
                        </Badge>
                      </div>

                      <h3 className="text-xl font-bold text-[#F8FAFC] mb-2">{sol.title}</h3>
                      <p className="text-xs font-semibold text-[#20D9FF] uppercase tracking-wider mb-4">
                        {sol.subtitle}
                      </p>
                      <p className="text-sm text-[#94A3B8] leading-relaxed mb-6">
                        {sol.description}
                      </p>

                      <div className="space-y-2.5 border-t border-white/10 pt-4">
                        {sol.benefits.map((b) => (
                          <div key={b} className="flex items-start gap-2.5 text-xs text-[#F8FAFC]">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between">
                      <Link
                        to="/contact"
                        className="text-xs font-bold text-[#20D9FF] hover:text-white flex items-center gap-1.5 transition-colors"
                      >
                        Request Custom Plan
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </Container>
        </section>

        {/* =========================================================
            INTERACTIVE ROI CALCULATOR
        ========================================================== */}
        <section id="roi-calculator" className="relative">
          <Container size="default">
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/30 bg-[#0D1D36]/90 shadow-2xl relative overflow-hidden">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <Badge variant="cyan" className="mb-3 text-xs font-bold uppercase">
                  <Calculator className="w-3.5 h-3.5" />
                  Interactive Financial Estimator
                </Badge>
                <h2 className="text-3xl font-extrabold text-[#F8FAFC]">
                  Estimate Your Organization's Operational ROI
                </h2>
                <p className="text-sm text-[#94A3B8] mt-2">
                  Adjust your premises metrics below to see estimated monthly revenue, time savings, and leakage prevention with PlateGuard AI.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                {/* Sliders */}
                <div className="lg:col-span-6 flex flex-col gap-6 bg-[#07152B]/80 p-6 rounded-2xl border border-white/10">
                  {/* Daily Vehicles Slider */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-semibold text-[#F8FAFC]">Daily Vehicle Volume</label>
                      <span className="text-sm font-bold text-[#20D9FF] font-mono">{dailyVehicles} vehicles/day</span>
                    </div>
                    <input
                      type="range"
                      min="100"
                      max="5000"
                      step="50"
                      value={dailyVehicles}
                      onChange={(e) => setDailyVehicles(Number(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#20D9FF]"
                    />
                    <div className="flex justify-between text-[10px] text-[#94A3B8] mt-1">
                      <span>100</span>
                      <span>2,500</span>
                      <span>5,000+</span>
                    </div>
                  </div>

                  {/* Avg Parking Tariff Slider */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-semibold text-[#F8FAFC]">Average Parking Tariff</label>
                      <span className="text-sm font-bold text-[#20D9FF] font-mono">₹{avgTariff} / vehicle</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="150"
                      step="5"
                      value={avgTariff}
                      onChange={(e) => setAvgTariff(Number(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#20D9FF]"
                    />
                    <div className="flex justify-between text-[10px] text-[#94A3B8] mt-1">
                      <span>₹10</span>
                      <span>₹80</span>
                      <span>₹150</span>
                    </div>
                  </div>

                  {/* Unauthorized Attempts Slider */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-semibold text-[#F8FAFC]">Daily Flagged / Unregistered Entries</label>
                      <span className="text-sm font-bold text-amber-400 font-mono">{unauthorizedAttempts} attempts/day</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      step="1"
                      value={unauthorizedAttempts}
                      onChange={(e) => setUnauthorizedAttempts(Number(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400"
                    />
                  </div>
                </div>

                {/* Computed Results */}
                <div className="lg:col-span-6 flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-[#146CFF]/20 to-[#07152B] border border-[#20D9FF]/30 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#94A3B8] uppercase">
                        <IndianRupee className="w-4 h-4 text-[#20D9FF]" />
                        Est. Monthly Revenue
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] font-mono">
                        ₹{monthlyRevenue}
                      </div>
                      <p className="text-[11px] text-[#94A3B8]">Automated billing without manual loss</p>
                    </div>

                    <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-[#07152B] border border-emerald-500/30 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#94A3B8] uppercase">
                        <Clock className="w-4 h-4 text-emerald-400" />
                        Gate Wait Time Saved
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono">
                        {hoursSavedMonthly} hrs
                      </div>
                      <p className="text-[11px] text-[#94A3B8]">Hours saved in barrier queues every month</p>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#07152B] border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#94A3B8] uppercase block">
                        Estimated Revenue Leakage Prevented
                      </span>
                      <span className="text-xl font-bold text-[#20D9FF] font-mono">
                        ₹{leakagePrevented} / month
                      </span>
                    </div>
                    <Link to="/contact">
                      <Button variant="primary" size="sm">
                        Get Custom Proposal
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </GlassCard>
          </Container>
        </section>

        {/* =========================================================
            BOTTOM CTA
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/40 text-center flex flex-col items-center gap-6 shadow-2xl">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
                Ready to Upgrade Your Organization's Gate & Parking Operations?
              </h2>
              <p className="text-[#94A3B8] max-w-xl text-base">
                Join universities, hospitals, tech parks, and commercial malls automating their vehicle access control with PlateGuard AI.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link to="/register">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Register Your Organization
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    Contact Sales Engineering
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

export default Solutions;
