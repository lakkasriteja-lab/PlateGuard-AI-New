import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Panel from '../components/ui/GlassCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const Login = () => {
  const { login, isAuthenticated } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const fromPath = location.state?.from?.pathname || '/app/dashboard';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, navigate, fromPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await login(email, password);
      success(`Signed in as ${response.user?.name || email}`);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Invalid credentials or backend unavailable.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-8 h-8 rounded-md bg-[#0F766E] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-[#0F172A] tracking-tight">PlateGuard AI</span>
        </Link>

        <Panel className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-[#0F172A]">Sign in to Operations Console</h1>
            <p className="text-xs text-[#64748B] mt-1">
              Enter your organization credentials to access ANPR, access policies, and telemetry.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Work Email"
              name="email"
              type="email"
              placeholder="admin@organization.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={Mail}
              required
              autoComplete="email"
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={Lock}
              trailingIcon={showPassword ? EyeOff : Eye}
              onTrailingIconClick={() => setShowPassword((s) => !s)}
              required
              autoComplete="current-password"
            />

            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="w-full mt-1">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E2E6EC] flex items-center justify-between text-xs text-[#64748B]">
            <span>New facility?</span>
            <Link to="/register" className="font-medium text-[#0F766E] hover:underline">
              Register Organization
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default Login;
