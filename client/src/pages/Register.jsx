import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  User,
  Building2,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ScanLine,
  Sparkles,
  Layers,
} from 'lucide-react';

import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ORGANIZATION_TYPES = [
  'Corporate Campus',
  'College / University',
  'Hospital',
  'Shopping Mall',
  'Residential Community',
  'Theatre',
  'Parking Operator',
  'Other',
];

export const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { success, error: toastError } = useToast();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    organizationName: '',
    organizationType: 'Corporate Campus',
    adminName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrorMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const {
      organizationName,
      organizationType,
      adminName,
      email,
      password,
      confirmPassword,
    } = formData;

    if (
      !organizationName.trim() ||
      !adminName.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter your password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      await register({
        organizationName,
        organizationType,
        adminName,
        email,
        password,
      });

      success(`Organization "${organizationName}" registered successfully! Welcome to PlateGuard AI.`);
      navigate('/app/dashboard');
    } catch (err) {
      const msg = err.message || 'Failed to register organization. Please try again.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07152B] px-4 py-8 sm:px-6 lg:px-8">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-120px] top-[-100px] h-96 w-96 rounded-full bg-[#146CFF]/20 blur-[140px]" />
        <div className="absolute bottom-[-150px] right-[-100px] h-[30rem] w-[30rem] rounded-full bg-[#20D9FF]/15 blur-[160px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: `
              linear-gradient(to right, #20D9FF 1px, transparent 1px),
              linear-gradient(to bottom, #20D9FF 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#0D1D36]/85 shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-5">
          {/* Left information section */}
          <section className="relative hidden overflow-hidden border-r border-white/10 p-10 lg:col-span-2 lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-gradient-to-br from-[#146CFF]/20 via-transparent to-[#20D9FF]/10" />

            <div className="relative">
              {/* Brand Logo */}
              <Link
                to="/"
                className="inline-flex items-center gap-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
              >
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-lg shadow-[#146CFF]/20">
                  <ShieldCheck className="h-7 w-7 text-[#20D9FF]" />
                  <span className="absolute -right-1 -top-1 h-3 w-3 animate-pulse rounded-full bg-[#20D9FF]" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                    PlateGuard <span className="text-[#20D9FF]">AI</span>
                  </h1>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#94A3B8]">
                    Smart Mobility Intelligence
                  </p>
                </div>
              </Link>

              {/* Main Content Info */}
              <div className="mt-14">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#20D9FF]/20 bg-[#146CFF]/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#20D9FF]">
                  <Sparkles className="h-4 w-4" />
                  Organization Onboarding
                </div>

                <h2 className="mt-6 max-w-md text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-[#F8FAFC]">
                  Register your{' '}
                  <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                    facility workspace.
                  </span>
                </h2>

                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#94A3B8]">
                  Set up your organization in seconds to enable automated license plate recognition, zero-trust barrier access, and smart parking operations.
                </p>

                {/* Core Benefits */}
                <div className="mt-8 space-y-3.5">
                  {[
                    'Instant Multi-Tenant Organization Isolation',
                    'Dedicated First Administrator Account Provisioning',
                    'Dynamic Parking Tariffs & Zone Quotas',
                    'Real-Time Security Blacklist Enforcement',
                  ].map((benefit) => (
                    <div
                      key={benefit}
                      className="flex items-center gap-3 text-xs sm:text-sm text-[#F8FAFC]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#20D9FF]" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Card */}
            <div className="relative mt-10 rounded-2xl border border-[#20D9FF]/15 bg-[#07152B]/60 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#20D9FF]/25 bg-[#146CFF]/10">
                  <ScanLine className="h-5 w-5 text-[#20D9FF]" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#F8FAFC]">
                    Enterprise-Grade Security Architecture
                  </p>
                  <p className="text-[11px] text-[#94A3B8]">
                    Ready for live RTSP camera feeds and barrier gate relays.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right Registration Form */}
          <section className="flex items-center justify-center p-6 sm:p-10 lg:col-span-3 lg:p-12">
            <div className="w-full max-w-2xl text-left">
              {/* Mobile Header */}
              <Link to="/" className="mb-8 flex items-center gap-3 lg:hidden">
                <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36]">
                  <ShieldCheck className="h-5 w-5 text-[#20D9FF]" />
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#20D9FF]" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-[#F8FAFC]">
                    PlateGuard <span className="text-[#20D9FF]">AI</span>
                  </h1>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                    Smart Mobility
                  </p>
                </div>
              </Link>

              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#20D9FF]">
                  New Facility Setup
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                  Create your organization workspace
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#94A3B8]">
                  Fill in your organization and administrator details below to begin.
                </p>
              </div>

              {/* Error Message Alert */}
              {errorMessage && (
                <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300 font-medium">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Organization Name */}
                  <div>
                    <label htmlFor="organizationName" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Organization Name <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="organizationName"
                        name="organizationName"
                        type="text"
                        value={formData.organizationName}
                        onChange={handleChange}
                        placeholder="e.g. Apex Tech Campus"
                        required
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                      />
                    </div>
                  </div>

                  {/* Organization Type */}
                  <div>
                    <label htmlFor="organizationType" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Organization Type <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Layers className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <select
                        id="organizationType"
                        name="organizationType"
                        value={formData.organizationType}
                        onChange={handleChange}
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-8 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10 cursor-pointer"
                      >
                        {ORGANIZATION_TYPES.map((type) => (
                          <option key={type} value={type} className="bg-[#0D1D36] text-[#F8FAFC]">
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Administrator Name */}
                  <div>
                    <label htmlFor="adminName" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Administrator Name <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="adminName"
                        name="adminName"
                        type="text"
                        value={formData.adminName}
                        onChange={handleChange}
                        placeholder="e.g. John Doe"
                        required
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                      />
                    </div>
                  </div>

                  {/* Work Email */}
                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Work Email Address <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="admin@organization.com"
                        required
                        autoComplete="email"
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Password */}
                  <div>
                    <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Minimum 8 characters"
                        required
                        autoComplete="new-password"
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-10 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#20D9FF]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                      Confirm Password <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Re-enter password"
                        required
                        autoComplete="new-password"
                        className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                      />
                    </div>
                  </div>
                </div>

                {/* Terms agreement */}
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#94A3B8] pt-1">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#07152B] accent-[#20D9FF]"
                  />
                  <span>
                    I agree to the PlateGuard AI <Link to="/terms" className="text-[#20D9FF] hover:underline">Terms of Service</Link> and <Link to="/privacy" className="text-[#20D9FF] hover:underline">Privacy Policy</Link>.
                  </span>
                </label>

                {/* Submit button */}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full justify-center shadow-xl shadow-[#146CFF]/25 font-semibold text-sm mt-3"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Provisioning Workspace...
                    </span>
                  ) : (
                    <>
                      Register Organization & Enter Console
                      <ArrowRight className="h-4 w-4 text-[#20D9FF]" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-8 border-t border-white/10 pt-6 text-center">
                <p className="text-xs text-[#94A3B8]">
                  Already registered an organization?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#20D9FF] transition-colors hover:text-[#60A5FA]"
                  >
                    Sign in to Console
                  </Link>
                </p>
                <Link
                  to="/"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] transition-colors hover:text-[#20D9FF]"
                >
                  ← Return to public website
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Register;