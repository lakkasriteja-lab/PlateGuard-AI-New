import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRightLeft,
  LogIn,
  LogOut,
  Clock,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Car,
  Search,
  Filter,
  RotateCcw,
  Building2,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ChevronRight,
  Plus,
  Eye,
  RefreshCw,
  SlidersHorizontal,
  ParkingSquare,
  FileSpreadsheet,
  Tag,
  User,
  Timer,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import MetricCard from '../../components/ui/MetricCard';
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
import entryExitService from '../../services/entryExit';
import vehiclesService, { normalizePlateString } from '../../services/vehicles';
import parkingService from '../../services/parking';

export const EntryExitView = () => {
  const { user, organization, isAdmin, isOperator } = useAuth();
  const { success, warning, error: toastError, info } = useToast();

  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';
  const activeOrgName = organization?.name || user?.organization || 'Current Organization';

  // Navigation Tabs: 'presence' | 'feed' | 'telemetry'
  const [activeTab, setActiveTab] = useState('presence');

  // Core Data State
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    vehiclesInside: 0,
    entriesToday: 0,
    exitsToday: 0,
    activeParkingSessions: 0,
    totalEventsLogged: 0,
  });
  const [presenceList, setPresenceList] = useState([]);
  const [movementEvents, setMovementEvents] = useState([]);
  const [gates, setGates] = useState([]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGate, setFilterGate] = useState('ALL');
  const [filterDirection, setFilterDirection] = useState('ALL');
  const [filterPresence, setFilterPresence] = useState('ALL');
  const [filterDateRange, setFilterDateRange] = useState('ALL');

  // Manual Dispatch Modal
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualFormData, setManualFormData] = useState({
    plateNumber: '',
    gateId: 'MAIN_GATE',
    direction: 'ENTRY',
    forceAllow: false,
    notes: '',
  });
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // Timeline Drawer / Modal
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);
  const [timelineData, setTimelineData] = useState(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
  const [timelineSortOrder, setTimelineSortOrder] = useState('NEWEST_FIRST');
  const [timelineTypeFilter, setTimelineTypeFilter] = useState('ALL');

  // Load all Entry/Exit domain data
  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedGates, fetchedStats, fetchedPresence, fetchedEvents] = await Promise.all([
        entryExitService.getGates(activeOrgId),
        entryExitService.getEntryExitStats(activeOrgId),
        entryExitService.getVehiclesPresenceList(activeOrgId),
        entryExitService.getEntryExitEvents(activeOrgId, {
          gateId: filterGate,
          direction: filterDirection,
          search: searchQuery,
          dateRange: filterDateRange,
        }),
      ]);

      setGates(fetchedGates);
      setStats(fetchedStats);
      setPresenceList(fetchedPresence);
      setMovementEvents(fetchedEvents);
    } catch (err) {
      console.error('Error loading entry/exit telemetry:', err);
      toastError('Failed to load entry/exit telemetry data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOrgId, filterGate, filterDirection, filterDateRange]);

  // Handle Search Filtering
  const filteredPresence = useMemo(() => {
    return presenceList.filter((v) => {
      if (filterPresence !== 'ALL' && v.presence !== filterPresence) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toUpperCase();
        const matchPlate = v.normalizedPlate?.includes(q) || v.plateNumber?.toUpperCase().includes(q);
        const matchOwner = v.ownerName?.toUpperCase().includes(q);
        const matchDept = v.department?.toUpperCase().includes(q);
        return matchPlate || matchOwner || matchDept;
      }
      return true;
    });
  }, [presenceList, filterPresence, searchQuery]);

  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) return movementEvents;
    const q = searchQuery.trim().toUpperCase();
    return movementEvents.filter(
      (e) =>
        e.normalizedPlate?.includes(q) ||
        e.gateName?.toUpperCase().includes(q) ||
        e.eventId?.toUpperCase().includes(q)
    );
  }, [movementEvents, searchQuery]);

  // Open Unified Timeline for any plate
  const handleOpenTimeline = async (plate) => {
    try {
      setIsLoadingTimeline(true);
      setIsTimelineModalOpen(true);
      const data = await entryExitService.getVehicleTimeline(plate, activeOrgId, {
        sortOrder: timelineSortOrder,
        eventType: timelineTypeFilter,
      });
      setTimelineData(data);
    } catch (err) {
      console.error('Error loading vehicle timeline:', err);
      toastError('Failed to synthesize unified vehicle timeline.');
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  // Re-fetch timeline when sort/filter change
  const handleTimelineOptionChange = async (sortOrder, typeFilter) => {
    if (!timelineData?.normalizedPlate) return;
    try {
      setIsLoadingTimeline(true);
      const data = await entryExitService.getVehicleTimeline(
        timelineData.normalizedPlate,
        activeOrgId,
        {
          sortOrder,
          eventType: typeFilter,
        }
      );
      setTimelineData(data);
    } catch (err) {
      console.error('Error updating timeline:', err);
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  // Handle Manual Clearance Dispatch
  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const normalized = normalizePlateString(manualFormData.plateNumber);
    if (!normalized) {
      warning('Please enter a valid license plate number.');
      return;
    }

    try {
      setIsSubmittingManual(true);
      if (manualFormData.direction === 'ENTRY') {
        await entryExitService.recordEntry(
          {
            plate: normalized,
            gateId: manualFormData.gateId,
            source: 'MANUAL_DISPATCH',
            forceAllow: manualFormData.forceAllow,
            notes: manualFormData.notes || `Manual entry authorized by ${user?.name || 'Operator'}.`,
          },
          activeOrgId
        );
        success(`Inbound clearance recorded for ${normalized}.`);
      } else {
        const result = await entryExitService.recordExit(
          {
            plate: normalized,
            gateId: manualFormData.gateId,
            source: 'MANUAL_DISPATCH',
            notes: manualFormData.notes || `Manual exit authorized by ${user?.name || 'Operator'}.`,
          },
          activeOrgId
        );
        success(`Outbound clearance recorded for ${normalized} (Stay: ${result.durationFormatted}).`);
      }

      setIsManualModalOpen(false);
      setManualFormData({
        plateNumber: '',
        gateId: gates[0]?.gateId || 'MAIN_GATE',
        direction: 'ENTRY',
        forceAllow: false,
        notes: '',
      });
      loadData();
    } catch (err) {
      console.error('Error submitting manual gate clearance:', err);
      toastError(err.message || 'Failed to dispatch gate clearance.');
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // Quick Action: Record Exit for Inside Vehicle
  const handleQuickExit = async (vehicle) => {
    try {
      const result = await entryExitService.recordExit(
        {
          plate: vehicle.normalizedPlate,
          gateId: 'NORTH_GATE',
          source: 'OPERATOR_DESK',
          notes: `Fast-exit clearance logged by ${user?.name || 'Operator'}.`,
        },
        activeOrgId
      );
      success(`Exit recorded for ${vehicle.plateNumber}. Dwell time: ${result.durationFormatted}`);
      loadData();
    } catch (err) {
      toastError(err.message || 'Failed to record exit.');
    }
  };

  // Helpers
  const formatTimeAgo = (isoString) => {
    if (!isoString) return 'Never';
    const now = Date.now();
    const past = new Date(isoString).getTime();
    const diffMin = Math.round((now - past) / (60 * 1000));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    const remMin = diffMin % 60;
    if (diffHours < 24) return `${diffHours}h ${remMin}m ago`;
    return new Date(isoString).toLocaleDateString();
  };

  const calculateElapsedDwell = (entryTimestamp) => {
    if (!entryTimestamp) return '—';
    const now = Date.now();
    const past = new Date(entryTimestamp).getTime();
    const diffMin = Math.max(1, Math.round((now - past) / (60 * 1000)));
    return parkingService.formatDuration(diffMin);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* =========================================================
            1. PAGE HEADER & CONTROL ACTIONS
        ========================================================== */}
        <PageHeader
          title="Entry / Exit Intelligence"
          subtitle={`Unified multi-gate timeline, live vehicle presence, and movement audit logs for ${activeOrgName}`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="border-white/10 text-[#94A3B8] hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Sync Telemetry
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setManualFormData({
                  plateNumber: '',
                  gateId: gates[0]?.gateId || 'MAIN_GATE',
                  direction: 'ENTRY',
                  forceAllow: false,
                  notes: '',
                });
                setIsManualModalOpen(true);
              }}
              className="shadow-lg shadow-[#146CFF]/20"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Manual Gate Dispatch
            </Button>
          </div>
        </PageHeader>

        {/* =========================================================
            2. ENTERPRISE METRIC STRIP (4 KPIS)
        ========================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Vehicles Currently Inside"
            value={stats.vehiclesInside}
            subtitle="Live inside facility perimeter"
            icon={Car}
            trend={{
              direction: 'up',
              value: 'Live',
              label: 'Real-time presence tracking',
            }}
          />

          <MetricCard
            title="Inbound Entries Today"
            value={stats.entriesToday}
            subtitle="Verified barrier clearances"
            icon={LogIn}
            trend={{
              direction: 'up',
              value: `${gates.length} Gates`,
              label: 'Multi-terminal support',
            }}
          />

          <MetricCard
            title="Outbound Exits Today"
            value={stats.exitsToday}
            subtitle="Completed facility journeys"
            icon={LogOut}
            trend={{
              direction: 'neutral',
              value: 'Auto-Release',
              label: 'Smart parking sync enabled',
            }}
          />

          <MetricCard
            title="Deduplication Engine"
            value="60s Window"
            subtitle="Sliding window optical deduplication"
            icon={ShieldCheck}
            trend={{
              direction: 'up',
              value: 'Zero-Trust',
              label: 'Anti-passback validated',
            }}
          />
        </div>

        {/* =========================================================
            3. TAB NAVIGATION BAR
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveTab('presence')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'presence'
                  ? 'bg-gradient-to-r from-[#146CFF] to-[#20D9FF] text-white shadow-md shadow-[#146CFF]/30'
                  : 'bg-white/[0.03] text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/5'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>Live Vehicle Presence</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-black/40 text-[10px] font-mono">
                {presenceList.filter((p) => p.presence === 'INSIDE').length} Inside
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'feed'
                  ? 'bg-gradient-to-r from-[#146CFF] to-[#20D9FF] text-white shadow-md shadow-[#146CFF]/30'
                  : 'bg-white/[0.03] text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/5'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Gate Movement Audit Feed</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-black/40 text-[10px] font-mono">
                {movementEvents.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'telemetry'
                  ? 'bg-gradient-to-r from-[#146CFF] to-[#20D9FF] text-white shadow-md shadow-[#146CFF]/30'
                  : 'bg-white/[0.03] text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/5'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Gate Infrastructure & Telemetry</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search plate, driver, gate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#20D9FF]/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#94A3B8] hover:text-white"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* =========================================================
            4. TAB 1: LIVE VEHICLE PRESENCE ROSTER
        ========================================================== */}
        {activeTab === 'presence' && (
          <GlassCard className="p-0 overflow-hidden">
            {/* Filter Sub-bar */}
            <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/[0.01]">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#94A3B8] font-semibold">Filter Presence:</span>
                {['ALL', 'INSIDE', 'OUTSIDE', 'UNKNOWN'].map((state) => (
                  <button
                    key={state}
                    type="button"
                    onClick={() => setFilterPresence(state)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      filterPresence === state
                        ? 'bg-[#146CFF] text-white shadow-sm'
                        : 'bg-white/5 text-[#94A3B8] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {state}
                  </button>
                ))}
              </div>

              <span className="text-xs text-[#64748B] font-mono">
                Showing {filteredPresence.length} vehicle(s)
              </span>
            </div>

            {isLoading ? (
              <LoadingState message="Calculating real-time vehicle presence states..." />
            ) : filteredPresence.length === 0 ? (
              <EmptyState
                icon={Car}
                title="No vehicles match the selected presence criteria"
                description="Try resetting your presence filter or search query."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilterPresence('ALL');
                      setSearchQuery('');
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>License Plate</TableHead>
                    <TableHead>Vehicle & Driver</TableHead>
                    <TableHead>Presence State</TableHead>
                    <TableHead>Active Entry Gate</TableHead>
                    <TableHead>Elapsed Dwell Time</TableHead>
                    <TableHead>Last Movement Log</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPresence.map((v) => {
                    const isInside = v.presence === 'INSIDE';
                    const lastEvt = v.lastEvent;

                    return (
                      <TableRow key={v.id || v.normalizedPlate} className="group">
                        {/* Plate Column */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-black/70 border border-white/20 rounded-lg px-2.5 py-1 shadow-inner group-hover:border-[#20D9FF]/50 transition-colors">
                              <span className="w-1.5 h-4 bg-[#146CFF] rounded-sm mr-1.5" />
                              <span className="font-plate text-xs font-bold text-white tracking-wider">
                                {v.plateNumber}
                              </span>
                              <span className="ml-2 text-[8px] font-mono text-[#20D9FF] opacity-80">
                                IND
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Vehicle Specs & Driver */}
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#F8FAFC]">
                              {v.make} {v.model}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">
                              {v.ownerName} ({v.category})
                            </span>
                          </div>
                        </TableCell>

                        {/* Presence Badge with Pulsing Dot */}
                        <TableCell>
                          <StatusBadge status={v.presence} size="sm" />
                        </TableCell>

                        {/* Active Entry Gate */}
                        <TableCell>
                          {isInside && lastEvt ? (
                            <div className="flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="truncate max-w-[140px]">{lastEvt.gateName}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#64748B]">—</span>
                          )}
                        </TableCell>

                        {/* Elapsed Stay / Dwell */}
                        <TableCell>
                          {isInside && lastEvt ? (
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#20D9FF]" />
                              <span className="text-xs font-mono font-bold text-[#20D9FF]">
                                {calculateElapsedDwell(lastEvt.timestamp)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#64748B]">—</span>
                          )}
                        </TableCell>

                        {/* Last Movement Timestamp */}
                        <TableCell>
                          {lastEvt ? (
                            <div className="flex flex-col text-xs">
                              <span className="text-[#F8FAFC]">{formatTimeAgo(lastEvt.timestamp)}</span>
                              <span className="text-[10px] text-[#64748B] font-mono">
                                {lastEvt.eventType} @ {lastEvt.gateId}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#64748B]">No historical records</span>
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Unified Journey Timeline */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenTimeline(v.plateNumber)}
                              className="px-2.5 py-1 text-xs text-[#20D9FF] border-[#20D9FF]/30 hover:bg-[#20D9FF]/10"
                              title="View Unified Journey Timeline"
                            >
                              <Eye className="w-3.5 h-3.5 mr-1" />
                              Timeline
                            </Button>

                            {/* Record Exit Quick Clearance */}
                            {isInside && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleQuickExit(v)}
                                className="px-2.5 py-1 text-xs text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
                                title="Record Outbound Exit Clearance"
                              >
                                <LogOut className="w-3.5 h-3.5 mr-1" />
                                Record Exit
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </GlassCard>
        )}

        {/* =========================================================
            5. TAB 2: UNIFIED GATE MOVEMENT AUDIT FEED
        ========================================================== */}
        {activeTab === 'feed' && (
          <GlassCard className="p-0 overflow-hidden">
            {/* Filter Bar */}
            <div className="p-4 border-b border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/[0.01]">
              <Select
                label="Terminal / Gate"
                value={filterGate}
                onChange={(e) => setFilterGate(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Facility Terminals' },
                  ...gates.map((g) => ({ value: g.gateId, label: g.name })),
                ]}
              />

              <Select
                label="Movement Direction"
                value={filterDirection}
                onChange={(e) => setFilterDirection(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Directions (IN & OUT)' },
                  { value: 'IN', label: 'Inbound Entry Only' },
                  { value: 'OUT', label: 'Outbound Exit Only' },
                ]}
              />

              <Select
                label="Date Range Filter"
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Time History' },
                  { value: 'TODAY', label: 'Today (Since Midnight)' },
                  { value: 'LAST_7_DAYS', label: 'Last 7 Days' },
                  { value: 'LAST_30_DAYS', label: 'Last 30 Days' },
                ]}
              />
            </div>

            {isLoading ? (
              <LoadingState message="Loading gate movement audit events..." />
            ) : filteredEvents.length === 0 ? (
              <EmptyState
                icon={ArrowRightLeft}
                title="No movement events match the filter"
                description="Try selecting a different gate or resetting filters."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilterGate('ALL');
                      setFilterDirection('ALL');
                      setFilterDateRange('ALL');
                      setSearchQuery('');
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event ID & Time</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>License Plate</TableHead>
                    <TableHead>Gate / Terminal</TableHead>
                    <TableHead>Optical Confidence</TableHead>
                    <TableHead>Duration / Parking</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEvents.map((evt) => {
                    const isEntry = evt.eventType === 'ENTRY';

                    return (
                      <TableRow key={evt.eventId} className="group">
                        {/* Event ID & Timestamp */}
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-mono text-xs text-[#20D9FF] font-bold">
                              {evt.eventId}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">
                              {new Date(evt.timestamp).toLocaleString()}
                            </span>
                          </div>
                        </TableCell>

                        {/* Direction Badge */}
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                              isEntry
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-[#20D9FF]/15 text-[#20D9FF] border-[#20D9FF]/30'
                            }`}
                          >
                            {isEntry ? (
                              <>
                                <LogIn className="w-3.5 h-3.5" />
                                <span>INBOUND</span>
                              </>
                            ) : (
                              <>
                                <LogOut className="w-3.5 h-3.5" />
                                <span>OUTBOUND</span>
                              </>
                            )}
                          </span>
                        </TableCell>

                        {/* Plate Number */}
                        <TableCell>
                          <div className="flex items-center bg-black/70 border border-white/20 rounded-lg px-2.5 py-1 inline-flex shadow-inner">
                            <span className="w-1.5 h-4 bg-[#146CFF] rounded-sm mr-1.5" />
                            <span className="font-plate text-xs font-bold text-white tracking-wider">
                              {evt.normalizedPlate}
                            </span>
                            <span className="ml-2 text-[8px] font-mono text-[#20D9FF] opacity-80">
                              IND
                            </span>
                          </div>
                        </TableCell>

                        {/* Gate Name */}
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-[#F8FAFC]">
                              {evt.gateName}
                            </span>
                            <span className="text-[10px] text-[#64748B] font-mono">
                              {evt.gateId} ({evt.source})
                            </span>
                          </div>
                        </TableCell>

                        {/* OCR Confidence */}
                        <TableCell>
                          <span className="font-mono text-xs text-emerald-400 font-bold">
                            {evt.confidence ? `${evt.confidence}%` : 'Manual'}
                          </span>
                        </TableCell>

                        {/* Stay Duration / Parking Linkage */}
                        <TableCell>
                          {evt.metadata?.totalDurationFormatted ? (
                            <span className="font-mono text-xs text-[#20D9FF]">
                              Stay: {evt.metadata.totalDurationFormatted}
                            </span>
                          ) : evt.metadata?.bayAllocated ? (
                            <span className="font-mono text-xs text-emerald-400">
                              Bay: {evt.metadata.bayAllocated}
                            </span>
                          ) : (
                            <span className="text-xs text-[#64748B]">—</span>
                          )}
                        </TableCell>

                        {/* Action */}
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenTimeline(evt.normalizedPlate)}
                            className="text-[#20D9FF] hover:bg-[#20D9FF]/10 text-xs px-2.5"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Timeline
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </GlassCard>
        )}

        {/* =========================================================
            6. TAB 3: GATE INFRASTRUCTURE & TELEMETRY
        ========================================================== */}
        {activeTab === 'telemetry' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gates.map((g) => {
              const gateEvents = movementEvents.filter((e) => e.gateId === g.gateId);
              const entries = gateEvents.filter((e) => e.eventType === 'ENTRY').length;
              const exits = gateEvents.filter((e) => e.eventType === 'EXIT').length;

              return (
                <GlassCard key={g.gateId} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/30">
                        {g.type}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        ONLINE
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white">{g.name}</h3>
                    <p className="text-xs text-[#94A3B8] font-mono">Terminal ID: {g.gateId}</p>

                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {g.lanes?.map((lane) => (
                        <span
                          key={lane}
                          className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-[#CBD5E1] border border-white/5"
                        >
                          {lane}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 grid grid-cols-2 gap-2 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-[#64748B] block uppercase">Entries Logged</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">{entries}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block uppercase">Exits Logged</span>
                      <span className="font-mono font-bold text-[#20D9FF] text-sm">{exits}</span>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}

        {/* =========================================================
            7. MODAL: MANUAL GATE MOVEMENT DISPATCHER
        ========================================================== */}
        <Modal
          isOpen={isManualModalOpen}
          onClose={() => setIsManualModalOpen(false)}
          title="Manual Gate Clearance Dispatcher"
          subtitle="Manually authorize and log an inbound entry or outbound exit"
          size="md"
        >
          <form onSubmit={handleManualSubmit} className="flex flex-col gap-4 text-left">
            {/* Live Normalization Preview */}
            <div className="p-3 rounded-xl bg-[#07152B] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#94A3B8]">Normalized String Preview:</span>
                <span className="font-mono font-bold text-sm text-[#20D9FF] px-2 py-0.5 rounded bg-[#146CFF]/20 border border-[#20D9FF]/30">
                  {manualFormData.plateNumber
                    ? normalizePlateString(manualFormData.plateNumber)
                    : '—'}
                </span>
              </div>
              <span className="text-[10px] text-[#64748B]">Auto-formatted</span>
            </div>

            {/* License Plate Input */}
            <Input
              label="License Plate Number"
              placeholder="e.g. TS 09 AB 4821"
              value={manualFormData.plateNumber}
              onChange={(e) =>
                setManualFormData((prev) => ({
                  ...prev,
                  plateNumber: e.target.value.toUpperCase(),
                }))
              }
              required
              className="font-plate text-base uppercase tracking-wider"
            />

            {/* Direction Selection */}
            <Select
              label="Movement Direction"
              value={manualFormData.direction}
              onChange={(e) =>
                setManualFormData((prev) => ({ ...prev, direction: e.target.value }))
              }
              options={[
                { value: 'ENTRY', label: 'INBOUND ENTRY (Vehicle Entering Facility)' },
                { value: 'EXIT', label: 'OUTBOUND EXIT (Vehicle Leaving Facility)' },
              ]}
              required
            />

            {/* Gate Selection */}
            <Select
              label="Terminal Gate"
              value={manualFormData.gateId}
              onChange={(e) =>
                setManualFormData((prev) => ({ ...prev, gateId: e.target.value }))
              }
              options={gates.map((g) => ({ value: g.gateId, label: g.name }))}
              required
            />

            {/* Force Allow (Admin override) */}
            {isAdmin && manualFormData.direction === 'ENTRY' && (
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualFormData.forceAllow}
                  onChange={(e) =>
                    setManualFormData((prev) => ({ ...prev, forceAllow: e.target.checked }))
                  }
                  className="rounded text-[#146CFF] focus:ring-0"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-amber-300">Force Allow Override</span>
                  <span className="text-[10px] text-amber-400/80">
                    Bypass automatic security policy evaluations for emergency/VIP clearance.
                  </span>
                </div>
              </label>
            )}

            {/* Operator Notes */}
            <Input
              label="Operator Remarks / Reason"
              placeholder="e.g. Guest manual clearance / visitor escorted"
              value={manualFormData.notes}
              onChange={(e) =>
                setManualFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
            />

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                disabled={isSubmittingManual}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmittingManual}>
                {isSubmittingManual ? 'Logging...' : 'Dispatch Movement'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* =========================================================
            8. MODAL: UNIFIED VEHICLE JOURNEY TIMELINE
        ========================================================== */}
        <Modal
          isOpen={isTimelineModalOpen}
          onClose={() => setIsTimelineModalOpen(false)}
          title="Unified Vehicle Journey Timeline"
          subtitle={`Chronological multi-gate audit trail and lifecycle journey for ${timelineData?.normalizedPlate || 'Vehicle'}`}
          size="lg"
        >
          {isLoadingTimeline ? (
            <LoadingState message="Synthesizing unified vehicle timeline across ANPR, Access, Gates & Parking..." />
          ) : !timelineData ? (
            <EmptyState
              icon={Clock}
              title="No timeline events available"
              description="Could not find historical telemetry for this plate."
            />
          ) : (
            <div className="space-y-6 text-left">
              {/* Vehicle Header Strip */}
              <div className="p-4 rounded-2xl bg-[#07152B] border border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-black/80 border-2 border-white/20 flex items-center gap-2 shadow-inner">
                    <div className="h-5 w-1.5 bg-[#146CFF] rounded-full" />
                    <span className="font-plate text-xl font-extrabold text-white tracking-wider">
                      {timelineData.normalizedPlate}
                    </span>
                    <span className="text-[8px] font-mono text-[#20D9FF] px-1 rounded bg-[#20D9FF]/20">
                      IND
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white">
                      {timelineData.vehicle
                        ? `${timelineData.vehicle.make} ${timelineData.vehicle.model}`
                        : 'UNKNOWN VEHICLE'}
                    </span>
                    <span className="text-[11px] text-[#94A3B8]">
                      {timelineData.vehicle
                        ? `${timelineData.vehicle.ownerName} • ${timelineData.vehicle.category}`
                        : 'Unregistered visitor entity'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#64748B]">Current Presence:</span>
                  <StatusBadge status={timelineData.currentPresence} size="sm" />
                </div>
              </div>

              {/* Controls: Filter & Sort */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#94A3B8]">Filter Event:</span>
                  {['ALL', 'ENTRY', 'EXIT', 'PARKING_ENTRY', 'ACCESS_DECISION', 'ANPR_DETECTION'].map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setTimelineTypeFilter(type);
                          handleTimelineOptionChange(timelineSortOrder, type);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                          timelineTypeFilter === type
                            ? 'bg-[#146CFF] text-white'
                            : 'bg-white/5 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {type.replace('_', ' ')}
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#94A3B8]">Sort:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next =
                        timelineSortOrder === 'NEWEST_FIRST' ? 'OLDEST_FIRST' : 'NEWEST_FIRST';
                      setTimelineSortOrder(next);
                      handleTimelineOptionChange(next, timelineTypeFilter);
                    }}
                    className="px-2.5 py-1 rounded bg-white/5 text-[11px] font-mono text-[#20D9FF] hover:bg-white/10"
                  >
                    {timelineSortOrder === 'NEWEST_FIRST' ? '↓ Newest First' : '↑ Oldest First'}
                  </button>
                </div>
              </div>

              {/* Chronological Timeline List */}
              {timelineData.events?.length === 0 ? (
                <p className="text-center text-xs text-[#64748B] py-6">
                  No events found matching current filter.
                </p>
              ) : (
                <div className="relative pl-6 border-l-2 border-white/10 space-y-6">
                  {timelineData.events.map((evt, idx) => {
                    let IconComponent = Clock;
                    let dotColor = 'bg-[#20D9FF]';

                    if (evt.type === 'ENTRY') {
                      IconComponent = LogIn;
                      dotColor = 'bg-emerald-400';
                    } else if (evt.type === 'EXIT') {
                      IconComponent = LogOut;
                      dotColor = 'bg-[#20D9FF]';
                    } else if (evt.type === 'ACCESS_DECISION') {
                      IconComponent = Shield;
                      dotColor =
                        evt.decision === 'ALLOW'
                          ? 'bg-emerald-400'
                          : evt.decision === 'DENY'
                          ? 'bg-rose-400'
                          : 'bg-amber-400';
                    } else if (evt.type.startsWith('PARKING')) {
                      IconComponent = ParkingSquare;
                      dotColor = 'bg-purple-400';
                    } else if (evt.type === 'ANPR_DETECTION') {
                      IconComponent = Activity;
                      dotColor = 'bg-cyan-400';
                    }

                    return (
                      <div key={evt.id || idx} className="relative group">
                        {/* Timeline Node Icon */}
                        <div
                          className={`absolute -left-[35px] top-0 p-1.5 rounded-full bg-[#07152B] border-2 border-white/20 text-white group-hover:border-[#20D9FF] transition-colors`}
                        >
                          <IconComponent className="w-3.5 h-3.5 text-[#20D9FF]" />
                        </div>

                        {/* Event Card */}
                        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{evt.title}</span>
                              <span className="text-[10px] font-mono text-[#64748B]">
                                ({evt.id})
                              </span>
                            </div>

                            <span className="text-[11px] font-mono text-[#94A3B8]">
                              {new Date(evt.timestamp).toLocaleString()}
                            </span>
                          </div>

                          {/* Event Sub-details */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#CBD5E1] pt-1">
                            {evt.gateName && (
                              <div>
                                <span className="text-[#64748B] block text-[10px]">Terminal Gate</span>
                                <span>{evt.gateName}</span>
                              </div>
                            )}

                            {evt.confidence && (
                              <div>
                                <span className="text-[#64748B] block text-[10px]">Optical Confidence</span>
                                <span className="font-mono text-emerald-400 font-bold">{evt.confidence}%</span>
                              </div>
                            )}

                            {evt.durationFormatted && (
                              <div>
                                <span className="text-[#64748B] block text-[10px]">Elapsed Facility Dwell</span>
                                <span className="font-mono text-[#20D9FF] font-bold">{evt.durationFormatted}</span>
                              </div>
                            )}

                            {evt.slotId && (
                              <div>
                                <span className="text-[#64748B] block text-[10px]">Smart Parking Bay</span>
                                <span className="font-mono text-purple-400 font-bold">{evt.slotId}</span>
                              </div>
                            )}

                            {evt.reason && (
                              <div className="sm:col-span-2">
                                <span className="text-[#64748B] block text-[10px]">Policy Evaluation Reason</span>
                                <span className="text-amber-300/90 font-mono text-[11px]">{evt.reason}</span>
                              </div>
                            )}

                            {evt.notes && (
                              <div className="sm:col-span-2 text-[11px] text-[#94A3B8] italic">
                                "{evt.notes}"
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
    </AppLayout>
  );
};

export default EntryExitView;
