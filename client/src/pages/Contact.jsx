import React from 'react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const Contact = () => (
  <PageLayout>
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Research & Deployment Inquiries</h1>
      <Panel className="p-5 text-xs text-[#475569] leading-relaxed">
        For research evaluation or deployment documentation, refer to the repository&apos;s technical docs in{' '}
        <span className="font-mono-num text-[#0F172A]">docs/ARCHITECTURE.md</span> and{' '}
        <span className="font-mono-num text-[#0F172A]">docs/TESTING_AND_EVALUATION.md</span>.
      </Panel>
    </div>
  </PageLayout>
);

export default Contact;
