import React from 'react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const Privacy = () => (
  <PageLayout>
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Privacy & Tenant Isolation</h1>
      <Panel className="p-5 text-xs text-[#475569] leading-relaxed">
        All vehicle, access, movement, parking, camera, alert, and audit records are strictly partitioned by organization_id in PostgreSQL and authenticated via signed JWT bearer tokens.
      </Panel>
    </div>
  </PageLayout>
);

export default Privacy;
