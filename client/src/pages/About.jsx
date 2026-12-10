import React from 'react';
import PageLayout from '../components/layout/PageLayout';
import Panel from '../components/ui/GlassCard';

export const About = () => {
  return (
    <PageLayout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">About PlateGuard AI</h1>
          <p className="text-sm text-[#475569] mt-2">
            Reference software implementation of &ldquo;AI-Based Vehicle-Centric Intelligent Access and Parking Management.&rdquo;
          </p>
        </div>
        <Panel className="p-5 flex flex-col gap-3 text-xs text-[#475569] leading-relaxed">
          <p>
            PlateGuard AI connects optical license plate perception with persistent vehicle identity, deterministic access policies, transactional entry/exit presence, priority parking allocation, multi-camera bounded queues, and multi-tenant PostgreSQL isolation.
          </p>
          <p>
            Known research boundaries: recognition accuracy requires evaluation against a labeled benchmark dataset; low-light night-time capture requires IR illumination hardware; physical RTSP camera and barrier relay integration remain future site deployment validation.
          </p>
        </Panel>
      </div>
    </PageLayout>
  );
};

export default About;
