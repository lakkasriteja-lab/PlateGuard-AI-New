import React from 'react';
import {
  BrainCircuit,
  ShieldCheck,
  ScanLine,
  BarChart3,
  Building2,
  CheckCircle2,
} from 'lucide-react';

import Container from '../ui/Container';
import Badge from '../ui/Badge';
import GlassCard from '../ui/GlassCard';

const AboutSection = () => {
  const platformValues = [
    {
      title: 'Intelligent Recognition',
      description:
        'AI-powered number-plate recognition helps identify vehicles quickly and accurately at every entry point.',
      icon: BrainCircuit,
    },
    {
      title: 'Secure Access',
      description:
        'Automated verification supports safer vehicle access decisions for modern organizations and facilities.',
      icon: ShieldCheck,
    },
    {
      title: 'Connected Operations',
      description:
        'Live monitoring, parking intelligence, and operational insights work together through one platform.',
      icon: BarChart3,
    },
  ];

  const platformHighlights = [
    'Built for campuses, hospitals, malls, and residential communities',
    'Designed for secure and scalable mobility operations',
    'Combines recognition, access control, parking, and analytics',
  ];

  return (
    <section
      id="about"
      className="relative overflow-hidden py-16 md:py-24"
    >
      {/* Background Glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 top-1/4 h-80 w-80 rounded-full bg-[#146CFF]/10 blur-[120px]" />

        <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-[#20D9FF]/10 blur-[120px]" />
      </div>

      <Container size="default">
        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left Content */}
          <div>
            <Badge
              variant="cyan"
              className="mb-6 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider"
            >
              <Building2 className="h-3.5 w-3.5" />
              ABOUT PLATEGUARD AI
            </Badge>

            <h2 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-[#F8FAFC] sm:text-4xl lg:text-5xl">
              Building the Future of{' '}
              <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                Intelligent Mobility.
              </span>
            </h2>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
              PlateGuard AI is a smart vehicle intelligence platform designed
              to make vehicle entry, access verification, parking management,
              and operational monitoring more secure, connected, and
              efficient.
            </p>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#94A3B8]">
              Our goal is to help organizations move beyond manual vehicle
              monitoring by bringing AI-powered recognition and real-time
              mobility intelligence into one modern platform.
            </p>

            {/* Highlights */}
            <div className="mt-8 space-y-4">
              {platformHighlights.map((highlight) => (
                <div
                  key={highlight}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#20D9FF]/20 bg-[#146CFF]/10">
                    <CheckCircle2 className="h-4 w-4 text-[#20D9FF]" />
                  </div>

                  <p className="text-sm leading-6 text-[#CBD5E1]">
                    {highlight}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Platform Cards */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-[#146CFF]/15 to-[#20D9FF]/10 blur-2xl" />

            <GlassCard className="relative border-[#20D9FF]/20 bg-[#0D1D36]/80 p-5 shadow-2xl backdrop-blur-xl sm:p-7">
              {/* Header */}
              <div className="mb-6 flex items-center gap-4 border-b border-white/10 pb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#20D9FF]/30 bg-[#146CFF]/15">
                  <ScanLine className="h-6 w-6 text-[#20D9FF]" />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">
                    One Connected Platform
                  </h3>

                  <p className="mt-1 text-sm text-[#94A3B8]">
                    Intelligence across every vehicle operation
                  </p>
                </div>
              </div>

              {/* Value Cards */}
              <div className="space-y-4">
                {platformValues.map((value) => {
                  const IconComponent = value.icon;

                  return (
                    <div
                      key={value.title}
                      className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-all duration-300 hover:border-[#20D9FF]/30 hover:bg-[#146CFF]/10"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#07152B]">
                          <IconComponent className="h-5 w-5 text-[#20D9FF]" />
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-[#F8FAFC]">
                            {value.title}
                          </h4>

                          <p className="mt-1.5 text-sm leading-6 text-[#94A3B8]">
                            {value.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Status */}
              <div className="mt-6 flex items-center justify-between rounded-xl border border-[#20D9FF]/15 bg-[#146CFF]/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#20D9FF]" />

                  <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Mobility Intelligence
                  </span>
                </div>

                <span className="text-xs font-bold text-[#20D9FF]">
                  CONNECTED
                </span>
              </div>
            </GlassCard>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default AboutSection;