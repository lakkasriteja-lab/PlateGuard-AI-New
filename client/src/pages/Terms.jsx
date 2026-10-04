import React from 'react';
import { ShieldCheck, ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#07152B] text-[#F8FAFC]">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#07152B]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36]">
              <ShieldCheck className="h-6 w-6 text-[#20D9FF]" />
            </div>

            <div className="text-left">
              <h1 className="text-lg font-extrabold">
                PlateGuard <span className="text-[#20D9FF]">AI</span>
              </h1>

              <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#94A3B8]">
                Smart Mobility
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-[#94A3B8] transition hover:border-[#20D9FF]/40 hover:text-[#20D9FF]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative overflow-hidden">
        {/* Background Effects */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-20 h-96 w-96 -translate-x-1/2 rounded-full bg-[#146CFF]/10 blur-[120px]" />

          <div className="absolute right-0 top-96 h-72 w-72 rounded-full bg-[#20D9FF]/5 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-5xl px-6 py-16 sm:px-8 md:py-20">
          {/* Title */}
          <div className="mb-12 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#20D9FF]/30 bg-[#146CFF]/10">
              <FileText className="h-8 w-8 text-[#20D9FF]" />
            </div>

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#20D9FF]">
              Legal Information
            </p>

            <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              Terms of Service
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#94A3B8] sm:text-base">
              These terms describe the general conditions for using the
              PlateGuard AI smart mobility platform and its associated
              services.
            </p>

            <p className="mt-4 text-xs text-[#64748B]">
              Last updated: August 2026
            </p>
          </div>

          {/* Terms Card */}
          <div className="rounded-3xl border border-white/10 bg-[#0D1D36]/80 p-6 shadow-2xl backdrop-blur-xl sm:p-10">
            <div className="space-y-10">
              {/* 1 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  1. Acceptance of Terms
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  By accessing or using PlateGuard AI, you agree to comply
                  with these Terms of Service. If you do not agree with any
                  part of these terms, you should not use the platform.
                </p>
              </section>

              {/* 2 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  2. Platform Usage
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  PlateGuard AI provides vehicle recognition, access
                  verification, parking management, and operational
                  intelligence features. Users are responsible for using the
                  platform only for legitimate organizational and operational
                  purposes.
                </p>
              </section>

              {/* 3 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  3. User Responsibilities
                </h3>

                <div className="space-y-3">
                  {[
                    'Maintain the confidentiality of account credentials.',
                    'Provide accurate information when creating an account.',
                    'Use the platform in compliance with applicable laws and regulations.',
                    'Do not attempt to interfere with or compromise platform security.',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 text-sm leading-7 text-[#94A3B8]"
                    >
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#20D9FF]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  4. Vehicle and Recognition Data
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  Organizations using PlateGuard AI are responsible for
                  ensuring that vehicle images, number-plate information,
                  access records, and other operational data are collected
                  and processed in accordance with applicable privacy and
                  data-protection requirements.
                </p>
              </section>

              {/* 5 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  5. Account Security
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  Users are responsible for protecting their login credentials
                  and for activities performed through their accounts. Any
                  suspected unauthorized access should be reported promptly.
                </p>
              </section>

              {/* 6 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  6. Availability of Services
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  We aim to maintain reliable platform availability, but
                  uninterrupted service cannot be guaranteed. Maintenance,
                  infrastructure issues, network conditions, or other
                  circumstances may temporarily affect availability.
                </p>
              </section>

              {/* 7 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  7. Intellectual Property
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  The PlateGuard AI platform, branding, interface designs,
                  software components, documentation, and related materials
                  are protected by applicable intellectual-property laws.
                </p>
              </section>

              {/* 8 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  8. Prohibited Activities
                </h3>

                <p className="mb-4 text-sm leading-7 text-[#94A3B8]">
                  Users must not misuse the platform or attempt to gain
                  unauthorized access to systems, accounts, data, or
                  infrastructure.
                </p>

                <div className="space-y-3">
                  {[
                    'Unauthorized system access or security testing.',
                    'Uploading malicious software or harmful content.',
                    'Attempting to bypass authentication or access controls.',
                    'Using the platform for unlawful activities.',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 text-sm leading-7 text-[#94A3B8]"
                    >
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#20D9FF]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 9 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  9. Limitation of Liability
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  PlateGuard AI is designed to assist organizations with
                  vehicle and parking operations. Organizations remain
                  responsible for their operational decisions, access
                  policies, and implementation of appropriate safety and
                  security procedures.
                </p>
              </section>

              {/* 10 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  10. Changes to These Terms
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  These Terms of Service may be updated periodically. Updated
                  versions will be reflected on this page with a revised
                  effective date.
                </p>
              </section>

              {/* 11 */}
              <section>
                <h3 className="mb-4 text-xl font-bold text-[#F8FAFC]">
                  11. Contact
                </h3>

                <p className="text-sm leading-7 text-[#94A3B8]">
                  For questions regarding these terms or the PlateGuard AI
                  platform, please contact the PlateGuard AI team through the
                  contact information provided on the website.
                </p>
              </section>
            </div>
          </div>

          {/* Bottom Action */}
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#146CFF] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#146CFF]/20 transition-all hover:bg-[#146CFF]/90"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to PlateGuard AI
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-8 text-center">
        <p className="text-xs text-[#64748B]">
          © 2026 PlateGuard AI. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default Terms;