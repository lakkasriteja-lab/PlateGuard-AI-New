import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Phone,
  Building2,
  User,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  Clock3,
  MapPin,
  Sparkles,
} from 'lucide-react';

import Button from '../components/ui/Button';

export const Contact = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    organization: '',
    email: '',
    phone: '',
    organizationType: '',
    message: '',
  });

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setMessage('');
    setMessageType('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const {
      fullName,
      organization,
      email,
      phone,
      organizationType,
      message: userMessage,
    } = formData;

    if (
      !fullName.trim() ||
      !organization.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !organizationType ||
      !userMessage.trim()
    ) {
      setMessage('Please complete all the required fields.');
      setMessageType('error');
      return;
    }

    setMessage(
      'Your platform demo request has been submitted successfully. Our team will contact you soon.'
    );
    setMessageType('success');

    setFormData({
      fullName: '',
      organization: '',
      email: '',
      phone: '',
      organizationType: '',
      message: '',
    });
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07152B] px-4 py-8 sm:px-6 lg:px-8">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-120px] top-[-100px] h-96 w-96 rounded-full bg-[#146CFF]/20 blur-[140px]" />

        <div className="absolute bottom-[-160px] right-[-120px] h-[32rem] w-[32rem] rounded-full bg-[#20D9FF]/15 blur-[170px]" />

        <div
          className="absolute inset-0 opacity-[0.045]"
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

      <div className="relative mx-auto max-w-7xl">
        {/* Top navigation */}
        <div className="mb-8 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
          >
            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-lg shadow-[#146CFF]/20">
              <ShieldCheck className="h-6 w-6 text-[#20D9FF]" />

              <span className="absolute -right-1 -top-1 h-3 w-3 animate-pulse rounded-full bg-[#20D9FF]" />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#F8FAFC]">
                PlateGuard <span className="text-[#20D9FF]">AI</span>
              </h1>

              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#94A3B8]">
                Smart Mobility Intelligence
              </p>
            </div>
          </Link>

          <Link
            to="/"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-[#94A3B8] transition-all hover:border-[#20D9FF]/40 hover:bg-[#146CFF]/10 hover:text-[#20D9FF]"
          >
            Back to Home
          </Link>
        </div>

        <div className="grid overflow-hidden rounded-[2rem] border border-white/10 bg-[#0D1D36]/85 shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-5">
          {/* Left information panel */}
          <section className="relative overflow-hidden border-b border-white/10 p-7 sm:p-10 lg:col-span-2 lg:border-b-0 lg:border-r">
            <div className="absolute inset-0 bg-gradient-to-br from-[#146CFF]/20 via-transparent to-[#20D9FF]/10" />

            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#20D9FF]/20 bg-[#146CFF]/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#20D9FF]">
                <Sparkles className="h-4 w-4" />
                Request a Platform Demo
              </div>

              <h2 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight text-[#F8FAFC]">
                See how PlateGuard AI can{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  transform your mobility operations.
                </span>
              </h2>

              <p className="mt-6 text-base leading-relaxed text-[#94A3B8]">
                Tell us about your organization and our team will help you
                explore vehicle recognition, access control, smart parking,
                and real-time operational intelligence.
              </p>

              <div className="mt-10 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10">
                    <CalendarDays className="h-5 w-5 text-[#20D9FF]" />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#F8FAFC]">
                      Personalized demonstration
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-[#94A3B8]">
                      See the platform features that match your organization.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10">
                    <Clock3 className="h-5 w-5 text-[#20D9FF]" />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#F8FAFC]">
                      Quick and focused
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-[#94A3B8]">
                      A practical walkthrough designed around your use case.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#20D9FF]/20 bg-[#146CFF]/10">
                    <CheckCircle2 className="h-5 w-5 text-[#20D9FF]" />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#F8FAFC]">
                      No commitment required
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-[#94A3B8]">
                      Explore the platform and decide what works for you.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-10 rounded-2xl border border-white/10 bg-[#07152B]/60 p-5">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#20D9FF]" />

                  <div>
                    <p className="text-xs text-[#64748B]">
                      Prefer email?
                    </p>

                    <a
                      href="mailto:hello@plateguard.ai"
                      className="mt-1 text-sm font-semibold text-[#20D9FF] hover:text-[#60A5FA]"
                    >
                      hello@plateguard.ai
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Form panel */}
          <section className="p-7 sm:p-10 lg:col-span-3 lg:p-12">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-[#20D9FF]">
                Platform consultation
              </p>

              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                Tell us about your organization
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#94A3B8]">
                Complete the form below to request a personalized PlateGuard AI
                platform demonstration.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-9 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                  >
                    Full name
                  </label>

                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />

                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      className="h-13 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-3 pl-12 pr-4 text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="organization"
                    className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                  >
                    Organization
                  </label>

                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />

                    <input
                      id="organization"
                      name="organization"
                      type="text"
                      value={formData.organization}
                      onChange={handleChange}
                      placeholder="Organization name"
                      className="h-13 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-3 pl-12 pr-4 text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                  >
                    Work email
                  </label>

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />

                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@organization.com"
                      className="h-13 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-3 pl-12 pr-4 text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                  >
                    Phone number
                  </label>

                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#64748B]" />

                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 90000 00000"
                      className="h-13 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-3 pl-12 pr-4 text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="organizationType"
                  className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                >
                  Organization type
                </label>

                <select
                  id="organizationType"
                  name="organizationType"
                  value={formData.organizationType}
                  onChange={handleChange}
                  className="h-13 w-full rounded-xl border border-white/10 bg-[#07152B]/80 px-4 text-sm text-[#F8FAFC] outline-none transition-all focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                >
                  <option value="">Select your organization type</option>
                  <option value="college">College or Campus</option>
                  <option value="hospital">Hospital or Healthcare</option>
                  <option value="mall">Shopping Mall or Retail</option>
                  <option value="residential">
                    Residential Community
                  </option>
                  <option value="parking">Parking Operator</option>
                  <option value="commercial">
                    Commercial Organization
                  </option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                >
                  What would you like to explore?
                </label>

                <div className="relative">
                  <MessageSquare className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-[#64748B]" />

                  <textarea
                    id="message"
                    name="message"
                    rows="5"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell us about your vehicle access, ANPR, parking, or operational requirements..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-[#07152B]/80 py-3 pl-12 pr-4 text-sm leading-6 text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                  />
                </div>
              </div>

              {message && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm ${
                    messageType === 'success'
                      ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-400'
                      : 'border-red-400/20 bg-red-400/10 text-red-300'
                  }`}
                >
                  {message}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full justify-center shadow-xl shadow-[#146CFF]/25"
              >
                Request My Platform Demo
                <ArrowRight className="h-5 w-5 text-[#20D9FF]" />
              </Button>

              <p className="text-center text-xs leading-5 text-[#64748B]">
                By submitting this form, you agree to be contacted regarding
                your PlateGuard AI platform demo request.
              </p>
            </form>

            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-7 sm:grid-cols-2">
              <a
                href="mailto:hello@plateguard.ai"
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-all hover:border-[#20D9FF]/30 hover:bg-[#146CFF]/10"
              >
                <Mail className="h-5 w-5 text-[#20D9FF]" />

                <div>
                  <p className="text-xs text-[#64748B]">Email us</p>

                  <p className="mt-1 text-sm font-medium text-[#F8FAFC]">
                    hello@plateguard.ai
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <MapPin className="h-5 w-5 text-[#20D9FF]" />

                <div>
                  <p className="text-xs text-[#64748B]">Headquarters</p>

                  <p className="mt-1 text-sm font-medium text-[#F8FAFC]">
                    Hyderabad, India
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Contact;