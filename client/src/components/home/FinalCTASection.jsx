import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ShieldCheck,
  ScanLine,
  ParkingCircle,
  CheckCircle2,
} from 'lucide-react';

import Container from '../ui/Container';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

const FinalCTASection = () => {
  const benefits = [
    'AI-powered vehicle recognition',
    'Secure and automated access control',
    'Smart parking and operational insights',
  ];

  const goToPage = (path) => {
    window.location.href = path;
  };

  return (
    <section className="relative overflow-hidden py-8 md:py-12">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#146CFF]/15 blur-[120px]" />
        <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-[#20D9FF]/10 blur-[100px]" />
      </div>

      <Container size="wide">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#20D9FF]/20 bg-[#0D1D36]/80 px-6 py-12 shadow-2xl shadow-[#07152B]/50 backdrop-blur-xl sm:px-10 md:py-16 lg:px-16">

          {/* Technical grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #20D9FF 1px, transparent 1px), linear-gradient(to bottom, #20D9FF 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />

          <div className="relative grid items-center gap-12 lg:grid-cols-12">

            {/* Content */}
            <div className="lg:col-span-7">

              <Badge
                variant="cyan"
                className="mb-6 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                READY FOR INTELLIGENT MOBILITY
              </Badge>

              <h2 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-[#F8FAFC] sm:text-4xl lg:text-5xl">
                Transform Every Vehicle Entry Into a{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Smarter Decision.
                </span>
              </h2>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                Bring vehicle recognition, access verification, parking
                automation, and real-time operational intelligence together in
                one secure platform.
              </p>

              {/* Benefits */}
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {benefits.map((benefit) => (
                  <div
                    key={benefit}
                    className="flex items-start gap-2 text-sm text-[#F8FAFC]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20D9FF]" />
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>

              {/* CTA Buttons */}
              <div className="mt-9 flex flex-col gap-4 sm:flex-row">

                {/* Get Started */}
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full shadow-xl shadow-[#146CFF]/25 sm:w-auto"
                  onClick={() => goToPage('/register')}
                >
                  Get Started with PlateGuard AI
                  <ArrowRight className="h-4 w-4 text-[#20D9FF]" />
                </Button>

                {/* Request Demo */}
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => goToPage('/contact')}
                >
                  Request a Platform Demo
                </Button>

              </div>

              <p className="mt-5 text-xs text-[#94A3B8]">
                Built for campuses, hospitals, commercial facilities,
                residential communities, and parking operators.
              </p>
            </div>

            {/* Visual panel */}
            <div className="relative lg:col-span-5">

              <motion.div
                className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-[#146CFF]/20 to-[#20D9FF]/15 blur-2xl"
                animate={{ opacity: [0.45, 0.8, 0.45] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />

              <div className="relative rounded-3xl border border-white/10 bg-[#07152B]/80 p-5 shadow-2xl backdrop-blur-xl sm:p-6">

                {/* Network Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#20D9FF]/30 bg-[#146CFF]/15">
                      <ScanLine className="h-5 w-5 text-[#20D9FF]" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#F8FAFC]">
                        PlateGuard AI Network
                      </p>

                      <p className="text-xs text-[#94A3B8]">
                        Connected mobility intelligence
                      </p>
                    </div>

                  </div>

                  <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Online
                  </span>

                </div>

                {/* Network Status */}
                <div className="mt-5 space-y-3">

                  {/* Vehicle Recognition */}
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#146CFF]/15">
                        <ScanLine className="h-4 w-4 text-[#20D9FF]" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          Vehicle Recognition
                        </p>

                        <p className="text-xs text-[#94A3B8]">
                          Live ANPR processing
                        </p>
                      </div>

                    </div>

                    <span className="text-sm font-bold text-[#20D9FF]">
                      98.7%
                    </span>

                  </div>

                  {/* Access Control */}
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          Access Control
                        </p>

                        <p className="text-xs text-[#94A3B8]">
                          Verified vehicle decisions
                        </p>
                      </div>

                    </div>

                    <span className="text-xs font-bold text-emerald-400">
                      SECURE
                    </span>

                  </div>

                  {/* Smart Parking */}
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#20D9FF]/10">
                        <ParkingCircle className="h-4 w-4 text-[#20D9FF]" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          Smart Parking
                        </p>

                        <p className="text-xs text-[#94A3B8]">
                          Live capacity monitoring
                        </p>
                      </div>

                    </div>

                    <span className="text-sm font-bold text-[#F8FAFC]">
                      72%
                    </span>

                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      </Container>
    </section>
  );
};

export default FinalCTASection;