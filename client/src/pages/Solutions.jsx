import React from 'react';
import { Building2, Activity, GraduationCap, ShoppingBag } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const Solutions = () => {
  const sectors = [
    { icon: GraduationCap, title: 'University Campuses', desc: 'Separate faculty, student, visitor, and emergency vehicle access policies with zone-based parking.' },
    { icon: Activity, title: 'Hospitals & Emergency Centers', desc: 'Priority slot allocation for emergency response bays and staff shift scheduling.' },
    { icon: Building2, title: 'Enterprise Tech Parks', desc: 'Strict multi-tenant isolation per tenant organization with shared physical gate infrastructure.' },
    { icon: ShoppingBag, title: 'Commercial & Parking Operators', desc: 'Automated dwell time tracking, tariff calculation, and exit bay release.' },
  ];

  return (
    <PageLayout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 flex flex-col gap-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">Deployment Environments</h1>
          <p className="text-sm text-[#475569] mt-2">
            Designed for multi-tenant campuses, healthcare complexes, and gated enterprise facilities.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sectors.map((s) => {
            const Icon = s.icon;
            return (
              <Panel key={s.title} className="p-5 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{s.title}</h2>
                <p className="text-xs text-[#475569] leading-relaxed">{s.desc}</p>
              </Panel>
            );
          })}
        </div>
      </div>
    </PageLayout>
  );
};

export default Solutions;
