import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ParkingSquare,
  Car,
  Search,
  Plus,
  X,
  CheckCircle2,
  Clock,
  RefreshCw,
  LogOut,
  LogIn,
  AlertTriangle,
  Building2,
  Layers,
  Sparkles,
  ShieldCheck,
  Check,
  Eye,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import parkingService, { SLOT_TYPES, SLOT_STATUSES } from '../../services/parking';
import vehiclesService from '../../services/vehicles';

export const ParkingView = () => {
  const { user, organization } = useAuth();
  const { success, error: toastError, warning, info } = useToast();
  const navigate = useNavigate();

  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';
  const userRole = (user?.role || 'ADMIN').toUpperCase();
  const isAdmin = userRole === 'ADMIN' || userRole === 'ORG_ADMIN' || userRole === 'SUPER_ADMIN';

  // Data State
  const [areas, setAreas] = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [slots, setSlots] = useState([]);
  const [stats, setStats] = useState({
    totalSlots: 0,
    availableSlots: 0,
    occupiedSlots: 0,
    reservedSlots: 0,
    outOfServiceSlots: 0,
    occupancyRate: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [selectedFloor, setSelectedFloor] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Drawers State
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isQuickParkModalOpen, setIsQuickParkModalOpen] = useState(false);
  const [isCreateAreaModalOpen, setIsCreateAreaModalOpen] = useState(false);
  const [isCreateSlotModalOpen, setIsCreateSlotModalOpen] = useState(false);
  const [isReleaseConfirmOpen, setIsReleaseConfirmOpen] = useState(false);

  // Form States
  const [assignForm, setAssignForm] = useState({
    plateNumber: '',
    notes: '',
  });
  const [recommendedSlotData, setRecommendedSlotData] = useState(null);

  const [newAreaForm, setNewAreaForm] = useState({
    name: '',
    location: '',
  });

  const [newSlotForm, setNewSlotForm] = useState({
    slotNumber: '',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    notes: '',
  });

  // Load Data
  const loadParkingData = async (targetAreaId = null) => {
    setIsLoading(true);
    try {
      const areaList = await parkingService.getParkingAreas(activeOrgId);
      setAreas(areaList);

      const activeArea = targetAreaId || selectedAreaId || (areaList[0]?.parkingAreaId || '');
      setSelectedAreaId(activeArea);

      const [slotList, statData] = await Promise.all([
        parkingService.getParkingSlots(activeOrgId, {
          parkingAreaId: activeArea || undefined,
          zone: selectedZone,
          floor: selectedFloor,
          status: selectedStatus,
          type: selectedType,
          search: searchQuery,
        }),
        parkingService.getParkingStats(activeOrgId, activeArea || undefined),
      ]);

      setSlots(slotList);
      setStats(statData);
    } catch (err) {
      toastError('Failed to load parking data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadParkingData();
  }, [activeOrgId, selectedZone, selectedFloor, selectedStatus, selectedType, searchQuery]);

  // Handle Area Change
  const handleAreaSelect = (areaId) => {
    setSelectedAreaId(areaId);
    setSelectedZone('ALL');
    setSelectedFloor('ALL');
    loadParkingData(areaId);
  };

  // Get Unique Zones and Floors for active area
  const availableZones = Array.from(new Set(slots.map((s) => s.zone))).filter(Boolean);
  const availableFloors = Array.from(new Set(slots.map((s) => s.floor))).filter(Boolean);

  // Slot Click Handler
  const handleSlotClick = (slot) => {
    setSelectedSlot(slot);
  };

  // Assign Vehicle to Selected Slot
  const handleAssignVehicle = async (e) => {
    e.preventDefault();
    if (!assignForm.plateNumber.trim()) {
      warning('Please enter a license plate number.');
      return;
    }

    try {
      const plate = assignForm.plateNumber.trim();
      const normalized = plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const vehicle = await vehiclesService.lookupByPlate(normalized, activeOrgId);

      const slotToAssign = selectedSlot?.slotId || recommendedSlotData?.recommendedSlot?.slotId;
      if (!slotToAssign) {
        warning('Please select a target parking bay.');
        return;
      }

      const updated = await parkingService.assignVehicleToSlot(
        slotToAssign,
        {
          plate: plate,
          normalizedPlate: normalized,
          vehicleId: vehicle ? vehicle.id : null,
          recognitionId: `MANUAL-${Date.now().toString().slice(-4)}`,
        },
        {
          source: 'OPERATOR_MANUAL',
          notes: assignForm.notes || 'Operator manual parking allocation.',
        },
        activeOrgId
      );

      success(`Vehicle ${normalized} assigned to Slot ${updated.slotNumber}!`);
      setIsAssignModalOpen(false);
      setIsQuickParkModalOpen(false);
      setSelectedSlot(null);
      setAssignForm({ plateNumber: '', notes: '' });
      setRecommendedSlotData(null);
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to assign vehicle.');
    }
  };

  // Release / Check Out Vehicle
  const handleReleaseVehicle = async () => {
    if (!selectedSlot || selectedSlot.status !== 'OCCUPIED') return;

    try {
      const result = await parkingService.releaseSlot(
        selectedSlot.slotId,
        { source: 'OPERATOR_MANUAL' },
        activeOrgId
      );

      success(
        `Slot ${result.slot.slotNumber} released! Parked Duration: ${result.durationFormatted}`
      );
      setIsReleaseConfirmOpen(false);
      setSelectedSlot(null);
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to release slot.');
    }
  };

  // Reserve Slot (Admin only)
  const handleReserveSlot = async () => {
    if (!selectedSlot) return;
    try {
      await parkingService.reserveSlot(
        selectedSlot.slotId,
        'Dedicated administrative reservation.',
        activeOrgId
      );
      success(`Slot ${selectedSlot.slotNumber} marked as RESERVED.`);
      setSelectedSlot(null);
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to reserve slot.');
    }
  };

  // Mark Out of Service (Admin only)
  const handleMarkOutOfService = async () => {
    if (!selectedSlot) return;
    try {
      await parkingService.markOutOfService(
        selectedSlot.slotId,
        'Bay closed for maintenance / calibration.',
        activeOrgId
      );
      warning(`Slot ${selectedSlot.slotNumber} marked OUT OF SERVICE.`);
      setSelectedSlot(null);
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to update slot.');
    }
  };

  // Restore Slot to Available
  const handleMakeAvailable = async () => {
    if (!selectedSlot) return;
    try {
      await parkingService.makeSlotAvailable(selectedSlot.slotId, activeOrgId);
      success(`Slot ${selectedSlot.slotNumber} restored to AVAILABLE.`);
      setSelectedSlot(null);
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to restore slot.');
    }
  };

  // Quick Park Plate Recommendation Lookup
  const handleQuickPlateChange = async (plateInput) => {
    setAssignForm((prev) => ({ ...prev, plateNumber: plateInput }));
    if (plateInput.trim().length >= 4) {
      const normalized = plateInput.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const vehicle = await vehiclesService.lookupByPlate(normalized, activeOrgId);
      const rec = await parkingService.findRecommendedSlot(
        vehicle || { category: 'VISITOR', vehicleType: 'CAR' },
        selectedAreaId || null,
        activeOrgId
      );
      setRecommendedSlotData({ ...rec, vehicle });
    } else {
      setRecommendedSlotData(null);
    }
  };

  // Create Parking Area Submit (Admin only)
  const handleCreateAreaSubmit = async (e) => {
    e.preventDefault();
    try {
      const created = await parkingService.createParkingArea(newAreaForm, activeOrgId);
      success(`Parking Area "${created.name}" created successfully!`);
      setIsCreateAreaModalOpen(false);
      setNewAreaForm({ name: '', location: '' });
      loadParkingData(created.parkingAreaId);
    } catch (err) {
      toastError(err.message || 'Failed to create parking area.');
    }
  };

  // Create Slot Submit (Admin only)
  const handleCreateSlotSubmit = async (e) => {
    e.preventDefault();
    try {
      const created = await parkingService.createSlot(
        {
          ...newSlotForm,
          parkingAreaId: selectedAreaId,
        },
        activeOrgId
      );
      success(`Slot "${created.slotNumber}" added to ${created.zone}!`);
      setIsCreateSlotModalOpen(false);
      setNewSlotForm({
        slotNumber: '',
        floor: 'Ground',
        zone: 'Zone A',
        type: 'STANDARD',
        notes: '',
      });
      loadParkingData();
    } catch (err) {
      toastError(err.message || 'Failed to create slot.');
    }
  };

  // Calculate live elapsed duration
  const getElapsedDuration = (occupiedAt) => {
    if (!occupiedAt) return '0 min';
    const mins = Math.max(1, Math.round((Date.now() - new Date(occupiedAt).getTime()) / 60000));
    return parkingService.formatDuration(mins);
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-6 pb-12">
        {/* =========================================================
            1. PAGE HEADER & OPERATIONAL ACTIONS
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <PageHeader
            title="Smart Parking & Vehicle-Aware Occupancy Matrix"
            description="Real-time multi-tenant bay telemetry, deterministic slot allocation, and vehicle identity linking."
            badge={<Badge variant="cyan">Phase 6 Smart Parking Core</Badge>}
          />

          <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-center">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setAssignForm({ plateNumber: '', notes: '' });
                setRecommendedSlotData(null);
                setIsQuickParkModalOpen(true);
              }}
              className="shadow-lg shadow-[#146CFF]/20"
            >
              <LogIn className="w-4 h-4" />
              Quick Park Vehicle
            </Button>

            {isAdmin && (
              <>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsCreateSlotModalOpen(true)}
                  disabled={!selectedAreaId}
                >
                  <Plus className="w-4 h-4 text-[#20D9FF]" />
                  Add Bay / Slot
                </Button>

                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setIsCreateAreaModalOpen(true)}
                >
                  <Building2 className="w-4 h-4 text-[#20D9FF]" />
                  New Facility Area
                </Button>
              </>
            )}

            <button
              type="button"
              onClick={() => loadParkingData()}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-white transition-colors border border-white/10"
              title="Refresh Parking Telemetry"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* =========================================================
            2. TOP KPI SUMMARY STRIP (100% COMPUTED DYNAMICALLY)
        ========================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <GlassCard className="p-4 flex flex-col gap-1 border-white/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Total Capacity
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white font-mono">{stats.totalSlots}</span>
              <ParkingSquare className="w-4 h-4 text-[#20D9FF]" />
            </div>
            <span className="text-[10px] text-[#64748B]">All configured bays</span>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col gap-1 border-emerald-500/20 bg-emerald-950/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Available (Open)
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-emerald-400 font-mono">
                {stats.availableSlots}
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-[10px] text-emerald-400/70">Ready for assignment</span>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col gap-1 border-rose-500/20 bg-rose-950/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
              Occupied Bays
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-rose-400 font-mono">
                {stats.occupiedSlots}
              </span>
              <Car className="w-4 h-4 text-rose-400" />
            </div>
            <span className="text-[10px] text-rose-400/70">Active parking sessions</span>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col gap-1 border-amber-500/20 bg-amber-950/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Dedicated Reserved
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-amber-400 font-mono">
                {stats.reservedSlots}
              </span>
              <ShieldCheck className="w-4 h-4 text-amber-400" />
            </div>
            <span className="text-[10px] text-amber-400/70">VIP & Fleet holds</span>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col gap-1 border-slate-500/20 bg-slate-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Out of Service
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-300 font-mono">
                {stats.outOfServiceSlots}
              </span>
              <AlertTriangle className="w-4 h-4 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-500">Maintenance closed</span>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col gap-1 border-cyan-500/20 bg-cyan-950/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#20D9FF]">
              Occupancy Rate
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-[#20D9FF] font-mono">
                {stats.occupancyRate}%
              </span>
              <div className="w-3 h-3 rounded-full bg-[#20D9FF] animate-pulse" />
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-500 ${
                  stats.occupancyRate > 85 ? 'bg-rose-500' : stats.occupancyRate > 60 ? 'bg-amber-400' : 'bg-[#20D9FF]'
                }`}
                style={{ width: `${stats.occupancyRate}%` }}
              />
            </div>
          </GlassCard>
        </div>

        {/* =========================================================
            3. PARKING AREA TABS & FACILITY SELECTOR
        ========================================================== */}
        <div className="flex items-center gap-3 overflow-x-auto pb-1 border-b border-white/10">
          {areas.map((area) => {
            const isSelected = selectedAreaId === area.parkingAreaId;
            return (
              <button
                key={area.parkingAreaId}
                type="button"
                onClick={() => handleAreaSelect(area.parkingAreaId)}
                className={`px-4 py-3 rounded-2xl border text-left flex items-center gap-3 transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#146CFF]/20 border-[#20D9FF] shadow-lg shadow-[#146CFF]/20'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/20 hover:bg-white/[0.06]'
                }`}
              >
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-[#20D9FF]/20 text-[#20D9FF]' : 'bg-white/5 text-[#94A3B8]'}`}>
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-[#F8FAFC]">{area.name}</span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {area.location} • <strong className="text-emerald-400">{area.availableSlots} open</strong> / {area.totalSlots} total
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* =========================================================
            4. MULTI-DIMENSIONAL FILTERS & SEARCH BAR
        ========================================================== */}
        <GlassCard className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-white/10">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            {/* Zone Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8]">Zone:</span>
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="h-8 px-2.5 rounded-xl bg-[#07152B] border border-white/15 text-white font-medium outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Zones</option>
                {availableZones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            {/* Floor Filter */}
            {availableFloors.length > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#94A3B8]">Floor:</span>
                <select
                  value={selectedFloor}
                  onChange={(e) => setSelectedFloor(e.target.value)}
                  className="h-8 px-2.5 rounded-xl bg-[#07152B] border border-white/15 text-white font-medium outline-none focus:border-[#20D9FF]"
                >
                  <option value="ALL">All Floors</option>
                  {availableFloors.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8]">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-8 px-2.5 rounded-xl bg-[#07152B] border border-white/15 text-white font-medium outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Statuses</option>
                {SLOT_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8]">Type:</span>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="h-8 px-2.5 rounded-xl bg-[#07152B] border border-white/15 text-white font-medium outline-none focus:border-[#20D9FF]"
              >
                <option value="ALL">All Types</option>
                {SLOT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {(selectedZone !== 'ALL' || selectedFloor !== 'ALL' || selectedStatus !== 'ALL' || selectedType !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedZone('ALL');
                  setSelectedFloor('ALL');
                  setSelectedStatus('ALL');
                  setSelectedType('ALL');
                  setSearchQuery('');
                }}
                className="text-[11px] text-[#20D9FF] hover:underline px-2 py-1"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search plate, slot, or zone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#07152B] border border-white/15 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#20D9FF] transition-all"
            />
          </div>
        </GlassCard>

        {/* =========================================================
            5. VISUAL 2D PARKING MATRIX GRID
        ========================================================== */}
        <GlassCard className="p-6 border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#20D9FF]" />
              <h3 className="text-base font-bold text-[#F8FAFC]">
                Live Bay Matrix ({slots.length} bays matching view)
              </h3>
            </div>

            {/* Visual Color Legend */}
            <div className="flex items-center gap-3 text-[11px] flex-wrap font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500" />
                Available ({stats.availableSlots})
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded bg-rose-500" />
                Occupied ({stats.occupiedSlots})
              </span>
              <span className="flex items-center gap-1.5 text-amber-400">
                <span className="w-2.5 h-2.5 rounded bg-amber-500" />
                Reserved ({stats.reservedSlots})
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded bg-slate-500" />
                Out of Service ({stats.outOfServiceSlots})
              </span>
            </div>
          </div>

          {slots.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3 text-[#94A3B8]">
              <ParkingSquare className="w-10 h-10 text-white/20" />
              <p className="text-sm font-semibold text-white">No parking bays found</p>
              <p className="text-xs text-[#94A3B8] max-w-sm">
                No slots match the selected filters. Reset filters or create a new slot.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {slots.map((slot) => {
                const isOccupied = slot.status === 'OCCUPIED';
                const isReserved = slot.status === 'RESERVED';
                const isOutOfService = slot.status === 'OUT_OF_SERVICE';
                const isSelected = selectedSlot?.slotId === slot.slotId;

                // Status Theme
                let cardStyle = 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-950/40 text-emerald-300';
                if (isOccupied) {
                  cardStyle = 'bg-rose-950/30 border-rose-500/40 hover:border-rose-400 text-rose-200';
                } else if (isReserved) {
                  cardStyle = 'bg-amber-950/25 border-amber-500/40 hover:border-amber-400 text-amber-200';
                } else if (isOutOfService) {
                  cardStyle = 'bg-slate-900/60 border-slate-700/60 text-slate-400 opacity-60';
                }

                return (
                  <button
                    key={slot.slotId}
                    type="button"
                    onClick={() => handleSlotClick(slot)}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2.5 transition-all group relative ${cardStyle} ${
                      isSelected ? 'ring-2 ring-[#20D9FF] scale-105 shadow-xl z-10' : ''
                    }`}
                  >
                    {/* Header: Slot Number & Type */}
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="font-mono font-extrabold text-sm text-white tracking-wider">
                        {slot.slotNumber}
                      </span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/40 border border-white/10 uppercase tracking-tighter">
                        {slot.type}
                      </span>
                    </div>

                    {/* Body: Center Icon & Dynamic Vehicle Info */}
                    <div className="flex flex-col gap-1 py-1">
                      {isOccupied ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="font-plate text-xs font-bold text-white tracking-wider truncate">
                              {slot.normalizedPlate}
                            </span>
                          </div>
                          <span className="text-[10px] text-[#94A3B8] truncate leading-tight">
                            {slot.displayOwner || 'Unknown Driver'}
                          </span>
                        </>
                      ) : isReserved ? (
                        <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-bold">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>RESERVED</span>
                        </div>
                      ) : isOutOfService ? (
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-bold">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>CLOSED</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>AVAILABLE</span>
                        </div>
                      )}
                    </div>

                    {/* Footer: Zone Tag & Elapsed Duration */}
                    <div className="flex items-center justify-between text-[9px] text-[#94A3B8] pt-1.5 border-t border-white/5 w-full">
                      <span className="truncate">{slot.zone}</span>
                      {isOccupied && slot.occupiedAt && (
                        <span className="font-mono text-cyan-300 font-semibold shrink-0">
                          {getElapsedDuration(slot.occupiedAt)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* =========================================================
            6. SLOT INSPECTOR & ACTION MODAL / DRAWER
        ========================================================== */}
        {selectedSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Slot Header */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-[#146CFF]/20 border border-[#20D9FF]/40 flex flex-col items-center justify-center text-[#20D9FF] font-mono text-lg font-bold shadow-inner">
                  <span>{selectedSlot.slotNumber}</span>
                  <span className="text-[9px] text-[#94A3B8] font-normal">{selectedSlot.floor}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base font-bold text-white">
                      Parking Bay {selectedSlot.slotNumber}
                    </span>
                    <Badge variant={selectedSlot.type === 'VIP' ? 'cyan' : selectedSlot.type === 'EV' ? 'success' : 'primary'}>
                      {selectedSlot.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    {selectedSlot.zone} • Status:{' '}
                    <strong
                      className={
                        selectedSlot.status === 'OCCUPIED'
                          ? 'text-rose-400'
                          : selectedSlot.status === 'AVAILABLE'
                          ? 'text-emerald-400'
                          : selectedSlot.status === 'RESERVED'
                          ? 'text-amber-400'
                          : 'text-slate-400'
                      }
                    >
                      {selectedSlot.status}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Occupied Slot Details */}
              {selectedSlot.status === 'OCCUPIED' ? (
                <div className="flex flex-col gap-4">
                  <div className="p-4 rounded-2xl bg-[#0D1D36] border border-white/10 flex flex-col gap-3 text-xs">
                    {/* Plate Display */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                      <span className="text-[#94A3B8]">Parked License Plate:</span>
                      <span className="font-plate text-base font-extrabold text-white px-2.5 py-1 rounded bg-black/60 border border-white/20">
                        {selectedSlot.normalizedPlate}
                      </span>
                    </div>

                    {/* Driver Identity */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                      <span className="text-[#94A3B8]">Driver / Identity:</span>
                      <span className="font-semibold text-white">{selectedSlot.displayOwner}</span>
                    </div>

                    {/* Vehicle Specs */}
                    {selectedSlot.displayMakeModel && (
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <span className="text-[#94A3B8]">Vehicle Model:</span>
                        <span className="font-mono text-cyan-300">{selectedSlot.displayMakeModel}</span>
                      </div>
                    )}

                    {/* Entry Time & Live Duration */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                      <span className="text-[#94A3B8]">Entry Timestamp:</span>
                      <span className="font-mono text-white">
                        {selectedSlot.occupiedAt ? new Date(selectedSlot.occupiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">Elapsed Parking Duration:</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {getElapsedDuration(selectedSlot.occupiedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Actions for Occupied Slot */}
                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => setIsReleaseConfirmOpen(true)}
                      className="flex-1 justify-center bg-rose-600 hover:bg-rose-500 border-rose-400/40 shadow-lg shadow-rose-600/20"
                    >
                      <LogOut className="w-4 h-4" />
                      Release / Check Out Vehicle
                    </Button>

                    {selectedSlot.normalizedPlate && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => {
                          navigate(`/app/vehicles?plate=${selectedSlot.normalizedPlate}`);
                        }}
                        title="View Vehicle Intelligence Dossier"
                      >
                        <Eye className="w-4 h-4 text-[#20D9FF]" />
                        Dossier
                      </Button>
                    )}
                  </div>
                </div>
              ) : selectedSlot.status === 'AVAILABLE' ? (
                /* Available Slot Details & Actions */
                <div className="flex flex-col gap-4">
                  <div className="p-4 rounded-2xl bg-[#0D1D36] border border-white/10 text-xs text-[#94A3B8]">
                    <p className="leading-relaxed">
                      This bay is open and ready to accept incoming vehicles. You can assign a vehicle manually or let the deterministic ANPR recommendation engine auto-allocate it.
                    </p>
                    {selectedSlot.notes && (
                      <p className="mt-2 text-cyan-300 font-mono text-[11px]">Note: {selectedSlot.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => {
                        setAssignForm({ plateNumber: '', notes: '' });
                        setIsAssignModalOpen(true);
                      }}
                      className="w-full justify-center shadow-lg shadow-[#146CFF]/20"
                    >
                      <LogIn className="w-4 h-4" />
                      Assign Vehicle to Bay {selectedSlot.slotNumber}
                    </Button>

                    {isAdmin && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleReserveSlot}
                          className="justify-center"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                          Reserve Bay
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleMarkOutOfService}
                          className="justify-center text-slate-300"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
                          Out of Service
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : selectedSlot.status === 'RESERVED' ? (
                /* Reserved Slot Details */
                <div className="flex flex-col gap-4">
                  <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-xs">
                    <span className="font-bold text-amber-300 block mb-1">Dedicated Reservation Hold</span>
                    <p className="text-amber-200/80">{selectedSlot.notes || 'Reserved for authorized VIP or fleet shuttle.'}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => {
                        setAssignForm({ plateNumber: '', notes: '' });
                        setIsAssignModalOpen(true);
                      }}
                      className="flex-1 justify-center"
                    >
                      <LogIn className="w-4 h-4" />
                      Park Vehicle Here
                    </Button>

                    {isAdmin && (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={handleMakeAvailable}
                      >
                        Release Hold
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                /* Out of Service Details */
                <div className="flex flex-col gap-4">
                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-700 text-xs text-slate-300">
                    <span className="font-bold text-white block mb-1">Bay Temporarily Closed</span>
                    <p>{selectedSlot.notes || 'Sensor calibration or surface maintenance in progress.'}</p>
                  </div>

                  {isAdmin && (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleMakeAvailable}
                      className="w-full justify-center"
                    >
                      Restore Bay to Available
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================
            7. MANUAL ASSIGNMENT MODAL
        ========================================================== */}
        {isAssignModalOpen && selectedSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-white mb-1">
                Assign Vehicle to Bay {selectedSlot.slotNumber}
              </h3>
              <p className="text-xs text-[#94A3B8] mb-6">
                Enter the license plate number to link vehicle intelligence with this parking bay.
              </p>

              <form onSubmit={handleAssignVehicle} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    License Plate Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TS 09 AB 4821 or KA05EV2024"
                    value={assignForm.plateNumber}
                    onChange={(e) => setAssignForm((prev) => ({ ...prev, plateNumber: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0D1D36] border border-white/20 text-white font-plate text-base outline-none focus:border-[#20D9FF] uppercase tracking-wider"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    Operational Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Guest visitor permit, VIP guest"
                    value={assignForm.notes}
                    onChange={(e) => setAssignForm((prev) => ({ ...prev, notes: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsAssignModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="shadow-lg shadow-[#146CFF]/30 font-bold"
                  >
                    <Check className="w-4 h-4" />
                    Confirm Bay Allocation
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            8. QUICK PARK WITH AI RECOMMENDATION MODAL
        ========================================================== */}
        {isQuickParkModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setIsQuickParkModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2.5 mb-1">
                <Sparkles className="w-5 h-5 text-[#20D9FF]" />
                <h3 className="text-lg font-bold text-white">
                  Quick Park & Intelligent Slot Allocator
                </h3>
              </div>
              <p className="text-xs text-[#94A3B8] mb-5">
                Type any plate number to instantly query the Vehicle Intelligence Database and recommend the optimal bay.
              </p>

              <form onSubmit={handleAssignVehicle} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    Vehicle License Plate *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TS 09 AB 4821"
                    value={assignForm.plateNumber}
                    onChange={(e) => handleQuickPlateChange(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0D1D36] border border-white/20 text-white font-plate text-base outline-none focus:border-[#20D9FF] uppercase tracking-wider"
                  />
                </div>

                {/* Recommendation Card */}
                {recommendedSlotData && (
                  <div
                    className={`p-4 rounded-2xl border flex flex-col gap-2.5 transition-all ${
                      recommendedSlotData.recommendedSlot
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-rose-950/20 border-rose-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                        Deterministic Recommendation
                      </span>
                      {recommendedSlotData.recommendedSlot ? (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          Match Found
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded-full border border-rose-500/30">
                          Full / No Match
                        </span>
                      )}
                    </div>

                    {recommendedSlotData.recommendedSlot ? (
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="font-mono text-xl font-extrabold text-white">
                            Bay {recommendedSlotData.recommendedSlot.slotNumber}
                          </span>
                          <span className="text-xs text-[#94A3B8] block">
                            {recommendedSlotData.recommendedSlot.zone} • {recommendedSlotData.matchingCriteria}
                          </span>
                        </div>
                        <Badge variant="cyan">{recommendedSlotData.recommendedSlot.type}</Badge>
                      </div>
                    ) : (
                      <p className="text-xs text-rose-300 font-medium">
                        {recommendedSlotData.reason || 'No suitable parking slot available.'}
                      </p>
                    )}

                    {recommendedSlotData.vehicle && (
                      <div className="text-[11px] text-[#94A3B8] pt-2 border-t border-white/5 flex justify-between">
                        <span>Owner: <strong className="text-white">{recommendedSlotData.vehicle.ownerName}</strong></span>
                        <span className="font-mono text-cyan-300">{recommendedSlotData.vehicle.make} {recommendedSlotData.vehicle.model}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsQuickParkModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={!recommendedSlotData?.recommendedSlot}
                    className="shadow-lg shadow-[#146CFF]/30 font-bold"
                  >
                    <Check className="w-4 h-4" />
                    Park in Recommended Bay
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            9. RELEASE CONFIRMATION MODAL
        ========================================================== */}
        {isReleaseConfirmOpen && selectedSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-rose-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-left">
              <h3 className="text-lg font-bold text-white mb-2">
                Release Bay {selectedSlot.slotNumber}?
              </h3>
              <p className="text-xs text-[#94A3B8] mb-4">
                This will check out vehicle <strong className="text-white font-mono">{selectedSlot.normalizedPlate}</strong>, record the departure timestamp, calculate the total elapsed duration, and return the bay to AVAILABLE status.
              </p>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 mb-6 flex justify-between text-xs">
                <span className="text-[#94A3B8]">Current Elapsed Time:</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {getElapsedDuration(selectedSlot.occupiedAt)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsReleaseConfirmOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleReleaseVehicle}
                  className="bg-rose-600 hover:bg-rose-500 border-rose-400/40 font-bold"
                >
                  <LogOut className="w-4 h-4" />
                  Confirm Check Out
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            10. ADMIN: CREATE PARKING AREA MODAL
        ========================================================== */}
        {isCreateAreaModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setIsCreateAreaModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-white mb-1">Create Facility Parking Area</h3>
              <p className="text-xs text-[#94A3B8] mb-6">
                Add a new multi-tenant parking structure or surface lot to {organization?.name || 'organization'}.
              </p>

              <form onSubmit={handleCreateAreaSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    Facility Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. South Logistics Deck"
                    value={newAreaForm.name}
                    onChange={(e) => setNewAreaForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    Location Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. South Perimeter Gate 4"
                    value={newAreaForm.location}
                    onChange={(e) => setNewAreaForm((prev) => ({ ...prev, location: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsCreateAreaModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="md" className="font-bold">
                    Create Area
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================
            11. ADMIN: CREATE SLOT MODAL
        ========================================================== */}
        {isCreateSlotModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#07152B] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setIsCreateSlotModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-white mb-1">Add Parking Bay / Slot</h3>
              <p className="text-xs text-[#94A3B8] mb-6">
                Configure a new bay in the active parking facility.
              </p>

              <form onSubmit={handleCreateSlotSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                      Slot Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. A-11, EV-05"
                      value={newSlotForm.slotNumber}
                      onChange={(e) => setNewSlotForm((prev) => ({ ...prev, slotNumber: e.target.value }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white uppercase font-mono outline-none focus:border-[#20D9FF]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                      Floor / Deck
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ground, Level 1"
                      value={newSlotForm.floor}
                      onChange={(e) => setNewSlotForm((prev) => ({ ...prev, floor: e.target.value }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                      Zone Classification
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Zone A, Zone EV"
                      value={newSlotForm.zone}
                      onChange={(e) => setNewSlotForm((prev) => ({ ...prev, zone: e.target.value }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                      Slot Type
                    </label>
                    <select
                      value={newSlotForm.type}
                      onChange={(e) => setNewSlotForm((prev) => ({ ...prev, type: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                    >
                      {SLOT_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#F8FAFC] block mb-1.5">
                    Operational Bay Directives
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50kW EV charger, executive signage"
                    value={newSlotForm.notes}
                    onChange={(e) => setNewSlotForm((prev) => ({ ...prev, notes: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#0D1D36] border border-white/15 text-xs text-white outline-none focus:border-[#20D9FF]"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsCreateSlotModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="md" className="font-bold">
                    Add Slot to Grid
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

export default ParkingView;
