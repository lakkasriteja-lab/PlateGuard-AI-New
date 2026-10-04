import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Sliders,
  CheckCircle2,
  XCircle,
  Eye,
  ChevronRight,
  ArrowUpRight,
  Activity,
  Layers,
  MapPin,
  Camera,
  Car,
  User,
  FileText,
  TrendingUp,
  Radio,
  Sparkles,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import MetricCard from '../../components/ui/MetricCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import securityService, {
  SECURITY_EVENT_TYPES,
  ALERT_SEVERITIES,
  ALERT_STATUSES,
} from '../../services/security';

export const Alerts = () => {
  const { currentOrg, currentUser, isAdmin } = useAuth();
  const { success, warning, error: toastError, info } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const orgId = currentOrg?.id || 'org_nexus_01';

  // Alerts State
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterEventType, setFilterEventType] = useState('ALL');
  const [filterDateRange, setFilterDateRange] = useState('ALL');

  // Selected Alert Dossier Drawer State
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isLoadingDossier, setIsLoadingDossier] = useState(false);

  // Modals State
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isManualEventModalOpen, setIsManualEventModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isDismissModalOpen, setIsDismissModalOpen] = useState(false);

  // Action Form Inputs
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [dismissReason, setDismissReason] = useState('');
  const [configForm, setConfigForm] = useState({
    alertCooldownMinutes: 5,
    repeatedDenialThreshold: 3,
    repeatedDenialWindowMinutes: 30,
    unknownPatternThreshold: 3,
    unknownPatternWindowMinutes: 30,
    afterHoursStartHour: 22,
    afterHoursEndHour: 6,
  });
  const [manualForm, setManualForm] = useState({
    plateNumber: '',
    severity: ALERT_SEVERITIES.HIGH,
    gateId: 'MAIN_GATE',
    description: '',
    reason: '',
  });

  // Load all alerts & metrics
  const loadAlertsData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const [eventsList, metricsData, configData] = await Promise.all([
        securityService.getSecurityEvents(orgId, {
          severity: filterSeverity,
          status: filterStatus,
          eventType: filterEventType,
          dateRange: filterDateRange,
          search: searchQuery,
        }),
        securityService.getSecurityMetrics(orgId, filterDateRange),
        securityService.getSecurityConfig(orgId),
      ]);

      setAlerts(eventsList);
      setMetrics(metricsData);
      setConfigForm(configData);

      // Deep link to alert via ?id= param
      const targetId = searchParams.get('id');
      if (targetId && !selectedAlert) {
        const found = await securityService.getSecurityEvent(targetId, orgId);
        if (found) setSelectedAlert(found);
      }
    } catch (err) {
      console.error('[AlertsView] Error loading security events:', err);
      toastError('Failed to load security alerts data.');
    } finally {
      setLoading(false);
      if (showSpinner) setTimeout(() => setIsRefreshing(false), 250);
    }
  }, [orgId, filterSeverity, filterStatus, filterEventType, filterDateRange, searchQuery, searchParams, selectedAlert, toastError]);

  useEffect(() => {
    loadAlertsData(false);
  }, [loadAlertsData]);

  // Handle opening Alert Dossier
  const handleOpenDossier = async (alert) => {
    setIsLoadingDossier(true);
    try {
      const detailed = await securityService.getSecurityEvent(alert.securityEventId, orgId);
      setSelectedAlert(detailed || alert);
      setSearchParams({ id: alert.securityEventId });
    } catch {
      setSelectedAlert(alert);
    } finally {
      setIsLoadingDossier(false);
    }
  };

  const handleCloseDossier = () => {
    setSelectedAlert(null);
    setSearchParams({});
  };

  // State Machine Action Handlers
  const handleAcknowledge = async () => {
    if (!selectedAlert) return;
    try {
      const updated = await securityService.acknowledgeSecurityEvent(
        selectedAlert.securityEventId,
        'Acknowledged by operator',
        currentUser?.name || 'Operator',
        orgId
      );
      success(`Alert ${selectedAlert.securityEventId} marked as ACKNOWLEDGED.`);
      setSelectedAlert((prev) => ({ ...prev, ...updated }));
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to acknowledge alert.');
    }
  };

  const handleInvestigate = async () => {
    if (!selectedAlert) return;
    try {
      const updated = await securityService.investigateSecurityEvent(
        selectedAlert.securityEventId,
        'Active investigation by security personnel',
        currentUser?.name || 'Operator',
        orgId
      );
      info(`Alert ${selectedAlert.securityEventId} transitioned to INVESTIGATING.`);
      setSelectedAlert((prev) => ({ ...prev, ...updated }));
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to update investigation state.');
    }
  };

  const handleEscalate = async () => {
    if (!selectedAlert) return;
    try {
      const updated = await securityService.escalateSecurityEvent(
        selectedAlert.securityEventId,
        'Incident escalated to CRITICAL priority by operations lead.',
        currentUser?.name || 'Operator',
        orgId
      );
      warning(`Alert ${selectedAlert.securityEventId} ESCALATED to CRITICAL priority!`);
      setSelectedAlert((prev) => ({ ...prev, ...updated }));
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to escalate alert.');
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAlert) return;
    try {
      const updated = await securityService.resolveSecurityEvent(
        selectedAlert.securityEventId,
        resolutionNotes || 'Resolved after verification.',
        currentUser?.name || 'Operator',
        orgId
      );
      success(`Security alert ${selectedAlert.securityEventId} marked as RESOLVED.`);
      setSelectedAlert((prev) => ({ ...prev, ...updated }));
      setIsResolveModalOpen(false);
      setResolutionNotes('');
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to resolve alert.');
    }
  };

  const handleDismissSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAlert) return;
    try {
      const updated = await securityService.dismissSecurityEvent(
        selectedAlert.securityEventId,
        dismissReason || 'False alarm / Authorized manual override.',
        currentUser?.name || 'Operator',
        orgId
      );
      info(`Alert ${selectedAlert.securityEventId} DISMISSED.`);
      setSelectedAlert((prev) => ({ ...prev, ...updated }));
      setIsDismissModalOpen(false);
      setDismissReason('');
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to dismiss alert.');
    }
  };

  const handleManualEventSubmit = async (e) => {
    e.preventDefault();
    if (!manualForm.plateNumber.trim()) {
      toastError('License plate number is required.');
      return;
    }
    try {
      const created = await securityService.createSecurityEvent(
        {
          eventType: SECURITY_EVENT_TYPES.MANUAL_SECURITY_EVENT,
          severity: manualForm.severity,
          plateNumber: manualForm.plateNumber.trim().toUpperCase(),
          gateId: manualForm.gateId,
          description: manualForm.description || 'Manual operator flagged security event.',
          reason: manualForm.reason || 'Flagged manually from Security Operations Console.',
        },
        orgId
      );
      success(`Manual security alert ${created.securityEventId} generated.`);
      setIsManualEventModalOpen(false);
      setManualForm({
        plateNumber: '',
        severity: ALERT_SEVERITIES.HIGH,
        gateId: 'MAIN_GATE',
        description: '',
        reason: '',
      });
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to create manual event.');
    }
  };

  const handleConfigSubmit = async (e) => {
    e.preventDefault();
    try {
      await securityService.updateSecurityConfig(
        {
          alertCooldownMinutes: Number(configForm.alertCooldownMinutes),
          repeatedDenialThreshold: Number(configForm.repeatedDenialThreshold),
          repeatedDenialWindowMinutes: Number(configForm.repeatedDenialWindowMinutes),
          unknownPatternThreshold: Number(configForm.unknownPatternThreshold),
          unknownPatternWindowMinutes: Number(configForm.unknownPatternWindowMinutes),
          afterHoursStartHour: Number(configForm.afterHoursStartHour),
          afterHoursEndHour: Number(configForm.afterHoursEndHour),
        },
        orgId,
        currentUser?.name || 'admin'
      );
      success('Organization security configuration updated.');
      setIsConfigModalOpen(false);
      loadAlertsData(false);
    } catch (err) {
      toastError(err.message || 'Failed to update configuration.');
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-12">
        {/* =========================================================
            HEADER & ACTIONS BAR
        ========================================================== */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-rose-400">
                {currentOrg?.name || 'PlateGuard Organization'}
              </span>
              <span className="text-xs text-[#64748B]">•</span>
              <span className="text-xs text-[#94A3B8]">Security Operations Center (SOC)</span>
              <span className="text-xs text-[#64748B]">•</span>
              <Badge variant="danger" className="text-[10px]">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                Live Rule Engine
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight flex items-center gap-3">
              <ShieldAlert className="w-7 h-7 text-rose-400" />
              <span>Security Alerts & Threat Management</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => loadAlertsData(true)}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#20D9FF]/40 text-xs font-medium text-[#94A3B8] hover:text-white transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#20D9FF] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {isAdmin && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsConfigModalOpen(true)}
                className="font-medium"
              >
                <Sliders className="w-4 h-4" />
                <span>Rules Config</span>
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsManualEventModalOpen(true)}
              className="shadow-lg shadow-rose-500/20 font-semibold bg-rose-600 hover:bg-rose-500 border-rose-500 text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Flag Security Event</span>
            </Button>
          </div>
        </div>

        {/* =========================================================
            SECURITY KPI RIBBON (7 CARDS — ZERO HARDCODED OFFSETS)
        ========================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <GlassCard className="p-3.5 border-rose-500/30 bg-[#2D0F16]/30 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-rose-300 uppercase">Open Alerts</span>
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-white">
              {metrics?.openAlerts ?? 0}
            </div>
            <span className="text-[10px] text-rose-400 font-medium">Needs triage</span>
          </GlassCard>

          <GlassCard className="p-3.5 border-rose-500/40 bg-rose-500/10 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-rose-400 uppercase">Critical</span>
              <Radio className="w-3.5 h-3.5 text-rose-400 animate-ping" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-rose-400">
              {metrics?.criticalAlerts ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Watchlist / Urgent</span>
          </GlassCard>

          <GlassCard className="p-3.5 border-amber-500/30 bg-amber-500/10 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-amber-300 uppercase">High</span>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-amber-400">
              {metrics?.highAlerts ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Restricted & Repeated</span>
          </GlassCard>

          <GlassCard className="p-3.5 border-yellow-500/30 bg-yellow-500/5 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-yellow-300 uppercase">Medium</span>
              <AlertTriangle className="w-3.5 h-3.5 text-yellow-400" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-yellow-400">
              {metrics?.mediumAlerts ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Access Denials</span>
          </GlassCard>

          <GlassCard className="p-3.5 border-blue-500/30 bg-blue-500/5 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-blue-300 uppercase">Low</span>
              <Activity className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-blue-400">
              {metrics?.lowAlerts ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Informational</span>
          </GlassCard>

          <GlassCard className="p-3.5 border-white/10 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Alerts Today</span>
              <Clock className="w-3.5 h-3.5 text-[#20D9FF]" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-white">
              {metrics?.alertsToday ?? 0}
            </div>
            <span className="text-[10px] text-emerald-400 font-medium">
              {metrics?.resolvedToday ?? 0} resolved
            </span>
          </GlassCard>

          <GlassCard className="p-3.5 border-white/10 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Avg Resolution</span>
              <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="text-2xl font-extrabold font-mono text-purple-400">
              {metrics?.averageResolutionMinutes ?? 0}m
            </div>
            <span className="text-[10px] text-[#94A3B8]">Triage response time</span>
          </GlassCard>
        </div>

        {/* =========================================================
            MULTI-DIMENSIONAL FILTERS & SEARCH TOOLBAR
        ========================================================== */}
        <GlassCard className="p-4 border-white/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Plate, Event ID, Driver, Gate, or Reason..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#20D9FF]"
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Severity Filter */}
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="ACKNOWLEDGED">Acknowledged</option>
                <option value="INVESTIGATING">Investigating</option>
                <option value="RESOLVED">Resolved</option>
                <option value="DISMISSED">Dismissed</option>
              </select>

              {/* Event Type Filter */}
              <select
                value={filterEventType}
                onChange={(e) => setFilterEventType(e.target.value)}
                className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Threat Types</option>
                <option value="WATCHLIST_VEHICLE">Watchlist Vehicle</option>
                <option value="RESTRICTED_VEHICLE">Restricted Vehicle</option>
                <option value="SUSPENDED_VEHICLE">Suspended Vehicle</option>
                <option value="ACCESS_DENIED">Access Denied</option>
                <option value="REPEATED_ACCESS_DENIAL">Repeated Denials</option>
                <option value="AFTER_HOURS_ACCESS">After Hours Movement</option>
                <option value="UNKNOWN_VEHICLE_PATTERN">Unknown Vehicle Pattern</option>
                <option value="MANUAL_SECURITY_EVENT">Manual Incident</option>
              </select>

              {/* Date Range Filter */}
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Time</option>
                <option value="TODAY">Today</option>
                <option value="YESTERDAY">Yesterday</option>
                <option value="LAST_7_DAYS">Last 7 Days</option>
                <option value="LAST_30_DAYS">Last 30 Days</option>
              </select>
            </div>
          </div>
        </GlassCard>

        {/* =========================================================
            MAIN SECTION: ALERT QUEUE TABLE & DETAIL DOSSIER
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Alert Queue Table */}
          <div className={selectedAlert ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <GlassCard className="p-6 border-white/10">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-rose-400" />
                    Security Alert Queue
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    Showing {alerts.length} security events matching current criteria
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="py-16">
                  <LoadingState message="Querying security intelligence events..." />
                </div>
              ) : alerts.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No Security Incidents Found"
                  description="No security alerts match the selected filters. All physical perimeters and access policies functioning normally."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-[#64748B]">
                        <th className="pb-3 font-semibold">Severity</th>
                        <th className="pb-3 font-semibold">Threat Type</th>
                        <th className="pb-3 font-semibold">Plate / Vehicle</th>
                        <th className="pb-3 font-semibold">Gate / Camera</th>
                        <th className="pb-3 font-semibold">Time</th>
                        <th className="pb-3 font-semibold">Status</th>
                        <th className="pb-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {alerts.map((alert) => {
                        const isSelected = selectedAlert?.securityEventId === alert.securityEventId;
                        return (
                          <tr
                            key={alert.securityEventId}
                            onClick={() => handleOpenDossier(alert)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#146CFF]/15 border-l-2 border-[#20D9FF]' : 'hover:bg-white/[0.02]'
                            }`}
                          >
                            <td className="py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                                  alert.severity === 'CRITICAL'
                                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                                    : alert.severity === 'HIGH'
                                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                                    : alert.severity === 'MEDIUM'
                                    ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                                    : 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                                }`}
                              >
                                {alert.severity === 'CRITICAL' && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />}
                                {alert.severity}
                              </span>
                            </td>

                            <td className="py-3">
                              <div className="font-semibold text-white truncate max-w-[150px]">
                                {alert.eventType?.replace(/_/g, ' ')}
                              </div>
                              <div className="text-[10px] font-mono text-[#64748B]">
                                {alert.securityEventId}
                              </div>
                            </td>

                            <td className="py-3">
                              <span className="font-mono text-white font-bold px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-[11px] block w-max">
                                {alert.plateNumber || alert.normalizedPlate}
                              </span>
                              <span className="text-[10px] text-[#94A3B8] truncate block max-w-[140px]">
                                {alert.vehicleName}
                              </span>
                            </td>

                            <td className="py-3 text-[#94A3B8]">
                              <div className="text-white text-[11px] truncate max-w-[130px]">{alert.gateName || alert.gateId}</div>
                              <div className="text-[10px] font-mono text-[#64748B]">{alert.cameraId}</div>
                            </td>

                            <td className="py-3 text-[#94A3B8] font-mono text-[11px]">
                              {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                            </td>

                            <td className="py-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                                  alert.status === 'OPEN'
                                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                    : alert.status === 'ACKNOWLEDGED'
                                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                    : alert.status === 'INVESTIGATING'
                                    ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                    : alert.status === 'RESOLVED'
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                    : 'bg-white/5 text-[#94A3B8] border-white/10'
                                }`}
                              >
                                {alert.status}
                              </span>
                            </td>

                            <td className="py-3 text-right">
                              <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>
          </div>

          {/* Alert Detail Dossier Drawer */}
          {selectedAlert && (
            <div className="lg:col-span-5 flex flex-col gap-4 animate-in fade-in">
              <GlassCard className="p-6 border-white/10 bg-[#07152B] shadow-2xl relative">
                {/* Dossier Header */}
                <div className="flex items-start justify-between border-b border-white/10 pb-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-[#20D9FF]">
                        {selectedAlert.securityEventId}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                          selectedAlert.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {selectedAlert.severity}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      {selectedAlert.eventType?.replace(/_/g, ' ')}
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-1">{selectedAlert.description}</p>
                  </div>
                  <button
                    onClick={handleCloseDossier}
                    className="p-1 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 text-xs"
                  >
                    ✕
                  </button>
                </div>

                {/* Evidence Card */}
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/10 mb-4 flex flex-col gap-2.5 text-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#20D9FF] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Preserved Security Evidence
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#64748B] block">Vehicle Plate</span>
                      <span className="font-mono font-bold text-white text-sm">
                        {selectedAlert.plateNumber || selectedAlert.normalizedPlate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">Assigned Operator</span>
                      <span className="text-white font-medium">
                        {selectedAlert.assignedTo || 'Unassigned'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">Gate Terminal</span>
                      <span className="text-white">{selectedAlert.gateName || selectedAlert.gateId}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">Optical Camera</span>
                      <span className="text-white font-mono">{selectedAlert.cameraId}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5">
                    <span className="text-[10px] text-[#64748B] block">Reason for Alarm</span>
                    <p className="text-[#CBD5E1] text-xs mt-0.5">{selectedAlert.reason}</p>
                  </div>

                  {selectedAlert.resolutionNotes && (
                    <div className="pt-2 border-t border-emerald-500/20 bg-emerald-500/5 p-2 rounded-lg">
                      <span className="text-[10px] text-emerald-400 font-bold block">Resolution Details</span>
                      <p className="text-emerald-200 text-xs mt-0.5">{selectedAlert.resolutionNotes}</p>
                    </div>
                  )}
                </div>

                {/* Timeline Integration */}
                {selectedAlert.relatedTimeline?.events && (
                  <div className="mb-4">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] mb-2 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#20D9FF]" /> Related Vehicle Timeline
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
                      {selectedAlert.relatedTimeline.events.slice(0, 4).map((ev) => (
                        <div key={ev.id} className="p-2 rounded-lg bg-black/20 text-[11px] flex justify-between items-center">
                          <span className="text-[#CBD5E1] truncate">{ev.title}</span>
                          <span className="font-mono text-[10px] text-[#64748B]">
                            {ev.timestamp?.split('T')[1]?.slice(0, 5) || ev.timestamp}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* State Machine Action Buttons */}
                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
                  {selectedAlert.status === 'OPEN' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleAcknowledge}
                      className="bg-amber-600 hover:bg-amber-500 text-white font-semibold flex-1"
                    >
                      Acknowledge
                    </Button>
                  )}

                  {(selectedAlert.status === 'OPEN' || selectedAlert.status === 'ACKNOWLEDGED') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleInvestigate}
                      className="text-xs flex-1"
                    >
                      Investigate
                    </Button>
                  )}

                  {selectedAlert.status !== 'RESOLVED' && selectedAlert.status !== 'DISMISSED' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setIsResolveModalOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex-1"
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsDismissModalOpen(true)}
                        className="text-xs text-[#94A3B8] hover:text-white"
                      >
                        Dismiss
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleEscalate}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Escalate
                      </Button>
                    </>
                  )}
                </div>
              </GlassCard>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
          RESOLVE ALERT MODAL
      ========================================================== */}
      <Modal
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        title="Resolve Security Incident"
        size="md"
      >
        <form onSubmit={handleResolveSubmit} className="flex flex-col gap-4 text-left">
          <p className="text-xs text-[#94A3B8]">
            Document the resolution actions taken by security personnel before closing this incident.
          </p>
          <div>
            <label className="text-xs font-semibold text-white mb-1.5 block">
              Resolution Notes / Action Taken
            </label>
            <textarea
              required
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="e.g. Physical inspection completed. Valid temporary visitor badge issued. Driver identity verified."
              className="w-full p-2.5 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsResolveModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" className="bg-emerald-600 text-white">
              Confirm Resolution
            </Button>
          </div>
        </form>
      </Modal>

      {/* =========================================================
          DISMISS ALERT MODAL
      ========================================================== */}
      <Modal
        isOpen={isDismissModalOpen}
        onClose={() => setIsDismissModalOpen(false)}
        title="Dismiss Alert (False Positive)"
        size="md"
      >
        <form onSubmit={handleDismissSubmit} className="flex flex-col gap-4 text-left">
          <p className="text-xs text-[#94A3B8]">
            Dismissing this incident marks it as a false positive or authorized manual bypass.
          </p>
          <div>
            <label className="text-xs font-semibold text-white mb-1.5 block">
              Reason for Dismissal
            </label>
            <textarea
              required
              rows={2}
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              placeholder="e.g. Security staff approved VIP escort bypass. Optical OCR reading verified manually."
              className="w-full p-2.5 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsDismissModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" className="bg-amber-600 text-white">
              Dismiss Alert
            </Button>
          </div>
        </form>
      </Modal>

      {/* =========================================================
          MANUAL SECURITY EVENT CREATION MODAL
      ========================================================== */}
      <Modal
        isOpen={isManualEventModalOpen}
        onClose={() => setIsManualEventModalOpen(false)}
        title="Flag Manual Security Incident"
        size="md"
      >
        <form onSubmit={handleManualEventSubmit} className="flex flex-col gap-4 text-left">
          <div>
            <label className="text-xs font-semibold text-white mb-1.5 block">License Plate</label>
            <Input
              required
              value={manualForm.plateNumber}
              onChange={(e) => setManualForm({ ...manualForm, plateNumber: e.target.value.toUpperCase() })}
              placeholder="e.g. TS 09 AB 4821"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">Severity</label>
              <select
                value={manualForm.severity}
                onChange={(e) => setManualForm({ ...manualForm, severity: e.target.value })}
                className="w-full p-2 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">Gate Terminal</label>
              <select
                value={manualForm.gateId}
                onChange={(e) => setManualForm({ ...manualForm, gateId: e.target.value })}
                className="w-full p-2 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white"
              >
                <option value="MAIN_GATE">Main Gate Alpha</option>
                <option value="NORTH_GATE">North Staff Gate Bravo</option>
                <option value="STAFF_GATE">Staff Gate Charlie</option>
                <option value="SERVICE_GATE">Service Gate Delta</option>
                <option value="EMERGENCY_GATE">Emergency Gate Echo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-white mb-1.5 block">Incident Description</label>
            <Input
              required
              value={manualForm.description}
              onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
              placeholder="e.g. Driver refused security guard baggage check."
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-white mb-1.5 block">Reason / Action Required</label>
            <textarea
              rows={2}
              value={manualForm.reason}
              onChange={(e) => setManualForm({ ...manualForm, reason: e.target.value })}
              placeholder="e.g. Physical perimeter search requested before barrier clearance."
              className="w-full p-2 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder:text-[#64748B]"
            />
          </div>

          <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsManualEventModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" className="bg-rose-600 text-white">
              Create Incident
            </Button>
          </div>
        </form>
      </Modal>

      {/* =========================================================
          ADMIN SECURITY CONFIGURATION MODAL
      ========================================================== */}
      <Modal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        title="Security Rule Engine Configuration"
        size="md"
      >
        <form onSubmit={handleConfigSubmit} className="flex flex-col gap-4 text-left">
          <p className="text-xs text-[#94A3B8]">
            Configure automated threat thresholds and deduplication cooldown rules for {currentOrg?.name}.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">
                Alert Cooldown (Mins)
              </label>
              <Input
                type="number"
                min={1}
                max={60}
                value={configForm.alertCooldownMinutes}
                onChange={(e) => setConfigForm({ ...configForm, alertCooldownMinutes: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">
                Repeated Denial Count
              </label>
              <Input
                type="number"
                min={2}
                max={10}
                value={configForm.repeatedDenialThreshold}
                onChange={(e) => setConfigForm({ ...configForm, repeatedDenialThreshold: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">
                Unknown Pattern Scans
              </label>
              <Input
                type="number"
                min={2}
                max={10}
                value={configForm.unknownPatternThreshold}
                onChange={(e) => setConfigForm({ ...configForm, unknownPatternThreshold: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white mb-1.5 block">
                Pattern Window (Mins)
              </label>
              <Input
                type="number"
                min={5}
                max={120}
                value={configForm.unknownPatternWindowMinutes}
                onChange={(e) => setConfigForm({ ...configForm, unknownPatternWindowMinutes: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsConfigModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Security Rules
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
};

export default Alerts;
