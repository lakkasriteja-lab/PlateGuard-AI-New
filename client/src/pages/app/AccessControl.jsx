import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  Lock,
  Unlock,
  Plus,
  Edit2,
  Search,
  Filter,
  RotateCcw,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Building2,
  Radio,
  Clock,
  Car,
  User,
  Sliders,
  Play,
  Layers,
  Info,
  Tag,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import MetricCard from '../../components/ui/MetricCard';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui/Table';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import accessService, { ACCESS_LOCATIONS } from '../../services/access';
import vehiclesService from '../../services/vehicles';

export const AccessControl = () => {
  const { user, organization, isAdmin, isOperator } = useAuth();
  const { success, warning, error: toastError, info } = useToast();

  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';
  const activeOrgName = organization?.name || user?.organization || 'Current Organization';

  // State Management
  const [policies, setPolicies] = useState([]);
  const [accessEvents, setAccessEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [latestDecision, setLatestDecision] = useState(null);

  // Simulator State
  const [simulatorPlate, setSimulatorPlate] = useState('TS 09 AB 4821');
  const [simulatorLocation, setSimulatorLocation] = useState('MAIN_GATE');
  const [simulatorDirection, setSimulatorDirection] = useState('INBOUND');
  const [isEvaluating, setIsEvaluating] = useState(false);

  // Filter & Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDecision, setFilterDecision] = useState('ALL');
  const [filterLocation, setFilterLocation] = useState('ALL');

  // Policy Modal State (Admin)
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [editingPolicyId, setEditingPolicyId] = useState(null);
  const initialPolicyForm = {
    policyName: '',
    description: '',
    enabled: true,
    allowedCategories: ['EMPLOYEE'],
    allowedVehicleTypes: ['ALL'],
    allowedLocations: ['ALL'],
    priority: 10,
  };
  const [policyForm, setPolicyForm] = useState(initialPolicyForm);
  const [policyErrors, setPolicyErrors] = useState({});

  // Decision Detail Modal
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Evaluation Presets for Quick Testing
  const EVALUATION_PRESETS = [
    {
      id: 'pre_staff',
      label: 'Staff Member (Active)',
      plate: 'TS 09 AB 4821',
      desc: 'Vikram Malhotra • Toyota Innova • EMPLOYEE',
      type: 'CAR',
      badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    },
    {
      id: 'pre_vip',
      label: 'Executive VIP (Priority)',
      plate: 'KA 05 EV 2024',
      desc: 'Pooja Hegde • Tata Nexon EV • VIP',
      type: 'EV',
      badge: 'bg-[#20D9FF]/15 text-[#20D9FF] border-[#20D9FF]/40',
    },
    {
      id: 'pre_emerg',
      label: 'Emergency Unit (Rapid)',
      plate: 'TS 08 EM 9111',
      desc: 'Emergency Response • Force Traveller • EMERGENCY',
      type: 'TRUCK',
      badge: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
    },
    {
      id: 'pre_restrict',
      label: 'Watchlist SUV (Restricted)',
      plate: 'DL 01 CZ 9999',
      desc: 'Flagged Suspect • Scorpio-N • RESTRICTED',
      type: 'SUV',
      badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    },
    {
      id: 'pre_suspend',
      label: 'Inactive Staff (Suspended)',
      plate: 'MH 04 ER 8820',
      desc: 'Rohan Deshmukh • Swift • INACTIVE / SUSPENDED',
      type: 'CAR',
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    },
    {
      id: 'pre_unknown',
      label: 'Unregistered Plate (Unknown)',
      plate: 'TS 09 XY 9999',
      desc: 'Unregistered Guest Vehicle • Not in Directory',
      type: 'CAR',
      badge: 'bg-slate-700 text-slate-300 border-slate-600',
    },
  ];

  // Load Policies and Events
  const loadData = async () => {
    try {
      setIsLoading(true);
      const [policiesData, eventsData] = await Promise.all([
        accessService.getPolicies(activeOrgId),
        accessService.getAccessEvents({ orgId: activeOrgId }),
      ]);
      setPolicies(policiesData);
      setAccessEvents(eventsData);
      if (eventsData.length > 0 && !latestDecision) {
        setLatestDecision(eventsData[0]);
      }
    } catch (err) {
      toastError('Failed to load access control data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOrgId]);

  // Execute Access Evaluation (Real Engine)
  const handleEvaluateAccess = async (customPlate, customLocation) => {
    const targetPlate = customPlate || simulatorPlate;
    const targetLocation = customLocation || simulatorLocation;

    if (!targetPlate || !targetPlate.trim()) {
      warning('Please enter a license plate number to evaluate.');
      return;
    }

    setIsEvaluating(true);
    try {
      // 1. Vehicle Lookup from Phase 4 Vehicle Intelligence Database
      const vehicle = await vehiclesService.lookupByPlate(targetPlate, activeOrgId);

      // 2. Real Access Policy Evaluation
      const decisionResult = await accessService.evaluateAccess({
        plate: targetPlate.trim().toUpperCase(),
        vehicle,
        organizationId: activeOrgId,
        locationId: targetLocation,
        direction: simulatorDirection,
        source: 'ACCESS_SIMULATOR',
        operatorId: user?.name || user?.email || 'STAFF_OPERATOR',
      });

      setLatestDecision(decisionResult);
      // Reload events to show latest in table
      const refreshedEvents = await accessService.getAccessEvents({ orgId: activeOrgId });
      setAccessEvents(refreshedEvents);

      if (decisionResult.decision === 'ALLOW') {
        success(`ACCESS ALLOWED: ${decisionResult.plateNumber} cleared for entry.`);
      } else if (decisionResult.decision === 'DENY') {
        toastError(`ACCESS DENIED: ${decisionResult.plateNumber} entry prohibited.`);
      } else {
        warning(`REVIEW REQUIRED: ${decisionResult.plateNumber} requires operator verification.`);
      }
    } catch (err) {
      toastError(err.message || 'Access evaluation failed.');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Policy Modal Handlers
  const handleOpenAddPolicy = () => {
    if (!isAdmin) {
      info('Access restricted: Only Administrators can create access policies.');
      return;
    }
    setEditingPolicyId(null);
    setPolicyForm(initialPolicyForm);
    setPolicyErrors({});
    setIsPolicyModalOpen(true);
  };

  const handleOpenEditPolicy = (policy) => {
    if (!isAdmin) {
      info('Access restricted: Only Administrators can modify policy configurations.');
      return;
    }
    setEditingPolicyId(policy.policyId);
    setPolicyForm({
      policyName: policy.policyName,
      description: policy.description,
      enabled: policy.enabled,
      allowedCategories: policy.allowedCategories || ['EMPLOYEE'],
      allowedVehicleTypes: policy.allowedVehicleTypes || ['ALL'],
      allowedLocations: policy.allowedLocations || ['ALL'],
      priority: policy.priority || 10,
    });
    setPolicyErrors({});
    setIsPolicyModalOpen(true);
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    if (!policyForm.policyName || !policyForm.policyName.trim()) {
      setPolicyErrors({ policyName: 'Policy name is required.' });
      return;
    }

    try {
      if (editingPolicyId) {
        await accessService.updatePolicy(editingPolicyId, policyForm, activeOrgId);
        success(`Policy "${policyForm.policyName}" updated successfully.`);
      } else {
        await accessService.createPolicy({ ...policyForm, organizationId: activeOrgId }, activeOrgId);
        success(`Policy "${policyForm.policyName}" created successfully.`);
      }
      setIsPolicyModalOpen(false);
      loadData();
    } catch (err) {
      toastError(err.message || 'Failed to save policy rule.');
    }
  };

  const handleTogglePolicy = async (policyId) => {
    if (!isAdmin) {
      info('Access restricted: Only Administrators can toggle access policies.');
      return;
    }
    try {
      const updated = await accessService.togglePolicy(policyId);
      success(`Policy status changed: ${updated.enabled ? 'Enabled' : 'Disabled'}.`);
      loadData();
    } catch (err) {
      toastError('Failed to toggle policy state.');
    }
  };

  // Open Decision Detail
  const handleOpenEventDetail = (event) => {
    setSelectedEvent(event);
    setIsDetailModalOpen(true);
  };

  // Reset History Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterDecision('ALL');
    setFilterLocation('ALL');
  };

  // Filtered Decision Events
  const filteredEvents = useMemo(() => {
    return accessEvents.filter((ev) => {
      // 1. Search Query
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const normQ = q.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        const matchPlate = (ev.plateNumber || '').toLowerCase().includes(q) || (ev.normalizedPlate || '').includes(normQ);
        const matchId = (ev.decisionId || '').toLowerCase().includes(q);
        const matchName = (ev.vehicleName || '').toLowerCase().includes(q);
        const matchPolicy = (ev.policyName || '').toLowerCase().includes(q);
        const matchReason = (ev.reason || '').toLowerCase().includes(q);

        if (!matchPlate && !matchId && !matchName && !matchPolicy && !matchReason) {
          return false;
        }
      }

      // 2. Decision Filter
      if (filterDecision !== 'ALL' && ev.decision !== filterDecision) {
        return false;
      }

      // 3. Location Filter
      if (filterLocation !== 'ALL' && ev.locationId !== filterLocation) {
        return false;
      }

      return true;
    });
  }, [accessEvents, searchTerm, filterDecision, filterLocation]);

  // Statistics Calculations
  const stats = useMemo(() => {
    const total = accessEvents.length;
    const allowed = accessEvents.filter((e) => e.decision === 'ALLOW').length;
    const denied = accessEvents.filter((e) => e.decision === 'DENY').length;
    const review = accessEvents.filter((e) => e.decision === 'REVIEW').length;
    return { total, allowed, denied, review };
  }, [accessEvents]);

  const isFiltered = searchTerm || filterDecision !== 'ALL' || filterLocation !== 'ALL';

  return (
    <AppLayout>
      <div className="flex flex-col gap-6 pb-12 text-left">
        {/* =========================================================
            1. PAGE HEADER
        ========================================================== */}
        <PageHeader
          title="Intelligent Access Control"
          description="Policy-driven vehicle access decisions, zero-trust verification rules, and real-time gate evaluation."
          badge={<Badge variant="cyan">Access Decision Engine</Badge>}
          actions={
            <div className="flex items-center gap-2.5">
              {isAdmin ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenAddPolicy}
                  className="shadow-xl shadow-[#146CFF]/20 font-semibold"
                >
                  <Plus className="w-4 h-4 text-[#20D9FF]" />
                  New Access Rule
                </Button>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D1D36] border border-white/10 text-xs text-[#94A3B8]">
                  <Info className="w-3.5 h-3.5 text-[#20D9FF]" />
                  <span>Operator Inspection Mode</span>
                </div>
              )}
            </div>
          }
        />

        {/* Multi-Tenant Scope Banner */}
        <div className="flex items-center justify-between p-3 px-4 rounded-xl bg-[#0D1D36]/70 border border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#20D9FF]" />
            <span className="text-[#94A3B8]">Facility Access Domain:</span>
            <span className="font-bold text-[#F8FAFC]">{activeOrgName}</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#20D9FF] border border-white/10">
              {activeOrgId}
            </span>
          </div>
          <span className="text-[11px] text-[#94A3B8]">
            Software Decision Engine Active (No Physical Actuation)
          </span>
        </div>

        {/* =========================================================
            2. KPI METRICS CARDS STRIP
        ========================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Access Decisions Today"
            value={stats.total}
            subtext="Evaluated by security engine"
            icon={Zap}
            color="text-[#20D9FF]"
          />
          <MetricCard
            title="Access Allowed"
            value={stats.allowed}
            subtext="Cleared under active policies"
            icon={ShieldCheck}
            color="text-emerald-400"
          />
          <MetricCard
            title="Access Denied"
            value={stats.denied}
            subtext="Suspended or inactive entries blocked"
            icon={ShieldAlert}
            color="text-rose-400"
          />
          <MetricCard
            title="Review Required"
            value={stats.review}
            subtext="Unregistered or restricted records"
            icon={ShieldQuestion}
            color="text-amber-400"
          />
        </div>

        {/* =========================================================
            3. LIVE DECISION PANEL & ACCESS SIMULATOR (2-COL GRID)
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Prominent Live Decision Display (6 Cols) */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <GlassCard className="p-6 flex flex-col gap-5 border-[#20D9FF]/30 h-full">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-[#20D9FF] animate-pulse" />
                  <h3 className="text-base font-bold text-[#F8FAFC]">
                    Latest Access Decision
                  </h3>
                </div>
                {latestDecision && (
                  <span className="text-[10px] font-mono text-[#20D9FF] bg-[#146CFF]/15 px-2 py-0.5 rounded border border-[#20D9FF]/20">
                    {latestDecision.decisionId}
                  </span>
                )}
              </div>

              {latestDecision ? (
                <div className="flex flex-col gap-4">
                  {/* Plate & Gate Identifier */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl bg-[#07152B] border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl bg-black/80 border-2 border-white/20 flex items-center gap-2 shadow-inner">
                        <div className="h-6 w-1.5 bg-[#146CFF] rounded-full" />
                        <span className="font-plate text-2xl font-extrabold text-white tracking-widest">
                          {latestDecision.plateNumber}
                        </span>
                        <span className="text-[9px] font-mono text-[#20D9FF] px-1 rounded bg-[#20D9FF]/20">
                          IND
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-start sm:items-end">
                      <span className="text-[10px] text-[#64748B] uppercase font-bold">Access Point</span>
                      <span className="font-semibold text-xs text-[#F8FAFC]">{latestDecision.locationName}</span>
                      <span className="text-[10px] font-mono text-[#20D9FF]">{latestDecision.locationId}</span>
                    </div>
                  </div>

                  {/* Decision Banner (Semantic State) */}
                  <div
                    className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${
                      latestDecision.decision === 'ALLOW'
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                        : latestDecision.decision === 'DENY'
                        ? 'bg-rose-500/10 border-rose-500/40 shadow-lg shadow-rose-500/10'
                        : 'bg-amber-500/10 border-amber-500/40 shadow-lg shadow-amber-500/10'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        latestDecision.decision === 'ALLOW'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : latestDecision.decision === 'DENY'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {latestDecision.decision === 'ALLOW' ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : latestDecision.decision === 'DENY' ? (
                        <XCircle className="w-6 h-6" />
                      ) : (
                        <AlertTriangle className="w-6 h-6" />
                      )}
                    </div>

                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-[#94A3B8]">
                        Evaluation Result
                      </span>
                      <span
                        className={`text-xl font-extrabold tracking-wide ${
                          latestDecision.decision === 'ALLOW'
                            ? 'text-emerald-400'
                            : latestDecision.decision === 'DENY'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {latestDecision.decision === 'ALLOW'
                          ? 'ACCESS ALLOWED'
                          : latestDecision.decision === 'DENY'
                          ? 'ACCESS DENIED'
                          : 'OPERATOR REVIEW REQUIRED'}
                      </span>
                      <span className="text-[11px] text-[#CBD5E1] mt-0.5">
                        {latestDecision.category} • {latestDecision.vehicleSpecs}
                      </span>
                    </div>
                  </div>

                  {/* Decision Reason */}
                  <div className="p-3.5 rounded-xl bg-[#07152B]/80 border border-white/5 flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#94A3B8]">
                      Human-Readable Decision Rationale
                    </span>
                    <p className="text-xs text-[#F8FAFC] leading-relaxed font-medium">
                      "{latestDecision.reason}"
                    </p>
                  </div>

                  {/* Policy Citation & Metadata */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                      <span className="text-[10px] text-[#64748B] block">Applied Security Policy</span>
                      <span className="font-semibold text-[#20D9FF] truncate block">
                        {latestDecision.policyName}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                      <span className="text-[10px] text-[#64748B] block">Evaluation Time</span>
                      <span className="font-mono text-[#F8FAFC]">
                        {latestDecision.timestamp}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-2 text-[#94A3B8]">
                  <Zap className="w-8 h-8 text-[#20D9FF]/40 animate-pulse" />
                  <span className="text-xs">No access decision evaluated yet.</span>
                </div>
              )}
            </GlassCard>
          </div>

          {/* Right Column: Interactive Access Decision Simulator (6 Cols) */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <GlassCard className="p-6 flex flex-col gap-4 h-full">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-[#20D9FF]" />
                  <h3 className="text-base font-bold text-[#F8FAFC]">
                    Access Policy Evaluation Simulator
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Live Policy Engine
                </span>
              </div>

              <p className="text-xs text-[#94A3B8]">
                Select an evaluation test scenario or enter a custom license plate and gate location to run the real access decision engine.
              </p>

              {/* Presets Grid */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-[#94A3B8] uppercase">
                  Fast Evaluation Test Scenarios
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EVALUATION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSimulatorPlate(preset.plate);
                        handleEvaluateAccess(preset.plate, simulatorLocation);
                      }}
                      className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                        simulatorPlate === preset.plate
                          ? 'bg-[#146CFF]/20 border-[#20D9FF] shadow-md shadow-[#146CFF]/20'
                          : 'bg-white/[0.02] border-white/10 hover:border-white/20 hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#F8FAFC]">{preset.label}</span>
                        <span className="font-plate text-[11px] font-bold text-[#20D9FF]">{preset.plate}</span>
                      </div>
                      <span className="text-[10px] text-[#94A3B8] line-clamp-1">{preset.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Input & Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <Input
                  label="Plate String to Evaluate"
                  value={simulatorPlate}
                  onChange={(e) => setSimulatorPlate(e.target.value.toUpperCase())}
                  placeholder="e.g. TS 09 AB 4821"
                  className="font-plate uppercase text-sm"
                />

                <Select
                  label="Target Gate / Entrance"
                  value={simulatorLocation}
                  onChange={(e) => setSimulatorLocation(e.target.value)}
                  options={ACCESS_LOCATIONS.map((l) => ({ value: l.id, label: l.name }))}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Select
                  label="Direction"
                  value={simulatorDirection}
                  onChange={(e) => setSimulatorDirection(e.target.value)}
                  options={[
                    { value: 'INBOUND', label: 'Inbound (Entry Lane)' },
                    { value: 'OUTBOUND', label: 'Outbound (Exit Lane)' },
                  ]}
                  containerClassName="max-w-[180px]"
                />

                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleEvaluateAccess()}
                  disabled={isEvaluating}
                  className="shadow-xl shadow-[#146CFF]/30 font-semibold mt-4"
                >
                  <Play className="w-4 h-4 text-[#20D9FF]" />
                  {isEvaluating ? 'Evaluating...' : 'Run Access Evaluation'}
                </Button>
              </div>
            </GlassCard>
          </div>
        </div>

        {/* =========================================================
            4. POLICY MANAGEMENT SECTION
        ========================================================== */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                Configured Access Control Policies
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Deterministic verification rules evaluated in order of priority.
              </p>
            </div>
            <span className="text-xs font-mono text-[#20D9FF] bg-[#146CFF]/15 px-2.5 py-1 rounded-lg border border-[#20D9FF]/20">
              {policies.length} Active Rules
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {policies.map((p) => (
              <GlassCard
                key={p.policyId}
                className={`p-5 flex flex-col justify-between gap-4 border transition-all ${
                  p.enabled ? 'border-white/10 hover:border-[#20D9FF]/40' : 'border-white/5 opacity-60'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#F8FAFC]">{p.policyName}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#20D9FF] border border-white/10 shrink-0">
                      P{p.priority}
                    </span>
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-2">
                    {p.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {p.allowedCategories?.map((cat) => (
                      <span
                        key={cat}
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#146CFF]/15 text-[#20D9FF] border border-[#20D9FF]/20"
                      >
                        {cat}
                      </span>
                    ))}
                    {p.allowedLocations?.map((loc) => (
                      <span
                        key={loc}
                        className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/5 text-slate-300 border border-white/10"
                      >
                        {loc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        p.enabled ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    <span className="text-[11px] font-semibold text-[#CBD5E1]">
                      {p.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePolicy(p.policyId)}
                        title={p.enabled ? 'Disable Policy' : 'Enable Policy'}
                        className={`p-1.5 rounded-lg border text-xs transition-colors ${
                          p.enabled
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-white/5 text-[#94A3B8] border-white/10 hover:text-white'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditPolicy(p)}
                        title="Edit Policy Configuration"
                        className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/10 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* =========================================================
            5. ACCESS DECISION HISTORY TABLE
        ========================================================== */}
        <GlassCard className="p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                Access Decision Audit Trail
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Historical security evaluation decisions across all gates.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 bg-[#07152B] p-1 rounded-xl border border-white/10 overflow-x-auto">
              {['ALL', 'ALLOW', 'DENY', 'REVIEW'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterDecision(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    filterDecision === tab
                      ? 'bg-[#146CFF] text-white shadow-md'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab}
                  <span className="ml-1 text-[10px] opacity-70">
                    ({tab === 'ALL' ? accessEvents.length : accessEvents.filter((e) => e.decision === tab).length})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Search & Location Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-8">
              <Input
                placeholder="Search plate, decision ID, driver name, policy..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={Search}
                className="bg-[#07152B]"
              />
            </div>

            <div className="md:col-span-4">
              <Select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Gate Locations' },
                  ...ACCESS_LOCATIONS.map((l) => ({ value: l.id, label: l.name })),
                ]}
                className="bg-[#07152B]"
              />
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <LoadingState message="Loading access decision events..." />
          ) : filteredEvents.length === 0 ? (
            <EmptyState
              title="No access decisions found"
              description="No historical access events match your current search or decision filters."
              actionLabel="Reset Filters"
              onAction={handleResetFilters}
              icon={Search}
            />
          ) : (
            <Table containerClassName="shadow-xl">
              <TableHeader>
                <TableRow hover={false}>
                  <TableHead>Decision ID</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Plate</TableHead>
                  <TableHead>Vehicle / Driver</TableHead>
                  <TableHead>Gate Location</TableHead>
                  <TableHead>Decision</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Policy</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvents.map((ev) => (
                  <TableRow
                    key={ev.decisionId}
                    onClick={() => handleOpenEventDetail(ev)}
                    className="group"
                  >
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-[#20D9FF]">
                        {ev.decisionId}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-[#94A3B8] font-mono">
                        {ev.timestamp}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="font-plate text-xs font-bold text-white px-2 py-0.5 rounded bg-black/60 border border-white/15">
                        {ev.plateNumber}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs text-[#F8FAFC]">
                          {ev.vehicleName}
                        </span>
                        <span className="text-[10px] text-[#94A3B8]">
                          {ev.vehicleSpecs}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-[#CBD5E1]">
                        {ev.locationName}
                      </span>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={ev.decision} size="sm" />
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-[#94A3B8] line-clamp-1 max-w-xs block" title={ev.reason}>
                        {ev.reason}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-[#20D9FF] truncate max-w-[140px] block">
                        {ev.policyName}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEventDetail(ev);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-[#20D9FF] border border-white/10 transition-colors"
                        title="View Decision Dossier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </GlassCard>

        {/* =========================================================
            6. ADD / EDIT POLICY MODAL (ADMIN ONLY)
        ========================================================== */}
        <Modal
          isOpen={isPolicyModalOpen}
          onClose={() => setIsPolicyModalOpen(false)}
          title={editingPolicyId ? 'Edit Access Control Policy' : 'Create Access Control Policy'}
          subtitle="Configure zero-trust decision rules based on vehicle category and location."
          size="lg"
        >
          <form onSubmit={handleSavePolicy} className="flex flex-col gap-4 text-left">
            <Input
              label="Policy Name"
              placeholder="e.g. Executive VIP Express Access"
              value={policyForm.policyName}
              onChange={(e) => setPolicyForm({ ...policyForm, policyName: e.target.value })}
              error={policyErrors.policyName}
              required
            />

            <Input
              label="Policy Description"
              placeholder="e.g. Automatically grants access to verified corporate VIP passes."
              value={policyForm.description}
              onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Allowed Vehicle Category"
                value={policyForm.allowedCategories[0] || 'EMPLOYEE'}
                onChange={(e) => setPolicyForm({ ...policyForm, allowedCategories: [e.target.value] })}
                options={[
                  { value: 'ALL', label: 'All Categories' },
                  { value: 'EMPLOYEE', label: 'Employee / Staff' },
                  { value: 'VIP', label: 'VIP / Executive' },
                  { value: 'VISITOR', label: 'Visitor / Guest' },
                  { value: 'RESIDENT', label: 'Resident' },
                  { value: 'DELIVERY', label: 'Delivery' },
                  { value: 'SERVICE', label: 'Service' },
                  { value: 'EMERGENCY', label: 'Emergency' },
                ]}
              />

              <Select
                label="Permitted Gate Location"
                value={policyForm.allowedLocations[0] || 'ALL'}
                onChange={(e) => setPolicyForm({ ...policyForm, allowedLocations: [e.target.value] })}
                options={[
                  { value: 'ALL', label: 'All Gates & Lanes' },
                  ...ACCESS_LOCATIONS.map((l) => ({ value: l.id, label: l.name })),
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Evaluation Priority (0 = Highest)"
                type="number"
                value={policyForm.priority}
                onChange={(e) => setPolicyForm({ ...policyForm, priority: Number(e.target.value) })}
              />

              <Select
                label="Policy Status"
                value={policyForm.enabled ? 'true' : 'false'}
                onChange={(e) => setPolicyForm({ ...policyForm, enabled: e.target.value === 'true' })}
                options={[
                  { value: 'true', label: 'Enabled (Active Enforcement)' },
                  { value: 'false', label: 'Disabled (Inactive)' },
                ]}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsPolicyModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="shadow-lg shadow-[#146CFF]/30"
              >
                {editingPolicyId ? 'Update Policy Rule' : 'Save Policy Rule'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* =========================================================
            7. DECISION EVENT INSPECTION MODAL
        ========================================================== */}
        {selectedEvent && (
          <Modal
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            title="Access Decision Audit Dossier"
            subtitle={`Security evaluation event ${selectedEvent.decisionId}`}
            size="md"
            footer={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Close Dossier
              </Button>
            }
          >
            <div className="flex flex-col gap-4 text-left">
              <div className="p-4 rounded-2xl bg-[#07152B] border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-plate text-xl font-bold text-white px-3 py-1 rounded bg-black/80 border border-white/20">
                    {selectedEvent.plateNumber}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#F8FAFC]">{selectedEvent.vehicleName}</span>
                    <span className="text-[10px] text-[#94A3B8]">{selectedEvent.vehicleSpecs}</span>
                  </div>
                </div>

                <StatusBadge status={selectedEvent.decision} size="md" />
              </div>

              <div className="p-3.5 rounded-xl bg-[#07152B]/80 border border-white/5 flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  Decision Rationale
                </span>
                <p className="text-xs text-[#F8FAFC] leading-relaxed">
                  "{selectedEvent.reason}"
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                  <span className="text-[10px] text-[#64748B] block">Applied Policy</span>
                  <span className="font-semibold text-[#20D9FF]">{selectedEvent.policyName}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                  <span className="text-[10px] text-[#64748B] block">Gate Location</span>
                  <span className="font-semibold text-[#F8FAFC]">{selectedEvent.locationName}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                  <span className="text-[10px] text-[#64748B] block">Operator / Source</span>
                  <span className="font-mono text-[#F8FAFC]">{selectedEvent.source} ({selectedEvent.operatorId})</span>
                </div>
                <div className="p-3 rounded-xl bg-[#07152B]/60 border border-white/5">
                  <span className="text-[10px] text-[#64748B] block">Evaluation Time</span>
                  <span className="font-mono text-[#F8FAFC]">{selectedEvent.timestamp}</span>
                </div>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </AppLayout>
  );
};

export default AccessControl;
