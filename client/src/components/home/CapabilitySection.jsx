import React from 'react';
import { ScanLine, ShieldCheck, ParkingSquare, CheckCircle2, ArrowRight } from 'lucide-react';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import GlassCard from '../ui/GlassCard';
import Badge from '../ui/Badge';

export const CapabilitySection = () => {
  const capabilities = [
    {
      number: '01',
      icon: ScanLine,
      title: 'AI Number-Plate Recognition',
      description:
        'Upload a vehicle image and intelligently detect the number plate, extract the plate text, calculate confidence, and allow manual verification when needed.',
      points: [
        'Number-plate detection',
        'OCR text extraction',
        'Confidence-based verification',
        'Manual correction support',
      ],
      techLabel: 'YOLO + OpenCV + OCR',
      badgeVariant: 'cyan',
    },
    {
      number: '02',
      icon: ShieldCheck,
      title: 'Secure Vehicle Access',
      description:
        'Verify whether a vehicle is authorized, restricted, blacklisted, or unregistered using organization-specific vehicle rules.',
      points: [
        'Whitelist management',
        'Blacklist detection',
        'Access granted or denied',
        'Complete entry history',
      ],
      techLabel: 'ACCESS INTELLIGENCE',
      badgeVariant: 'blue',
    },
    {
      number: '03',
      icon: ParkingSquare,
      title: 'Smart Parking Automation',
      description:
        'Automate vehicle entry and exit, monitor parking capacity, calculate parking duration, and generate parking fees automatically.',
      points: [
        'Live capacity tracking',
        'Entry and exit records',
        'Vehicle-type pricing',
        'Automated fee calculation',
      ],
      techLabel: 'SMART BILLING',
      badgeVariant: 'cyan',
    },
  ];

  return (
    <section className="relative z-10 py-16 md:py-24">
      <Container size="default">
        {/* Section Header */}
        <SectionHeading
          badge="INTELLIGENT MOBILITY PLATFORM"
          title="One Platform."
          highlightedText="Three Intelligent Systems."
          description="PlateGuard AI connects vehicle recognition, access intelligence, and parking automation through one secure platform built for modern organizations."
          align="center"
          className="mb-14"
        />

        {/* Desktop Process Connector Bar */}
        <div className="hidden lg:flex items-center justify-around max-w-4xl mx-auto mb-10 px-6 py-2.5 rounded-full bg-[#0D1D36]/60 border border-white/5 backdrop-blur-sm text-xs font-mono text-[#94A3B8]">
          <span className="flex items-center gap-2 text-[#20D9FF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20D9FF]" />
            AI Recognition
          </span>
          <ArrowRight className="w-4 h-4 text-[#20D9FF]/40" />
          <span className="flex items-center gap-2 text-[#20D9FF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#146CFF]" />
            Access Decision
          </span>
          <ArrowRight className="w-4 h-4 text-[#20D9FF]/40" />
          <span className="flex items-center gap-2 text-[#20D9FF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20D9FF]" />
            Parking Automation
          </span>
        </div>

        {/* Three Large Capability Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {capabilities.map((item) => {
            const IconComponent = item.icon;
            return (
              <GlassCard
                key={item.number}
                hover={true}
                className="flex flex-col justify-between p-7 sm:p-8 group border-white/10 hover:border-[#20D9FF]/40 transition-all duration-300"
              >
                <div className="flex flex-col gap-6">
                  {/* Card Header: Icon, Number & Tech Badge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#146CFF]/20 to-[#20D9FF]/10 border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF] group-hover:scale-105 group-hover:border-[#20D9FF]/60 transition-all duration-200 shadow-inner">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <span className="font-mono text-2xl font-black text-white/20 group-hover:text-[#20D9FF]/40 transition-colors duration-200">
                        {item.number}
                      </span>
                    </div>

                    <Badge variant={item.badgeVariant} className="text-[10px] uppercase font-bold tracking-wider">
                      {item.techLabel}
                    </Badge>
                  </div>

                  {/* Title & Description */}
                  <div className="flex flex-col gap-2.5">
                    <h3 className="text-xl font-bold text-[#F8FAFC] group-hover:text-white transition-colors duration-200">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Bullet Feature Points */}
                  <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                    {item.points.map((pt, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-[#F8FAFC]/90">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20D9FF] shrink-0" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {/* Bottom Centered Connecting Statement */}
        <div className="mt-14 text-center">
          <p className="text-sm font-medium text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
            From vehicle detection to secure access and automated parking —{' '}
            <span className="text-[#20D9FF] font-semibold">
              every operation stays connected.
            </span>
          </p>
        </div>
      </Container>
    </section>
  );
};

export default CapabilitySection;
