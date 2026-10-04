import React from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  ScanLine,
  ShieldCheck,
  ClipboardCheck,
  Receipt,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  ParkingSquare,
  Scan,
} from 'lucide-react';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import GlassCard from '../ui/GlassCard';
import Badge from '../ui/Badge';

const steps = [
  {
    number: '01',
    icon: Upload,
    title: 'Capture Vehicle',
    description:
      'Upload a vehicle image through the secure scanner interface. Live camera scanning will be added as a future enhancement.',
    techLabel: null,
    color: '#20D9FF',
  },
  {
    number: '02',
    icon: ScanLine,
    title: 'AI Detects Plate',
    description:
      'The AI service identifies the number plate, extracts the plate text, and calculates a confidence score.',
    techLabel: 'YOLO + OCR',
    color: '#146CFF',
  },
  {
    number: '03',
    icon: ShieldCheck,
    title: 'Verify Access',
    description:
      'The platform checks organization-specific vehicle records and determines whether the vehicle is authorized, restricted, blacklisted, or unregistered.',
    techLabel: 'ACCESS ENGINE',
    color: '#20D9FF',
  },
  {
    number: '04',
    icon: ClipboardCheck,
    title: 'Record Movement',
    description:
      'The system records the vehicle entry or exit with timestamps and maintains a complete operational history.',
    techLabel: 'ACTIVITY LOG',
    color: '#146CFF',
  },
  {
    number: '05',
    icon: Receipt,
    title: 'Automate Parking',
    description:
      'The platform updates parking capacity, calculates the parking duration, and generates the applicable parking fee.',
    techLabel: 'SMART BILLING',
    color: '#20D9FF',
  },
];

const resultIndicators = [
  { icon: Scan, label: 'Plate Detected', description: 'TS 09 AB 4821' },
  { icon: ShieldCheck, label: 'Access Verified', description: 'AUTHORIZED' },
  { icon: ParkingSquare, label: 'Parking Updated', description: 'Slot 4B • Fee Calculated' },
];

export const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="relative z-10 py-16 md:py-24">
      <Container size="default">
        {/* Section Heading */}
        <SectionHeading
          badge="INTELLIGENT WORKFLOW"
          title="From Vehicle Detection to"
          highlightedText="Automated Action"
          description="PlateGuard AI converts a vehicle image into a secure access decision and a complete parking operation through one connected intelligent workflow."
          align="center"
          className="mb-12"
        />

        {/* Compact AI Processing Visual */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-14 flex-wrap">
          {/* Input */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#94A3B8]">
              Input
            </span>
            <div className="px-4 py-2 rounded-xl bg-[#0D1D36] border border-[#20D9FF]/30 font-mono text-sm font-bold text-white tracking-widest shadow-inner">
              TS 09 AB 4821
            </div>
          </div>

          {/* Arrow + ANALYZING */}
          <div className="flex flex-col items-center gap-1">
            <motion.div
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#146CFF]/20 border border-[#146CFF]/40"
              animate={{ opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-[#20D9FF]"
                animate={{ scale: [1, 1.4, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#20D9FF]">
                Analyzing
              </span>
            </motion.div>
            <ArrowRight className="w-5 h-5 text-[#20D9FF]/50 mt-0.5" />
          </div>

          {/* Output */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#94A3B8]">
              Output
            </span>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 font-bold text-xs text-emerald-400 tracking-widest shadow-inner">
              <CheckCircle2 className="w-3.5 h-3.5" />
              AUTHORIZED
            </div>
          </div>
        </div>

        {/* ─── WORKFLOW STEPS ─── */}

        {/* Desktop: Horizontal layout (hidden on mobile) */}
        <div className="hidden lg:block relative">
          {/* Horizontal connector line behind the cards */}
          <div className="absolute top-[52px] left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#20D9FF]/25 to-transparent z-0" />

          <div className="grid grid-cols-5 gap-4 relative z-10">
            {steps.map((step, index) => {
              const IconComponent = step.icon;
              return (
                <div key={step.number} className="flex flex-col items-center gap-0 group">
                  {/* Icon Circle (sits on top of the connector line) */}
                  <div
                    className="w-[52px] h-[52px] rounded-full border-2 flex items-center justify-center mb-4 shadow-lg transition-all duration-300 group-hover:scale-110"
                    style={{
                      borderColor: step.color + '60',
                      backgroundColor: step.color + '15',
                      boxShadow: `0 0 18px ${step.color}20`,
                    }}
                  >
                    <IconComponent className="w-5 h-5" style={{ color: step.color }} />
                  </div>

                  {/* Card */}
                  <GlassCard
                    className="w-full flex flex-col gap-2.5 p-4 text-center border-white/10 group-hover:border-[#20D9FF]/30 transition-all duration-300"
                    hover={false}
                  >
                    <span className="font-mono text-xs font-black text-[#20D9FF]/40 group-hover:text-[#20D9FF]/60 transition-colors">
                      {step.number}
                    </span>
                    <h4 className="text-sm font-bold text-[#F8FAFC] leading-snug">
                      {step.title}
                    </h4>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      {step.description}
                    </p>
                    {step.techLabel && (
                      <span className="mt-1 inline-flex self-center items-center px-2 py-0.5 rounded-full bg-[#146CFF]/15 border border-[#146CFF]/30 text-[9px] font-bold uppercase tracking-wider text-[#60A5FA]">
                        {step.techLabel}
                      </span>
                    )}
                  </GlassCard>

                  {/* Arrow connector between steps (not after last) */}
                  {index < steps.length - 1 && (
                    <div className="absolute top-[26px] z-10"
                      style={{ left: `calc(${(index + 1) * 20}% - 10px)` }}
                    >
                      <ArrowRight className="w-4 h-4 text-[#20D9FF]/30" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet: Vertical layout (shown only below lg) */}
        <div className="lg:hidden flex flex-col gap-0">
          {steps.map((step, index) => {
            const IconComponent = step.icon;
            return (
              <div key={step.number} className="flex gap-4">
                {/* Left column: icon + vertical connector */}
                <div className="flex flex-col items-center flex-shrink-0">
                  <div
                    className="w-11 h-11 rounded-full border-2 flex items-center justify-center flex-shrink-0 z-10"
                    style={{
                      borderColor: step.color + '60',
                      backgroundColor: step.color + '15',
                    }}
                  >
                    <IconComponent className="w-4.5 h-4.5" style={{ color: step.color }} />
                  </div>
                  {/* Vertical connector line (not after the last step) */}
                  {index < steps.length - 1 && (
                    <div className="w-px flex-1 min-h-[32px] bg-gradient-to-b from-[#20D9FF]/30 to-transparent mt-1 mb-1" />
                  )}
                </div>

                {/* Right column: card content */}
                <div className={`pb-6 flex-1 ${index === steps.length - 1 ? '' : ''}`}>
                  <GlassCard className="flex flex-col gap-2 p-4 border-white/10" hover={false}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black text-[#20D9FF]/50">
                        {step.number}
                      </span>
                      {step.techLabel && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#146CFF]/15 border border-[#146CFF]/30 text-[9px] font-bold uppercase tracking-wider text-[#60A5FA]">
                          {step.techLabel}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-[#F8FAFC]">{step.title}</h4>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{step.description}</p>
                  </GlassCard>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Result Panel */}
        <div className="mt-14">
          <GlassCard className="flex flex-col items-center gap-6 text-center p-8 border-[#20D9FF]/20 bg-[#0D1D36]/90">
            {/* Panel Title & Description */}
            <div className="flex flex-col gap-2 max-w-2xl">
              <h3 className="text-xl font-bold text-[#F8FAFC]">
                One Scan.{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#146CFF] to-[#20D9FF]">
                  One Connected Decision.
                </span>
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                PlateGuard AI connects recognition, verification, access logging, parking management, and automated billing without requiring separate manual systems.
              </p>
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-white/10" />

            {/* Three Result Indicators */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
              {resultIndicators.map((indicator) => {
                const IndicatorIcon = indicator.icon;
                return (
                  <div
                    key={indicator.label}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                      <IndicatorIcon className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold text-[#F8FAFC]">{indicator.label}</span>
                      <span className="text-[11px] text-emerald-400/80 font-mono">{indicator.description}</span>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 ml-auto flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </Container>
    </section>
  );
};

export default HowItWorksSection;
