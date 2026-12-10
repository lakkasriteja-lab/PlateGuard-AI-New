import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Building2, User, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Panel from '../components/ui/GlassCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ORG_CATEGORIES = [
  'College / University',
  'IT Park / Commercial',
  'Hospital / Healthcare',
  'Industrial Facility',
  'Residential Community',
  'Parking Operator',
];

export const Register = () => {
  const { register, isAuthenticated } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organizationName: '',
    organizationType: 'College / University',
    adminName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate('/app/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (form.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(form);
      success(`Organization "${form.organizationName}" created.`);
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-8 h-8 rounded-md bg-[#0F766E] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-[#0F172A] tracking-tight">PlateGuard AI</span>
        </Link>

        <Panel className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-[#0F172A]">Onboard Organization</h1>
            <p className="text-xs text-[#64748B] mt-1">
              Create an isolated multi-tenant workspace backed by PostgreSQL.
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
              label="Organization Name"
              name="organizationName"
              placeholder="e.g. Vardhaman College of Engineering"
              value={form.organizationName}
              onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
              icon={Building2}
              required
            />

            <Select
              label="Facility Category"
              name="organizationType"
              value={form.organizationType}
              onChange={(e) => setForm({ ...form, organizationType: e.target.value })}
              options={ORG_CATEGORIES}
            />

            <Input
              label="Administrator Full Name"
              name="adminName"
              placeholder="Full name"
              value={form.adminName}
              onChange={(e) => setForm({ ...form, adminName: e.target.value })}
              icon={User}
              required
            />

            <Input
              label="Administrator Email"
              name="email"
              type="email"
              placeholder="admin@organization.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              icon={Mail}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="Min 6 chars"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                icon={Lock}
                required
              />
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                icon={Lock}
                required
              />
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="w-full mt-1">
              {isSubmitting ? 'Creating workspace...' : 'Create Organization'}
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E2E6EC] flex items-center justify-between text-xs text-[#64748B]">
            <span>Already registered?</span>
            <Link to="/login" className="font-medium text-[#0F766E] hover:underline">
              Sign in
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default Register;
