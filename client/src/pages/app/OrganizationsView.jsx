import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Plus, RefreshCw } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  Input,
  Select,
  StatusBadge,
  Modal,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui';
import authService from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const OrganizationsView = () => {
  const { isSuperAdmin, switchOrganization, refreshOrganizations } = useAuth();
  const { success, error: showError } = useToast();

  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'College / University',
    subscription_plan: 'Pro',
    contact_email: '',
  });

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await authService.fetchOrganizations();
      setOrgs(Array.isArray(rows) ? rows : []);
    } catch (err) {
      showError(err.message || 'Failed to load organizations.');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadOrgs();
  }, [loadOrgs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await authService.createOrganization(form);
      success(`Created organization "${form.name}"`);
      setModalOpen(false);
      setForm({ name: '', category: 'College / University', subscription_plan: 'Pro', contact_email: '' });
      await loadOrgs();
      await refreshOrganizations();
    } catch (err) {
      showError(err.message || 'Failed to create organization.');
    }
  };

  const handleToggle = async (org) => {
    const nextStatus = org.status === 'active' ? 'suspended' : 'active';
    try {
      await authService.toggleOrganizationStatus(org.id, nextStatus);
      success(`Organization ${org.name} set to ${nextStatus}`);
      await loadOrgs();
      await refreshOrganizations();
    } catch (err) {
      showError(err.message || 'Failed to update organization status.');
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Multi-Tenant Organizations"
          description="Manage PostgreSQL-isolated tenant organizations."
          actions={
            <>
              <Button variant="secondary" size="md" onClick={loadOrgs}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
              {isSuperAdmin && (
                <Button variant="primary" size="md" onClick={() => setModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Onboard Organization
                </Button>
              )}
            </>
          }
        />

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading organizations..." />
        ) : (
          <Panel className="overflow-hidden">
            <Table containerClassName="border-0 rounded-none">
              <TableHeader>
                <tr>
                  <TableHead>Organization</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Contact Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {orgs.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="font-semibold text-xs text-[#0F172A] flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#0F766E]" />
                        {org.name}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#64748B]">{org.id}</div>
                    </TableCell>
                    <TableCell className="text-xs text-[#475569]">{org.category}</TableCell>
                    <TableCell className="text-xs font-medium">{org.subscription_plan}</TableCell>
                    <TableCell className="text-xs text-[#475569]">{org.contact_email || '—'}</TableCell>
                    <TableCell>
                      <StatusBadge status={org.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      {isSuperAdmin && (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              switchOrganization(org.id);
                              success(`Switched active context to ${org.name}`);
                            }}
                          >
                            Switch Scope
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleToggle(org)}>
                            {org.status === 'active' ? 'Suspend' : 'Activate'}
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Onboard Tenant Organization"
          size="sm"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleCreate}>Create Organization</Button>
            </>
          }
        >
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Input
              label="Organization Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={['College / University', 'IT Park / Commercial', 'Hospital / Healthcare', 'Residential']}
            />
            <Select
              label="Subscription Plan"
              value={form.subscription_plan}
              onChange={(e) => setForm({ ...form, subscription_plan: e.target.value })}
              options={['Starter', 'Pro', 'Campus', 'Enterprise']}
            />
            <Input
              label="Contact Email"
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            />
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};

export default OrganizationsView;
