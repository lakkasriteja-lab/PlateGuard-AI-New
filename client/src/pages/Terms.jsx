import React from 'react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const Terms = () => (
  <PageLayout>
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Operational Terms</h1>
      <Panel className="p-5 text-xs text-[#475569] leading-relaxed">
        PlateGuard AI is provided as an IEEE research demonstration and enterprise vehicle intelligence reference platform. Physical gate hardware relays and external RTSP feeds require site-level safety validation prior to unmanned deployment.
      </Panel>
    </div>
  </PageLayout>
);

export default Terms;
