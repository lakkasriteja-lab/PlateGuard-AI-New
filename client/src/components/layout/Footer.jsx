import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Globe2,
  Share2,
  Send,
  ArrowUp,
} from 'lucide-react';

export const Footer = () => {
  const scrollToSection = (sectionId) => {
    const section = document.querySelector(sectionId);

    if (section) {
      section.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  const platformLinks = [
    { name: 'Vehicle Recognition', target: '#features' },
    { name: 'Access Control', target: '#security' },
    { name: 'Smart Parking', target: '#solutions' },
    { name: 'Live Dashboard', target: '#dashboard' },
  ];

  const solutionLinks = [
    { name: 'Colleges & Campuses', target: '#solutions' },
    { name: 'Hospitals', target: '#solutions' },
    { name: 'Shopping Malls', target: '#solutions' },
    { name: 'Residential Communities', target: '#solutions' },
    { name: 'Parking Operators', target: '#solutions' },
  ];

  return (
    <footer
      id="contact"
      className="relative overflow-hidden border-t border-white/10 bg-[#07152B]"
    >
      {/* Background Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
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
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-6 py-16 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:pr-6">
            <button
              type="button"
              onClick={() => scrollToSection('#home')}
              className="group mb-6 flex items-center gap-3 text-left"
              aria-label="Go to home"
            >
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-lg shadow-[#146CFF]/20">
                <ShieldCheck className="h-7 w-7 text-[#20D9FF]" />

                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#20D9FF]" />
              </div>

              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                  PlateGuard <span className="text-[#20D9FF]">AI</span>
                </h2>

                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#94A3B8]">
                  Smart Mobility Intelligence
                </p>
              </div>
            </button>

            <p className="max-w-sm text-sm leading-7 text-[#94A3B8]">
              PlateGuard AI brings intelligent vehicle recognition, secure
              access verification, smart parking, and real-time operational
              insights into one connected mobility platform.
            </p>

            {/* Action Buttons */}
            <div className="mt-7 flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('#home')}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-all duration-200 hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
                aria-label="Go to PlateGuard home"
              >
                <Globe2 className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('#about')}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-all duration-200 hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
                aria-label="View about section"
              >
                <Share2 className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('#contact')}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-[#94A3B8] transition-all duration-200 hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
                aria-label="Go to contact section"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="mb-6 text-base font-bold uppercase tracking-wide text-[#F8FAFC]">
              Platform
            </h3>

            <div className="flex flex-col items-start gap-4">
              {platformLinks.map((link) => (
                <button
                  key={link.name}
                  type="button"
                  onClick={() => scrollToSection(link.target)}
                  className="text-left text-sm text-[#94A3B8] transition-colors duration-200 hover:text-[#20D9FF]"
                >
                  {link.name}
                </button>
              ))}
            </div>
          </div>

          {/* Solution Links */}
          <div>
            <h3 className="mb-6 text-base font-bold uppercase tracking-wide text-[#F8FAFC]">
              Solutions
            </h3>

            <div className="flex flex-col items-start gap-4">
              {solutionLinks.map((link) => (
                <button
                  key={link.name}
                  type="button"
                  onClick={() => scrollToSection(link.target)}
                  className="text-left text-sm text-[#94A3B8] transition-colors duration-200 hover:text-[#20D9FF]"
                >
                  {link.name}
                </button>
              ))}
            </div>
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="mb-6 text-base font-bold uppercase tracking-wide text-[#F8FAFC]">
              Contact
            </h3>

            <div className="flex flex-col gap-5">
              <a
                href="mailto:hello@plateguard.ai"
                className="group flex items-center gap-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10 text-[#20D9FF] transition-colors group-hover:border-[#20D9FF]/50">
                  <Mail className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-[#64748B]">Email us</p>

                  <p className="mt-1 text-sm text-[#94A3B8] transition-colors group-hover:text-[#20D9FF]">
                    hello@plateguard.ai
                  </p>
                </div>
              </a>

              <a
                href="tel:+919000000000"
                className="group flex items-center gap-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10 text-[#20D9FF] transition-colors group-hover:border-[#20D9FF]/50">
                  <Phone className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-[#64748B]">Call us</p>

                  <p className="mt-1 text-sm text-[#94A3B8] transition-colors group-hover:text-[#20D9FF]">
                    +91 90000 00000
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10 text-[#20D9FF]">
                  <MapPin className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-[#64748B]">Headquarters</p>

                  <p className="mt-1 text-sm leading-6 text-[#94A3B8]">
                    Hyderabad, Telangana, India
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-14 flex flex-col gap-5 border-t border-white/10 pt-8 text-sm text-[#64748B] md:flex-row md:items-center md:justify-between">
          <p>© 2026 PlateGuard AI. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/privacy"
              className="transition-colors hover:text-[#20D9FF]"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms"
              className="transition-colors hover:text-[#20D9FF]"
            >
              Terms of Service
            </Link>

            <button
              type="button"
              onClick={() => scrollToSection('#home')}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 font-medium text-[#94A3B8] transition-all duration-200 hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
            >
              Back to top
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;