import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ScanLine,
  Sparkles,
  UserCheck,
  Building2,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';

import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, demoLogin } = useAuth();
  const { success, error: toastError } = useToast();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });

  // Where to redirect after login (preserve intended destination if available)
  const fromPath = location.state?.from?.pathname || '/app/dashboard';

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setErrorMessage('');
  };

  const handleQuickDemo = async (roleKey) => {
    try {
      setIsSubmitting(true);
      const res = await demoLogin(roleKey);
      const roleName = res.user?.roleLabel || roleKey;
      success(`Signed in as ${roleName} (${res.organization?.name || 'Workspace'})`);
      navigate(fromPath, { replace: true });
    } catch (err) {
      toastError(err.message || 'Demo login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.email.trim() || !formData.password.trim()) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await login(formData.email, formData.password);
      success(`Welcome back, ${res.user?.name || 'Administrator'}!`);
      navigate(fromPath, { replace: true });
    } catch (err) {
      const msg = err.message || 'Invalid email or password. Please verify your credentials.';
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07152B] px-4 py-8 sm:px-6 lg:px-8">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-100px] top-[-100px] h-80 w-80 rounded-full bg-[#146CFF]/20 blur-[120px]" />
        <div className="absolute bottom-[-120px] right-[-100px] h-96 w-96 rounded-full bg-[#20D9FF]/15 blur-[140px]" />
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

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#0D1D36]/85 shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-2">
          {/* Left information panel */}
          <section className="relative hidden overflow-hidden border-r border-white/10 p-10 lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-gradient-to-br from-[#146CFF]/20 via-transparent to-[#20D9FF]/10" />

            <div className="relative">
              <Link
                to="/"
                className="inline-flex items-center gap-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
              >
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-lg shadow-[#146CFF]/20">
                  <ShieldCheck className="h-6 w-6 text-[#20D9FF]" />
                  <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#20D9FF] animate-pulse" />
                </div>

                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                    PlateGuard <span className="text-[#20D9FF]">AI</span>
                  </h1>
                  <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.25em] text-[#94A3B8]">
                    Smart Mobility Intelligence
                  </p>
                </div>
              </Link>

              <div className="mt-14">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#20D9FF]/20 bg-[#146CFF]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#20D9FF]">
                  <ScanLine className="h-4 w-4" />
                  Secure Enterprise Authentication
                </div>

                <h2 className="max-w-md text-3xl font-extrabold leading-tight tracking-tight text-[#F8FAFC]">
                  Intelligent mobility starts with{' '}
                  <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                    verified access.
                  </span>
                </h2>

                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#94A3B8]">
                  Access your PlateGuard AI workspace to monitor live ANPR feeds, manage whitelist/blacklist directories, configure 2D parking zones, and automate billing.
                </p>

                {/* 1-Click Fast Evaluation Roles */}
                <div className="mt-8 p-5 rounded-2xl bg-[#07152B]/90 border border-[#20D9FF]/30 shadow-xl text-left">
                  <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-[#20D9FF]">
                    <Sparkles className="w-4 h-4" />
                    Quick Evaluation — 1-Click Demo Login
                  </div>
                  <p className="text-xs text-[#94A3B8] mb-4">
                    Instantly evaluate any role with pre-loaded mock telemetry and gate controls:
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleQuickDemo('org_admin')}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] hover:bg-[#146CFF]/20 border border-white/10 hover:border-[#20D9FF]/40 text-left transition-all group"
                    >
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-4 h-4 text-[#20D9FF]" />
                        <div>
                          <div className="text-xs font-bold text-[#F8FAFC]">Organization Admin</div>
                          <div className="text-[10px] text-[#94A3B8]">ananya.s@nexustech.io • Nexus Tech City</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#20D9FF] group-hover:translate-x-1 transition-transform">
                        Launch →
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickDemo('security_staff')}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] hover:bg-[#146CFF]/20 border border-white/10 hover:border-[#20D9FF]/40 text-left transition-all group"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <div>
                          <div className="text-xs font-bold text-[#F8FAFC]">Security Staff & Gate Operator</div>
                          <div className="text-[10px] text-[#94A3B8]">gate.alpha@nexustech.io • Gate Scanner</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400 group-hover:translate-x-1 transition-transform">
                        Launch →
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickDemo('super_admin')}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] hover:bg-[#146CFF]/20 border border-white/10 hover:border-[#20D9FF]/40 text-left transition-all group"
                    >
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="w-4 h-4 text-purple-400" />
                        <div>
                          <div className="text-xs font-bold text-[#F8FAFC]">Super Administrator</div>
                          <div className="text-[10px] text-[#94A3B8]">admin@plateguard.ai • All Organizations</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-purple-400 group-hover:translate-x-1 transition-transform">
                        Launch →
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <p className="relative text-xs text-[#64748B] pt-4">
              Protected by PlateGuard Cryptographic Policy Engine • Development Auth Layer
            </p>
          </section>

          {/* Right Login form */}
          <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
            <div className="w-full max-w-md text-left">
              {/* Mobile logo */}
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
                  Enterprise Sign In
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                  Welcome back
                </h2>
                <p className="mt-2 text-xs sm:text-sm leading-6 text-[#94A3B8]">
                  Enter your organization credentials or click any demo role to sign in.
                </p>
              </div>

              {/* Error Message Box */}
              {errorMessage && (
                <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Mobile quick demo buttons */}
              <div className="mt-6 flex flex-wrap gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('org_admin')}
                  className="px-3 py-1.5 rounded-lg bg-[#146CFF]/20 border border-[#20D9FF]/40 text-xs font-semibold text-[#20D9FF]"
                >
                  ⚡ Org Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('security_staff')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-semibold text-emerald-400"
                >
                  ⚡ Security Guard
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('super_admin')}
                  className="px-3 py-1.5 rounded-lg bg-purple-500/20 border border-purple-500/40 text-xs font-semibold text-purple-400"
                >
                  ⚡ Super Admin
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                {/* Email */}
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]">
                    Email address <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. ananya.s@nexustech.io"
                      required
                      autoComplete="email"
                      className="h-11 w-full rounded-xl border border-white/10 bg-[#07152B]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F8FAFC] outline-none transition-all placeholder:text-[#64748B] focus:border-[#20D9FF]/60 focus:ring-2 focus:ring-[#20D9FF]/10"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-4">
                    <label htmlFor="password" className="text-xs font-semibold text-[#F8FAFC]">
                      Password <span className="text-rose-400">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => success('Hint: Demo password is "password123" for sample accounts.')}
                      className="text-[11px] font-semibold text-[#20D9FF] transition-colors hover:text-[#60A5FA]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      required
                      autoComplete="current-password"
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

                {/* Remember me */}
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#94A3B8]">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-white/20 bg-[#07152B] accent-[#20D9FF]"
                  />
                  Keep me signed in for 30 days
                </label>

                {/* Login button */}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full justify-center shadow-xl shadow-[#146CFF]/25 font-semibold text-sm mt-2"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Authenticating...
                    </span>
                  ) : (
                    <>
                      Sign In to Console
                      <ArrowRight className="h-4 w-4 text-[#20D9FF]" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-8 border-t border-white/10 pt-6 text-center">
                <p className="text-xs text-[#94A3B8]">
                  Need a new enterprise account?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-[#20D9FF] transition-colors hover:text-[#60A5FA]"
                  >
                    Register organization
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

export default Login;