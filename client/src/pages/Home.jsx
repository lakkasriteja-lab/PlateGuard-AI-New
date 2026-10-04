import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Play,
  Car,
  ShieldCheck,
  CheckCircle2,
  Scan,
  GraduationCap,
  ShoppingBag,
  Building2,
  Film,
  ParkingSquare,
  Activity,
  LayoutDashboard,
  ScanLine,
} from 'lucide-react';

import PageLayout from '../components/layout/PageLayout';
import Container from '../components/ui/Container';
import Badge from '../components/ui/Badge';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';

import CapabilitySection from '../components/home/CapabilitySection';
import HowItWorksSection from '../components/home/HowItWorksSection';
import SolutionsSection from '../components/home/SolutionsSection';
import DashboardPreviewSection from '../components/home/DashboardPreviewSection';
import SecurityAccessSection from '../components/home/SecurityAccessSection';
import FinalCTASection from '../components/home/FinalCTASection';

export const Home = () => {
  const navigate = useNavigate();

  const trustOrganizations = [
    { name: 'Colleges', icon: GraduationCap },
    { name: 'Shopping Malls', icon: ShoppingBag },
    { name: 'Hospitals', icon: Activity },
    { name: 'Residential Communities', icon: Building2 },
    { name: 'Theatres', icon: Film },
    { name: 'Parking Operators', icon: ParkingSquare },
  ];

  return (
    <PageLayout>
      <div id="home" className="flex flex-col gap-16 pt-8 pb-16 md:gap-24">

      {/* =========================================================
          HERO SECTION
      ========================================================== */}
      <section className="relative overflow-hidden pt-6 pb-12 md:pt-12 md:pb-20">
        <Container size="default">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">

            {/* LEFT COLUMN */}
            <div className="flex flex-col items-start gap-6 text-left lg:col-span-7">

              <Badge
                variant="cyan"
                className="px-3.5 py-1 text-xs font-semibold uppercase tracking-wider"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI-POWERED VEHICLE INTELLIGENCE
              </Badge>

              <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-6xl">
                Secure Every Vehicle.{' '}
                <span className="mt-1 block bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Automate Every Entry.
                </span>
              </h1>

              <p className="max-w-2xl text-base font-normal leading-relaxed text-[#94A3B8] sm:text-lg">
                PlateGuard AI combines intelligent number-plate recognition,
                secure vehicle access, and automated parking management into
                one powerful platform for modern organizations.
              </p>

              {/* HERO CTA BUTTONS */}
              <div className="flex w-full flex-wrap items-center gap-4 pt-2 sm:w-auto">
                <Link to="/app/scanner">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full shadow-xl shadow-[#146CFF]/30 sm:w-auto font-semibold"
                  >
                    <ScanLine className="h-4 w-4 text-[#20D9FF]" />
                    Test Live ANPR Scanner
                    <ArrowRight className="h-4 w-4 text-[#20D9FF]" />
                  </Button>
                </Link>

                <Link to="/features">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto font-semibold"
                  >
                    <Sparkles className="h-4 w-4 text-[#20D9FF]" />
                    Explore Features
                  </Button>
                </Link>
              </div>

              <p className="flex items-center gap-2 pt-1 text-xs font-medium text-[#94A3B8]/80">
                <span className="h-1.5 w-1.5 rounded-full bg-[#20D9FF]" />
                Built for colleges, malls, hospitals, residential communities, theatres, and parking operators.
              </p>
            </div>

            {/* RIGHT SCANNER DASHBOARD */}
            <div className="relative flex items-center justify-center lg:col-span-5">
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-[#146CFF]/30 to-[#20D9FF]/20 opacity-70 blur-xl" />

              <Link to="/app/scanner" className="w-full block group focus:outline-none">
                <GlassCard className="relative z-10 w-full border-[#20D9FF]/30 bg-[#0D1D36]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-7 group-hover:border-[#20D9FF] transition-all duration-300">
                  {/* Scanner Header */}
                  <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#20D9FF]/40 bg-[#146CFF]/20 text-[#20D9FF]">
                        <Scan className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                          ANPR Live Scanner
                        </h4>
                        <p className="text-[10px] text-[#94A3B8]">
                          Click to Launch Interactive Studio →
                        </p>
                      </div>
                    </div>


                  <Badge
                    variant="cyan"
                    className="text-[11px] font-semibold"
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#20D9FF]" />
                    Scanning Active
                  </Badge>

                </div>

                {/* Scanner View */}
                <div className="relative flex h-52 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#07152B] p-4 sm:h-60">

                  <div
                    className="absolute inset-0 opacity-15"
                    style={{
                      backgroundImage: `
                        linear-gradient(
                          to right,
                          #20D9FF 1px,
                          transparent 1px
                        ),
                        linear-gradient(
                          to bottom,
                          #20D9FF 1px,
                          transparent 1px
                        )
                      `,
                      backgroundSize: '24px 24px',
                    }}
                  />

                  {/* Vehicle */}
                  <div className="relative z-10 flex flex-col items-center opacity-85">

                    <Car className="h-24 w-24 text-[#94A3B8]/60 sm:h-28 sm:w-28" />

                    <div className="-mt-2 h-2 w-36 rounded-full bg-gradient-to-r from-transparent via-[#20D9FF]/30 to-transparent blur-sm" />

                  </div>

                  {/* Plate Scanner */}
                  <div className="absolute z-20 flex h-16 w-44 items-center justify-center rounded-lg border-2 border-[#20D9FF] bg-[#07152B]/80 shadow-lg shadow-[#20D9FF]/20 backdrop-blur-sm sm:w-52">

                    <span className="absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#20D9FF]" />

                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#20D9FF]" />

                    <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#20D9FF]" />

                    <span className="absolute -right-1 -bottom-1 h-2.5 w-2.5 border-r-2 border-b-2 border-[#20D9FF]" />

                    <motion.div
                      className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#20D9FF] to-transparent shadow-[0_0_12px_#20D9FF]"
                      animate={{
                        top: ['5%', '95%', '5%'],
                      }}
                      transition={{
                        duration: 2.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />

                    <div className="flex items-center gap-2 rounded border border-yellow-500/40 bg-black/60 px-3 py-1">

                      <span className="border-r border-yellow-500/30 pr-1.5 text-[10px] font-bold uppercase text-yellow-400">
                        IND
                      </span>

                      <span className="font-mono text-sm font-extrabold tracking-wider text-white sm:text-base">
                        TS 09 AB 4821
                      </span>

                    </div>

                  </div>

                  {/* Confidence */}
                  <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0D1D36]/80 px-2.5 py-1 text-[11px] font-medium text-[#20D9FF] backdrop-blur-md">

                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />

                    98.7% Confidence

                  </div>

                </div>

                {/* Verification Result */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">

                  <div className="flex items-center gap-2">

                    <ShieldCheck className="h-4 w-4 text-emerald-400" />

                    <span className="text-xs font-medium text-[#94A3B8]">
                      Access Verification
                    </span>

                  </div>

                  <Badge
                    variant="success"
                    className="px-3 py-1 text-xs font-bold tracking-wider"
                  >
                    <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                    AUTHORIZED
                  </Badge>

                </div>

              </GlassCard>
            </Link>

          </div>
        </div>
      </Container>
    </section>

      {/* =========================================================
          TRUST ORGANIZATIONS
      ========================================================== */}
      <section className="relative z-10 border-y border-white/5 bg-[#0D1D36]/50 py-8 backdrop-blur-sm">

        <Container size="default">

          <div className="flex flex-col items-center gap-6 text-center">

            <span className="text-xs font-semibold uppercase tracking-widest text-[#94A3B8]">
              Designed for modern mobility operations
            </span>

            <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-6">

              {trustOrganizations.map((org) => {

                const IconComponent = org.icon;

                return (
                  <div
                    key={org.name}
                    className="group flex items-center justify-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3 transition-all duration-200 hover:border-[#20D9FF]/30 hover:bg-[#146CFF]/10"
                  >

                    <IconComponent className="h-4 w-4 text-[#20D9FF] transition-transform duration-200 group-hover:scale-110" />

                    <span className="text-xs font-medium text-[#F8FAFC] group-hover:text-white">
                      {org.name}
                    </span>

                  </div>
                );
              })}

            </div>
          </div>

        </Container>

      </section>

      {/* =========================================================
          PLATFORM FEATURES
      ========================================================== */}
      <div id="explore">
        <CapabilitySection />
      </div>

      {/* =========================================================
          HOW IT WORKS
      ========================================================== */}
      <div id="how-it-works">
        <HowItWorksSection />
      </div>

      {/* =========================================================
          SOLUTIONS
      ========================================================== */}
      <div id="solutions">
        <SolutionsSection />
      </div>

      {/* =========================================================
          DASHBOARD
      ========================================================== */}
      <div id="dashboard">
        <DashboardPreviewSection />
      </div>

      {/* =========================================================
          SECURITY / ACCESS
      ========================================================== */}
      <div id="security">
        <SecurityAccessSection />
      </div>

      {/* =========================================================
          FINAL CTA
      ========================================================== */}
      <div id="contact">
        <FinalCTASection />
      </div>

      </div>
    </PageLayout>
  );
};

export default Home;