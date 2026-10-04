import React from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ScanLine,
  CircleCheck,
  CircleX,
  Ban,
  ArrowRight,
  LockKeyhole,
  Car,
} from 'lucide-react';

import Container from '../ui/Container';
import Badge from '../ui/Badge';
import GlassCard from '../ui/GlassCard';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';

const accessStates = [
  {
    title: 'Authorized Vehicle',
    description: 'Vehicle is registered and approved for secure entry.',
    icon: CircleCheck,
    status: 'ACCESS GRANTED',
    color: 'emerald',
  },
  {
    title: 'Restricted Vehicle',
    description: 'Vehicle requires additional verification before entry.',
    icon: ShieldCheck,
    status: 'MANUAL REVIEW',
    color: 'amber',
  },
  {
    title: 'Blacklisted Vehicle',
    description: 'Restricted vehicle detected and access is denied.',
    icon: Ban,
    status: 'ACCESS DENIED',
    color: 'red',
  },
];

const colorClasses = {
  emerald: {
    icon: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    badge: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
    line: 'from-emerald-400/70',
  },
  amber: {
    icon: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
    badge: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
    line: 'from-amber-400/70',
  },
  red: {
    icon: 'text-red-400 bg-red-400/10 border-red-400/20',
    badge: 'bg-red-400/10 text-red-300 border-red-400/20',
    line: 'from-red-400/70',
  },
};

const SecurityAccessSection = () => {
  return (
    <section
      id="security-access"
      className="relative overflow-hidden py-20 md:py-28"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-1/4 h-72 w-72 rounded-full bg-[#146CFF]/10 blur-[120px]" />
        <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-[#20D9FF]/10 blur-[140px]" />
      </div>

      <Container size="default">
        <div className="relative z-10">
          <SectionHeading
            badge="SECURE ACCESS INTELLIGENCE"
            title="Every Vehicle. Verified Before Every Entry."
            highlightedText="Verified Before Every Entry."
            description="PlateGuard AI converts every vehicle scan into an intelligent access decision using organization-specific authorization rules."
            align="center"
          />

          <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <GlassCard className="relative overflow-hidden p-6 sm:p-8 lg:col-span-5">
              <div className="absolute right-0 top-0 h-44 w-44 rounded-full bg-[#20D9FF]/10 blur-3xl" />

              <div className="relative">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#20D9FF]/30 bg-[#146CFF]/15">
                      <ScanLine className="h-5 w-5 text-[#20D9FF]" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#F8FAFC]">
                        Access Decision Engine
                      </p>
                      <p className="text-xs text-[#94A3B8]">
                        Gate Alpha · Live Verification
                      </p>
                    </div>
                  </div>

                  <Badge variant="cyan">LIVE</Badge>
                </div>

                <div className="mt-7 rounded-2xl border border-white/10 bg-[#07152B]/80 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#94A3B8]">
                      Detected Vehicle
                    </span>

                    <span className="flex items-center gap-1.5 text-xs text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      Verified
                    </span>
                  </div>

                  <div className="mt-6 flex flex-col items-center">
                    <div className="relative flex h-28 w-full items-center justify-center rounded-2xl border border-[#20D9FF]/20 bg-gradient-to-br from-[#146CFF]/10 to-[#20D9FF]/5">
                      <Car className="h-20 w-20 text-[#94A3B8]/50" />

                      <motion.div
                        className="absolute left-6 right-6 h-px bg-[#20D9FF] shadow-[0_0_14px_#20D9FF]"
                        animate={{ top: ['25%', '75%', '25%'] }}
                        transition={{
                          duration: 2.8,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                    </div>

                    <div className="mt-5 rounded-lg border border-yellow-400/30 bg-black/40 px-5 py-2 font-mono text-lg font-extrabold tracking-widest text-white">
                      TS 09 AB 4821
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                      Recognition
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#F8FAFC]">
                      98.7%
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
                    <p className="text-[11px] uppercase tracking-wider text-emerald-300/70">
                      Decision
                    </p>
                    <p className="mt-1 text-sm font-bold text-emerald-400">
                      AUTHORIZED
                    </p>
                  </div>
                </div>
              </div>
            </GlassCard>

            <div className="flex flex-col gap-4 lg:col-span-7">
              {accessStates.map((state, index) => {
                const Icon = state.icon;
                const colors = colorClasses[state.color];

                return (
                  <motion.div
                    key={state.title}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                  >
                    <GlassCard
                      hover
                      className="group relative overflow-hidden p-5 sm:p-6"
                    >
                      <div
                        className={`absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b ${colors.line} to-transparent`}
                      />

                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                        <div
                          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${colors.icon}`}
                        >
                          <Icon className="h-6 w-6 transition-transform duration-300 group-hover:scale-110" />
                        </div>

                        <div className="flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-lg font-bold text-[#F8FAFC]">
                              {state.title}
                            </h3>

                            <span
                              className={`rounded-full border px-3 py-1 text-[10px] font-bold tracking-wider ${colors.badge}`}
                            >
                              {state.status}
                            </span>
                          </div>

                          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                            {state.description}
                          </p>
                        </div>

                        <ArrowRight className="h-5 w-5 shrink-0 text-[#20D9FF]/60 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#20D9FF]" />
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}

              <div className="mt-3 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#146CFF]/20 bg-[#146CFF]/[0.06] p-6 sm:flex-row sm:items-center">
                <div className="flex gap-4">
                  <LockKeyhole className="mt-0.5 h-6 w-6 shrink-0 text-[#20D9FF]" />

                  <div>
                    <h3 className="font-bold text-[#F8FAFC]">
                      Organization-Specific Access Rules
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Configure whitelist, blacklist, restricted access, and
                      vehicle verification rules for every organization.
                    </p>
                  </div>
                </div>

                <Button variant="outline" size="md">
                  Explore Access Control
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default SecurityAccessSection;