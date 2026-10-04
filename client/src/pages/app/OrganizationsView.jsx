import React, { useState } from 'react';
import {
  Building2,
  Plus,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Key,
  Globe,
  Mail,
  Sparkles,
  Sliders,
  X,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const OrganizationsView = () => {
  const { organizations, switchOrganization, currentOrg } = useAuth();
  const { success, warning, info } = useToast();

  const [orgList, setOrgList] = useState(organizations);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newOrgData, setNewOrgData] = useState({
    name: '',
    category: 'Commercial Tech Park',
    slotsTotal: 500,
    contactEmail: '',
    plan: 'Enterprise Platinum',
  });

  const handleToggleStatus = (orgId) => {
    setOrgList((prev) =>
      prev.map((org) => {
        if (org.id === orgId) {
          const nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
          if (nextStatus === 'SUSPENDED') {
            warning(`Organization ${org.name} has been SUSPENDED.`);
          } else {
            success(`Organization ${org.name} is now ACTIVE.`);
          }
          return { ...org, status: nextStatus };
        }
        return org;
      })
    );
  };

  const handleAddOrg = (e) => {
    e.preventDefault();
    if (!newOrgData.name.trim()) return;

    const created = {
      id: 'org_' + Date.now().toString(36),
      name: newOrgData.name,
      category: newOrgData.category,
      status: 'ACTIVE',
      slotsTotal: Number(newOrgData.slotsTotal),
      slotsOccupied: 0,
      vehiclesRegistered: 0,
      dailyScans: 0,
      contactEmail: newOrgData.contactEmail,
      plan: newOrgData.plan,
    };

    setOrgList((prev) => [created, ...prev]);
    success(`Organization ${created.name} registered with ${created.plan} plan!`);
    setIsAddModalOpen(false);
    setNewOrgData({
      name: '',
      category: 'Commercial Tech Park',
      slotsTotal: 500,
      contactEmail: '',
      plan: 'Enterprise Platinum',
    });
  };

  const filteredOrgs = orgList.filter((org) =>
    org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    org.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-10">
        {/* =========================================================
            HEADER & ACTIONS
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="cyan" className="text-[10px] uppercase font-bold">
                Platform Super Admin Control
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
              Multi-Tenant Organization Management
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Onboard, configure, and isolate enterprise tenant organizations across global instances.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            className="shadow-xl shadow-[#146CFF]/30 font-semibold"
          >
            <Plus className="w-4 h-4 text-[#20D9FF]" />
            Onboard New Organization
          </Button>
        </div>

        {/* =========================================================
            ORGANIZATIONS LIST
        ========================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredOrgs.map((org) => {
            const isCurrent = currentOrg.id === org.id;
            return (
              <GlassCard
                key={org.id}
                className={`p-6 border transition-all flex flex-col justify-between ${
                  isCurrent
                    ? 'border-[#20D9FF] bg-[#146CFF]/10 shadow-xl shadow-[#146CFF]/15'
                    : 'border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#146CFF]/20 border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF]">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#F8FAFC]">{org.name}</h3>
                        <p className="text-xs text-[#94A3B8]">{org.category}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                        org.status === 'ACTIVE'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {org.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#07152B] border border-white/5 my-4 text-xs">
                    <div>
                      <span className="text-[10px] text-[#94A3B8] block">Allocated Slots</span>
                      <span className="text-sm font-bold text-white font-mono">{org.slotsTotal}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#94A3B8] block">Registered Cars</span>
                      <span className="text-sm font-bold text-[#20D9FF] font-mono">{org.vehiclesRegistered}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#94A3B8] block">Daily Scans</span>
                      <span className="text-sm font-bold text-emerald-400 font-mono">{org.dailyScans}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#94A3B8]">
                    <div className="flex justify-between">
                      <span>Subscription Tier:</span>
                      <span className="text-[#F8FAFC] font-semibold">{org.plan}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Contact Email:</span>
                      <span className="text-[#F8FAFC]">{org.contactEmail}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(org.id)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                      org.status === 'ACTIVE'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                    }`}
                  >
                    {org.status === 'ACTIVE' ? 'Suspend Tenant' : 'Activate Tenant'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      switchOrganization(org.id);
                      success(`Switched active context to ${org.name}`);
                    }}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                      isCurrent
                        ? 'bg-[#20D9FF] text-[#07152B] font-bold'
                        : 'bg-white/5 text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {isCurrent ? 'Active Context' : 'Switch Context'}
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {/* =========================================================
            ADD ORGANIZATION MODAL
        ========================================================== */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#0D1D36] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#146CFF]/20 border border-[#20D9FF]/40 flex items-center justify-center text-[#20D9FF]">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">Onboard New Organization</h3>
                  <p className="text-xs text-[#94A3B8]">
                    Provision tenant database partition and capacity quotas
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddOrg} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-[#F8FAFC] mb-1">
                    Organization Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Metro Tech Boulevard"
                    value={newOrgData.name}
                    onChange={(e) => setNewOrgData({ ...newOrgData, name: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#07152B] border border-white/10 text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#F8FAFC] mb-1">
                      Facility Category
                    </label>
                    <select
                      value={newOrgData.category}
                      onChange={(e) => setNewOrgData({ ...newOrgData, category: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl bg-[#07152B] border border-white/10 text-white outline-none focus:border-[#20D9FF] cursor-pointer"
                    >
                      <option value="Commercial Tech Park">Commercial Tech Park</option>
                      <option value="Multi-Specialty Hospital">Hospital / Healthcare</option>
                      <option value="Shopping Mall">Shopping Mall</option>
                      <option value="University Campus">University / College</option>
                      <option value="Residential Gated Community">Residential Society</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F8FAFC] mb-1">
                      Parking Capacity Quota
                    </label>
                    <input
                      type="number"
                      value={newOrgData.slotsTotal}
                      onChange={(e) => setNewOrgData({ ...newOrgData, slotsTotal: e.target.value })}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#07152B] border border-white/10 text-white outline-none focus:border-[#20D9FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#F8FAFC] mb-1">
                    Primary Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="admin@organization.com"
                    value={newOrgData.contactEmail}
                    onChange={(e) => setNewOrgData({ ...newOrgData, contactEmail: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#07152B] border border-white/10 text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#F8FAFC] mb-1">
                    Subscription Tier
                  </label>
                  <select
                    value={newOrgData.plan}
                    onChange={(e) => setNewOrgData({ ...newOrgData, plan: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#07152B] border border-white/10 text-[#20D9FF] font-semibold outline-none focus:border-[#20D9FF] cursor-pointer"
                  >
                    <option value="Community Starter">Community Starter</option>
                    <option value="Commercial Pro">Commercial Pro</option>
                    <option value="Campus Enterprise">Campus Enterprise</option>
                    <option value="Enterprise Platinum">Enterprise Platinum (Unlimited)</option>
                  </select>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="shadow-lg shadow-[#146CFF]/30 font-semibold"
                  >
                    Provision Tenant
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default OrganizationsView;
