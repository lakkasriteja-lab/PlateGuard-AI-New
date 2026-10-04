import React from 'react';
import {
  GraduationCap,
  ShoppingBag,
  Building2,
  House,
  Ticket,
  ParkingSquare,
  ArrowRight,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import GlassCard from '../ui/GlassCard';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

/**
 * SolutionsSection
 * "Built for Every Mobility Environment" — six industry solution cards.
 */

const solutions = [
  {
    number: '01',
    icon: GraduationCap,
    title: 'Colleges & Universities',
    description:
      'Secure campus entry, manage authorized student and staff vehicles, monitor visitor access, and maintain a complete vehicle history.',
    labels: ['Campus Access', 'Student Vehicles', 'Visitor Monitoring'],
  },
  {
    number: '02',
    icon: ShoppingBag,
    title: 'Shopping Malls',
    description:
      'Automate high-volume vehicle entry and exit, monitor parking capacity, and calculate parking fees without manual ticket handling.',
    labels: ['High-Volume Parking', 'Automated Billing', 'Capacity Monitoring'],
  },
  {
    number: '03',
    icon: Activity,
    title: 'Hospitals',
    description:
      'Support secure vehicle access while helping staff, visitors, emergency vehicles, and parking teams move efficiently.',
    labels: ['Priority Access', 'Staff Parking', 'Visitor Management'],
  },
  {
    number: '04',
    icon: House,
    title: 'Residential Communities',
    description:
      'Verify resident vehicles, manage guest access, identify restricted vehicles, and improve security at community entry points.',
    labels: ['Resident Verification', 'Guest Access', 'Security Monitoring'],
  },
  {
    number: '05',
    icon: Ticket,
    title: 'Theatres & Event Venues',
    description:
      'Manage event-time vehicle traffic, track parking occupancy, and automate entry and parking operations during peak hours.',
    labels: ['Event Traffic', 'Peak-Hour Control', 'Parking Operations'],
  },
  {
    number: '06',
    icon: ParkingSquare,
    title: 'Parking Operators',
    description:
      'Manage multiple parking zones, configure vehicle-based rates, monitor occupancy, and generate operational revenue reports.',
    labels: ['Multi-Zone Management', 'Dynamic Rates', 'Revenue Analytics'],
  },
];

export const SolutionsSection = () => {
  return (
    <section id="solutions" className="relative z-10 py-16 md:py-24 overflow-hidden">
      {/* Subtle ambient glow effects for this section */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-[#146CFF]/8 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-[#20D9FF]/6 blur-[120px] pointer-events-none" />

      <Container size="default">
        {/* Section Heading */}
        <SectionHeading
          badge="BUILT FOR EVERY ENVIRONMENT"
          title="One Intelligent Platform. Built for"
          highlightedText="Every Mobility Environment."
          description="From secure educational campuses to high-volume commercial parking facilities, PlateGuard AI adapts vehicle recognition, access control, and parking automation to the operational needs of every organization."
          align="center"
          className="mb-14"
        />

        {/* Six Solution Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {solutions.map((solution) => {
            const IconComponent = solution.icon;
            return (
              <div
                key={solution.number}
                className="group relative flex flex-col bg-[#0D1D36]/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#20D9FF]/35 hover:shadow-2xl hover:shadow-[#146CFF]/10"
              >
                {/* Card Header: Icon + Number */}
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#146CFF]/20 to-[#20D9FF]/10 border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF] transition-all duration-300 group-hover:border-[#20D9FF]/60 group-hover:scale-105 group-hover:shadow-lg group-hover:shadow-[#20D9FF]/15">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xl font-black text-white/15 group-hover:text-[#20D9FF]/30 transition-colors duration-300 select-none">
                    {solution.number}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-[#F8FAFC] mb-2 group-hover:text-white transition-colors duration-200 leading-snug">
                  {solution.title}
                </h3>

                {/* Description */}
                <p className="text-sm text-[#94A3B8] leading-relaxed mb-5 flex-1">
                  {solution.description}
                </p>

                {/* Capability Labels */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {solution.labels.map((label) => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-[#146CFF]/12 border border-[#146CFF]/25 text-[#60A5FA]"
                    >
                      <CheckCircle2 className="w-2.5 h-2.5 text-[#20D9FF]" />
                      {label}
                    </span>
                  ))}
                </div>

                {/* Explore indicator */}
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#94A3B8] group-hover:text-[#20D9FF] transition-colors duration-200 mt-auto">
                  <span>Explore Solution</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>

                {/* Subtle bottom border glow on hover */}
                <div className="absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#20D9FF]/0 to-transparent group-hover:via-[#20D9FF]/40 transition-all duration-500 rounded-full" />
              </div>
            );
          })}
        </div>

        {/* Bottom Statement & CTA */}
        <div className="mt-14 flex flex-col items-center gap-6 text-center">
          <p className="text-sm font-medium text-[#94A3B8] max-w-2xl leading-relaxed">
            One platform. Configurable workflows.{' '}
            <span className="text-[#20D9FF] font-semibold">
              Organization-specific vehicle intelligence.
            </span>
          </p>

          <Button
            variant="outline"
            size="lg"
            onClick={() => (window.location.href = '#solutions')}
          >
            Explore All Solutions
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </Container>
    </section>
  );
};

export default SolutionsSection;
