import React from 'react';
import {
  ShieldCheck,
  LockKeyhole,
  Database,
  Eye,
  UserCheck,
  Mail,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

const Privacy = () => {
  const privacyPoints = [
    {
      icon: Database,
      title: 'Information We Collect',
      description:
        'PlateGuard AI may collect account information, vehicle details, number-plate information, access records, parking activity, and platform usage data required to provide intelligent mobility services.',
    },
    {
      icon: Eye,
      title: 'How We Use Information',
      description:
        'The collected information is used to support vehicle recognition, access verification, parking management, operational analytics, security monitoring, and continuous platform improvement.',
    },
    {
      icon: LockKeyhole,
      title: 'Data Security',
      description:
        'We use appropriate technical and organizational security measures to help protect platform information from unauthorized access, misuse, alteration, or disclosure.',
    },
    {
      icon: UserCheck,
      title: 'User Control',
      description:
        'Organizations and authorized users can review, update, or request changes to their account information according to applicable policies and access permissions.',
    },
  ];

  const handleBackToHome = () => {
    window.location.href = '/';
  };

  return (
    <main className="min-h-screen bg-[#07152B] pt-8 pb-16 text-[#F8FAFC]">
      {/* Background Effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-20 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#146CFF]/15 blur-[140px]" />

        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-[#20D9FF]/10 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(
                to right,
                #20D9FF 1px,
                transparent 1px
              ),
              linear-gradient(
                to bottom,
                #20D9FF 1px,
                transparent 1px
              )
            `,
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Back Button */}
        <button
          type="button"
          onClick={handleBackToHome}
          className="mb-10 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-[#94A3B8] transition-all duration-200 hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>

        {/* Header */}
        <section className="overflow-hidden rounded-[2rem] border border-[#20D9FF]/20 bg-[#0D1D36]/80 px-6 py-12 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-10 md:py-16 lg:px-16">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#20D9FF]/30 bg-[#146CFF]/15 shadow-lg shadow-[#146CFF]/20">
              <ShieldCheck className="h-8 w-8 text-[#20D9FF]" />
            </div>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.25em] text-[#20D9FF]">
              PlateGuard AI
            </p>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-5xl">
              Privacy Policy
            </h1>

            <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-[#94A3B8] sm:text-lg">
              Your privacy and data security are important to us. This policy
              explains how PlateGuard AI collects, uses, protects, and manages
              information across our intelligent vehicle mobility platform.
            </p>

            <p className="mt-6 text-sm text-[#64748B]">
              Last updated: August 2026
            </p>
          </div>
        </section>

        {/* Privacy Overview Cards */}
        <section className="mt-10 grid gap-5 md:grid-cols-2">
          {privacyPoints.map((point) => {
            const IconComponent = point.icon;

            return (
              <article
                key={point.title}
                className="rounded-2xl border border-white/10 bg-[#0D1D36]/65 p-6 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-[#20D9FF]/30"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10">
                  <IconComponent className="h-5 w-5 text-[#20D9FF]" />
                </div>

                <h2 className="mt-5 text-xl font-bold text-[#F8FAFC]">
                  {point.title}
                </h2>

                <p className="mt-3 text-sm leading-7 text-[#94A3B8]">
                  {point.description}
                </p>
              </article>
            );
          })}
        </section>

        {/* Detailed Policy */}
        <section className="mt-10 rounded-[2rem] border border-white/10 bg-[#0D1D36]/70 p-6 backdrop-blur-xl sm:p-10 lg:p-12">
          <div className="max-w-4xl">
            <h2 className="text-2xl font-extrabold text-[#F8FAFC] sm:text-3xl">
              Our Privacy Commitments
            </h2>

            <p className="mt-4 leading-8 text-[#94A3B8]">
              PlateGuard AI is designed to help organizations manage vehicle
              access, number-plate recognition, parking operations, and
              mobility intelligence through a secure connected platform.
              Information is handled only for legitimate platform,
              operational, security, and service-related purposes.
            </p>

            <div className="mt-8 space-y-5">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#20D9FF]" />

                <div>
                  <h3 className="font-bold text-[#F8FAFC]">
                    Purpose-Limited Data Usage
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[#94A3B8]">
                    Platform information is used to deliver vehicle
                    recognition, access decisions, parking intelligence,
                    security monitoring, and related operational services.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#20D9FF]" />

                <div>
                  <h3 className="font-bold text-[#F8FAFC]">
                    Controlled Access
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[#94A3B8]">
                    Access to platform information is intended to be limited to
                    authorized users and organizations based on their roles,
                    permissions, and operational requirements.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#20D9FF]" />

                <div>
                  <h3 className="font-bold text-[#F8FAFC]">
                    Security and Protection
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[#94A3B8]">
                    We work to maintain appropriate safeguards for information
                    processed through the platform and continuously improve our
                    security practices.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#20D9FF]" />

                <div>
                  <h3 className="font-bold text-[#F8FAFC]">
                    Policy Updates
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[#94A3B8]">
                    This privacy policy may be updated as the platform evolves,
                    new features are introduced, or applicable requirements
                    change. The latest version will be available on this page.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="mt-10 rounded-[2rem] border border-[#20D9FF]/20 bg-gradient-to-r from-[#146CFF]/15 to-[#20D9FF]/10 p-7 text-center sm:p-10">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#20D9FF]/30 bg-[#07152B]/60">
              <Mail className="h-6 w-6 text-[#20D9FF]" />
            </div>

            <h2 className="mt-5 text-2xl font-extrabold text-[#F8FAFC]">
              Questions About Privacy?
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#94A3B8]">
              For privacy-related questions or requests, contact the PlateGuard
              AI team.
            </p>

            <a
              href="mailto:hello@plateguard.ai"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#146CFF] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#146CFF]/25 transition-all duration-200 hover:bg-[#0F5FE0]"
            >
              Contact Privacy Support
            </a>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Privacy;