import React, { useState, useEffect, useCallback } from 'react';
import { Building2, IndianRupee, Users, Bell, Save, Plus, Send } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  Input,
  Select,
  StatusBadge,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui';
import authService from '../../services/auth';
import parkingService from '../../services/parking';
import notificationsService from '../../services/notifications';
import { useToast } from '../../context/ToastContext';

export const Settings = () => {
  const { success, error: showError, info } = useToast();

  const [tab, setTab] = useState('org');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [orgForm, setOrgForm] = useState({
    name: '',
    category: '',
    contact_email: '',
    notification_email: '',
    webhook_url: '',
    timezone: 'Asia/Kolkata',
  });

  const [tariffForm, setTariffForm] = useState({
    vehicleType: 'CAR',
    base_hours: 2,
    base_fee: 40,
    hourly_rate: 20,
    grace_period_mins: 15,
  });
  const [tariffs, setTariffs] = useState([]);

  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'operator' });

  const [dispatchResults, setDispatchResults] = useState([]);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [org, tariffRows, userRows] = await Promise.all([
        authService.getCurrentOrganization(),
        parkingService.getTariffs(),
        authService.listUsers(),
      ]);
      if (org) {
        setOrgForm({
          name: org.name || '',
          category: org.category || '',
          contact_email: org.contact_email || '',
          notification_email: org.notification_email || '',
          webhook_url: org.webhook_url || '',
          timezone: org.timezone || 'Asia/Kolkata',
        });
      }
      setTariffs(Array.isArray(tariffRows) ? tariffRows : []);
      setUsers(Array.isArray(userRows) ? userRows : []);
    } catch (err) {
      showError(err.message || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateCurrentOrganization(orgForm);
      success('Organization profile & notification channels saved.');
      await loadSettings();
    } catch (err) {
      showError(err.message || 'Failed to save organization settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTariff = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await parkingService.upsertTariff(tariffForm.vehicleType, {
        base_hours: Number(tariffForm.base_hours),
        base_fee: Number(tariffForm.base_fee),
        hourly_rate: Number(tariffForm.hourly_rate),
        grace_period_mins: Number(tariffForm.grace_period_mins),
      });
      success(`Saved tariff for ${tariffForm.vehicleType}`);
      await loadSettings();
    } catch (err) {
      showError(err.message || 'Failed to save tariff.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.createUser(userForm);
      success(`Created user ${userForm.email}`);
      setUserForm({ name: '', email: '', password: '', role: 'operator' });
      await loadSettings();
    } catch (err) {
      showError(err.message || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = async () => {
    setSaving(true);
    try {
      const results = await notificationsService.dispatchTest({
        title: 'Channel Delivery Verification',
        message: 'Diagnostic dispatch from PlateGuard AI Settings.',
        type: 'SYSTEM_TEST',
        severity: 'LOW',
        channels: ['IN_APP', 'EMAIL', 'WEBHOOK'],
      });
      setDispatchResults(Array.isArray(results) ? results : []);
      info('Dispatch check complete. Inspect actual channel statuses below.');
    } catch (err) {
      showError(err.message || 'Notification dispatch failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Organization & System Settings"
          description="Persist organization configuration, notification endpoints, parking tariffs, and staff accounts in PostgreSQL."
        />

        <div className="flex items-center gap-2 border-b border-[#E2E6EC] pb-2 overflow-x-auto">
          {[
            { id: 'org', label: 'Organization & Channels', icon: Building2 },
            { id: 'tariffs', label: 'Parking Tariffs', icon: IndianRupee },
            { id: 'users', label: 'Staff & Operators', icon: Users },
            { id: 'notifications', label: 'Notification Verification', icon: Bell },
          ].map((item) => {
            const IconComp = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
              >
                <IconComp className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingState skeletonRows={3} message="Loading configuration..." />
        ) : (
          <>
            {tab === 'org' && (
              <Panel className="p-5 max-w-2xl">
                <form onSubmit={handleSaveOrg} className="flex flex-col gap-3.5">
                  <Input
                    label="Organization Name"
                    value={orgForm.name}
                    onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Category"
                      value={orgForm.category}
                      onChange={(e) => setOrgForm({ ...orgForm, category: e.target.value })}
                    />
                    <Input
                      label="Timezone"
                      value={orgForm.timezone}
                      onChange={(e) => setOrgForm({ ...orgForm, timezone: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Contact Email"
                      type="email"
                      value={orgForm.contact_email}
                      onChange={(e) => setOrgForm({ ...orgForm, contact_email: e.target.value })}
                    />
                    <Input
                      label="Alert Notification Email"
                      type="email"
                      value={orgForm.notification_email}
                      onChange={(e) => setOrgForm({ ...orgForm, notification_email: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Webhook URL (Optional, use log://dev for local logging)"
                    value={orgForm.webhook_url}
                    onChange={(e) => setOrgForm({ ...orgForm, webhook_url: e.target.value })}
                    placeholder="https://soc.example.com/webhook or log://dev"
                  />
                  <div className="flex justify-end pt-1">
                    <Button type="submit" variant="primary" size="md" disabled={saving}>
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Organization Settings'}
                    </Button>
                  </div>
                </form>
              </Panel>
            )}

            {tab === 'tariffs' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <Panel className="lg:col-span-5 p-4">
                  <form onSubmit={handleSaveTariff} className="flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-[#0F172A]">Upsert Vehicle Tariff</h2>
                    <Select
                      label="Vehicle Type"
                      value={tariffForm.vehicleType}
                      onChange={(e) => setTariffForm({ ...tariffForm, vehicleType: e.target.value })}
                      options={['CAR', 'SUV', 'EV', 'BIKE', 'VAN', 'TRUCK']}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Base Hours"
                        type="number"
                        min={1}
                        value={tariffForm.base_hours}
                        onChange={(e) => setTariffForm({ ...tariffForm, base_hours: e.target.value })}
                      />
                      <Input
                        label="Base Fee (₹)"
                        type="number"
                        min={0}
                        value={tariffForm.base_fee}
                        onChange={(e) => setTariffForm({ ...tariffForm, base_fee: e.target.value })}
                      />
                      <Input
                        label="Hourly Rate (₹)"
                        type="number"
                        min={0}
                        value={tariffForm.hourly_rate}
                        onChange={(e) => setTariffForm({ ...tariffForm, hourly_rate: e.target.value })}
                      />
                      <Input
                        label="Grace Period (mins)"
                        type="number"
                        min={0}
                        value={tariffForm.grace_period_mins}
                        onChange={(e) => setTariffForm({ ...tariffForm, grace_period_mins: e.target.value })}
                      />
                    </div>
                    <Button type="submit" variant="primary" size="md" disabled={saving}>
                      <Save className="w-3.5 h-3.5" />
                      Save Tariff
                    </Button>
                  </form>
                </Panel>

                <Panel className="lg:col-span-7 p-4">
                  <h2 className="text-sm font-semibold text-[#0F172A] mb-3">Active Tariffs</h2>
                  <Table>
                    <TableHeader>
                      <tr>
                        <TableHead>Vehicle Type</TableHead>
                        <TableHead>Base</TableHead>
                        <TableHead>Hourly</TableHead>
                        <TableHead>Grace</TableHead>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {tariffs.map((t) => (
                        <TableRow key={t.id}>
                          <TableCell className="font-semibold text-xs">{t.vehicle_type}</TableCell>
                          <TableCell className="text-xs font-mono-num">
                            ₹{t.base_fee} ({t.base_hours}h)
                          </TableCell>
                          <TableCell className="text-xs font-mono-num">₹{t.hourly_rate}/hr</TableCell>
                          <TableCell className="text-xs font-mono-num">{t.grace_period_mins}m</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Panel>
              </div>
            )}

            {tab === 'users' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <Panel className="lg:col-span-5 p-4">
                  <form onSubmit={handleCreateUser} className="flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-[#0F172A]">Add Staff Account</h2>
                    <Input
                      label="Full Name"
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      required
                    />
                    <Input
                      label="Email"
                      type="email"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      required
                    />
                    <Input
                      label="Initial Password"
                      type="password"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      required
                    />
                    <Select
                      label="Role"
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                      options={[
                        { value: 'operator', label: 'Security Operator' },
                        { value: 'admin', label: 'Organization Admin' },
                      ]}
                    />
                    <Button type="submit" variant="primary" size="md" disabled={saving}>
                      <Plus className="w-3.5 h-3.5" />
                      Create User
                    </Button>
                  </form>
                </Panel>

                <Panel className="lg:col-span-7 p-4">
                  <h2 className="text-sm font-semibold text-[#0F172A] mb-3">Organization Staff ({users.length})</h2>
                  <Table>
                    <TableHeader>
                      <tr>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {users.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="text-xs font-semibold">{u.name}</TableCell>
                          <TableCell className="text-xs text-[#475569]">{u.email}</TableCell>
                          <TableCell className="text-xs font-mono-num">{u.role}</TableCell>
                          <TableCell>
                            <StatusBadge status={u.is_active ? 'ACTIVE' : 'INACTIVE'} size="sm" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Panel>
              </div>
            )}

            {tab === 'notifications' && (
              <Panel className="p-5 max-w-2xl flex flex-col gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">Multi-Channel Notification Verification</h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    Tests IN_APP, EMAIL, and WEBHOOK channels. Unconfigured or development-logged channels report LOGGED or NOT_CONFIGURED rather than DELIVERED.
                  </p>
                </div>
                <div>
                  <Button variant="primary" size="md" onClick={handleTestNotification} disabled={saving}>
                    <Send className="w-3.5 h-3.5" />
                    Dispatch Diagnostic Test
                  </Button>
                </div>
                {dispatchResults.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {dispatchResults.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-md bg-[#F8FAFC] border border-[#E2E6EC] flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#0F172A]">{r.channel}</span>
                          <span className="block text-[#64748B]">
                            {r.metadata_json?.reason || r.metadata_json?.error || r.message}
                          </span>
                        </div>
                        <StatusBadge status={r.status} size="sm" />
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default Settings;
