import React, { useState, useEffect, useMemo } from 'react';
import {
  Car,
  Search,
  Plus,
  Edit2,
  Eye,
  X,
  Filter,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  User,
  Phone,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Info,
  Calendar,
  Layers,
  Activity,
  History,
  Tag,
  ArrowRightLeft,
  LogIn,
  LogOut,
  ParkingSquare,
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
import vehiclesService, { normalizePlateString } from '../../services/vehicles';
import anprService from '../../services/anpr';
import entryExitService from '../../services/entryExit';

export const VehiclesView = () => {
  const { user, organization, isAdmin, isOperator } = useAuth();
  const { success, warning, error: toastError, info } = useToast();

  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';
  const activeOrgName = organization?.name || user?.organization || 'Current Organization';

  // State Management
  const [vehicles, setVehicles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [recognitionHistory, setRecognitionHistory] = useState([]);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterRegistration, setFilterRegistration] = useState('ALL');
  const [filterAccess, setFilterAccess] = useState('ALL');
  const [filterVehicleType, setFilterVehicleType] = useState('ALL');
  const [filterPresence, setFilterPresence] = useState('ALL');

  // Modals State
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [vehicleTimeline, setVehicleTimeline] = useState(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

  // Form State
  const initialFormState = {
    plateNumber: '',
    vehicleType: 'CAR',
    make: '',
    model: '',
    color: '',
    manufacturingYear: new Date().getFullYear(),
    ownerName: '',
    ownerPhone: '',
    department: '',
    category: 'EMPLOYEE',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    notes: '',
  };

  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Vehicles
  const loadVehicles = async () => {
    try {
      setIsLoading(true);
      // Organization-aware vehicle fetching with presence state
      const data = await entryExitService.getVehiclesPresenceList(activeOrgId);
      setVehicles(data);

      // Load recognition history for intelligence linkage
      const history = anprService.getRecognitionHistory();
      setRecognitionHistory(history);
    } catch (err) {
      toastError('Failed to load vehicle intelligence registry.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, [activeOrgId]);

  // Handle Form Input Change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'plateNumber' ? value.toUpperCase() : value,
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    if (!isAdmin) {
      info('Access restricted: Only Administrators can register new vehicles.');
      return;
    }
    setEditingVehicleId(null);
    setFormData(initialFormState);
    setFormErrors({});
    setIsAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (vehicle, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) {
      info('Access restricted: Only Administrators can edit vehicle records.');
      return;
    }
    setEditingVehicleId(vehicle.id);
    setFormData({
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType || 'CAR',
      make: vehicle.make || '',
      model: vehicle.model || '',
      color: vehicle.color || '',
      manufacturingYear: vehicle.manufacturingYear || new Date().getFullYear(),
      ownerName: vehicle.ownerName || '',
      ownerPhone: vehicle.ownerPhone === 'N/A' ? '' : (vehicle.ownerPhone || ''),
      department: vehicle.department || '',
      category: vehicle.category || 'EMPLOYEE',
      registrationStatus: vehicle.registrationStatus || 'REGISTERED',
      accessStatus: vehicle.accessStatus || 'ACTIVE',
      notes: vehicle.notes || '',
    });
    setFormErrors({});
    setIsAddEditModalOpen(true);
  };

  // Open Vehicle Details Dossier
  const handleOpenDetailsModal = async (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsDetailsModalOpen(true);
    try {
      setIsLoadingTimeline(true);
      const timeline = await entryExitService.getVehicleTimeline(vehicle.plateNumber, activeOrgId);
      setVehicleTimeline(timeline);
    } catch (err) {
      console.error('Failed to load timeline for vehicle dossier:', err);
    } finally {
      setIsLoadingTimeline(false);
    }
  };

  // Validate Form
  const validateForm = () => {
    const errors = {};
    const rawPlate = (formData.plateNumber || '').trim();
    const normalized = normalizePlateString(rawPlate);

    if (!rawPlate) {
      errors.plateNumber = 'License plate number is required.';
    } else if (normalized.length < 4) {
      errors.plateNumber = 'Please enter a valid license plate string.';
    }

    if (!formData.ownerName || !formData.ownerName.trim()) {
      errors.ownerName = 'Owner or driver name is required.';
    }

    if (formData.manufacturingYear) {
      const yr = Number(formData.manufacturingYear);
      if (isNaN(yr) || yr < 1980 || yr > new Date().getFullYear() + 1) {
        errors.manufacturingYear = `Enter a valid year between 1980 and ${new Date().getFullYear() + 1}.`;
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save (Create or Update) Vehicle
  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingVehicleId) {
        const updated = await vehiclesService.updateVehicle(
          editingVehicleId,
          {
            ...formData,
            organizationId: activeOrgId,
          },
          activeOrgId
        );
        success(`Vehicle intelligence record for ${updated.plateNumber} updated successfully.`);
        if (selectedVehicle?.id === editingVehicleId) {
          setSelectedVehicle(updated);
        }
      } else {
        const created = await vehiclesService.createVehicle(
          {
            ...formData,
            organizationId: activeOrgId,
          },
          activeOrgId
        );
        success(`Vehicle ${created.plateNumber} successfully registered into organization registry.`);
      }

      setIsAddEditModalOpen(false);
      setFormData(initialFormState);
      loadVehicles();
    } catch (err) {
      toastError(err.message || 'Operation failed. Please verify vehicle information.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick Toggle Registration Status (Active / Inactive)
  const handleToggleActiveStatus = async (vehicle, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) {
      info('Access restricted: Only Administrators can update vehicle status.');
      return;
    }

    const nextRegStatus = vehicle.registrationStatus === 'INACTIVE' ? 'REGISTERED' : 'INACTIVE';
    const nextAccessStatus = nextRegStatus === 'INACTIVE' ? 'SUSPENDED' : 'ACTIVE';

    try {
      await vehiclesService.updateVehicle(
        vehicle.id,
        {
          registrationStatus: nextRegStatus,
          accessStatus: nextAccessStatus,
        },
        activeOrgId
      );

      if (nextRegStatus === 'INACTIVE') {
        warning(`Vehicle ${vehicle.plateNumber} marked INACTIVE.`);
      } else {
        success(`Vehicle ${vehicle.plateNumber} restored to ACTIVE status.`);
      }

      loadVehicles();
    } catch (err) {
      toastError(err.message || 'Failed to update vehicle status.');
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterCategory('ALL');
    setFilterRegistration('ALL');
    setFilterAccess('ALL');
    setFilterVehicleType('ALL');
    setFilterPresence('ALL');
  };

  // Filtered Vehicles
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      // 1. Search Query
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const normQ = normalizePlateString(q);
        const matchesPlate = (v.plateNumber || '').toLowerCase().includes(q) ||
          (v.normalizedPlate || '').includes(normQ);
        const matchesOwner = (v.ownerName || '').toLowerCase().includes(q);
        const matchesMake = (v.make || '').toLowerCase().includes(q);
        const matchesModel = (v.model || '').toLowerCase().includes(q);
        const matchesDept = (v.department || '').toLowerCase().includes(q);
        const matchesPhone = (v.ownerPhone || '').toLowerCase().includes(q);

        if (!matchesPlate && !matchesOwner && !matchesMake && !matchesModel && !matchesDept && !matchesPhone) {
          return false;
        }
      }

      // 2. Category
      if (filterCategory !== 'ALL' && v.category !== filterCategory) {
        return false;
      }

      // 3. Registration Status
      if (filterRegistration !== 'ALL' && v.registrationStatus !== filterRegistration) {
        return false;
      }

      // 4. Access Status
      if (filterAccess !== 'ALL' && v.accessStatus !== filterAccess) {
        return false;
      }

      // 5. Vehicle Type
      if (filterVehicleType !== 'ALL' && v.vehicleType !== filterVehicleType) {
        return false;
      }

      // 6. Presence State (Phase 7)
      if (filterPresence !== 'ALL' && v.presence !== filterPresence) {
        return false;
      }

      return true;
    });
  }, [vehicles, searchTerm, filterCategory, filterRegistration, filterAccess, filterVehicleType, filterPresence]);

  // Statistics Calculations
  const stats = useMemo(() => {
    const total = vehicles.length;
    const activePasses = vehicles.filter((v) => v.accessStatus === 'ACTIVE' && v.registrationStatus === 'REGISTERED').length;
    const vehiclesInside = vehicles.filter((v) => v.presence === 'INSIDE').length;
    const restrictedCount = vehicles.filter((v) => v.accessStatus === 'RESTRICTED').length;
    const inactiveCount = vehicles.filter((v) => v.registrationStatus === 'INACTIVE' || v.registrationStatus === 'PENDING').length;

    return { total, activePasses, vehiclesInside, restrictedCount, inactiveCount };
  }, [vehicles]);

  // Calculate recognition activity for a given vehicle
  const getVehicleRecognitionStats = (vehicle) => {
    if (!vehicle) return { count: 0, lastSeen: 'Not detected yet', lastSource: 'N/A', events: [] };
    const norm = vehicle.normalizedPlate || normalizePlateString(vehicle.plateNumber);
    const matched = recognitionHistory.filter((rec) => {
      const recNorm = normalizePlateString(rec.normalizedPlate || rec.plateNumber);
      return recNorm === norm;
    });

    return {
      count: matched.length,
      lastSeen: matched[0] ? matched[0].timestamp : 'Not detected yet',
      lastSource: matched[0] ? matched[0].source : 'N/A',
      events: matched,
    };
  };

  const selectedVehicleIntelligence = useMemo(() => {
    if (!selectedVehicle) return null;
    return getVehicleRecognitionStats(selectedVehicle);
  }, [selectedVehicle, recognitionHistory]);

  const isFiltered = searchTerm || filterCategory !== 'ALL' || filterRegistration !== 'ALL' || filterAccess !== 'ALL' || filterVehicleType !== 'ALL' || filterPresence !== 'ALL';

  // Category Badge helper
  const renderCategoryBadge = (category) => {
    const map = {
      VIP: { bg: 'bg-[#20D9FF]/15 text-[#20D9FF] border-[#20D9FF]/40', icon: Sparkles },
      EMPLOYEE: { bg: 'bg-blue-500/15 text-blue-400 border-blue-500/30', icon: User },
      VISITOR: { bg: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: Clock },
      RESIDENT: { bg: 'bg-purple-500/15 text-purple-400 border-purple-500/30', icon: Building2 },
      DELIVERY: { bg: 'bg-orange-500/15 text-orange-400 border-orange-500/30', icon: Layers },
      SERVICE: { bg: 'bg-teal-500/15 text-teal-400 border-teal-500/30', icon: Shield },
      EMERGENCY: { bg: 'bg-rose-500/20 text-rose-400 border-rose-500/40 font-bold animate-pulse', icon: ShieldAlert },
      OTHER: { bg: 'bg-slate-700 text-slate-300 border-slate-600', icon: Tag },
    };

    const config = map[category] || map.OTHER;
    const IconComp = config.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${config.bg}`}>
        <IconComp className="w-3 h-3" />
        {category}
      </span>
    );
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-6 pb-12 text-left">
        {/* =========================================================
            1. PAGE HEADER & PRIMARY ACTION
        ========================================================== */}
        <PageHeader
          title="Vehicle Intelligence"
          description="Registered vehicles, persistent identity records, multi-tenant organization scoping, and ANPR recognition linkage."
          badge={<Badge variant="blue">Vehicle Intelligence DB</Badge>}
          actions={
            <div className="flex items-center gap-2.5">
              {isAdmin ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenAddModal}
                  className="shadow-xl shadow-[#146CFF]/20 font-semibold"
                >
                  <Plus className="w-4 h-4 text-[#20D9FF]" />
                  Add Vehicle
                </Button>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D1D36] border border-white/10 text-xs text-[#94A3B8]">
                  <Info className="w-3.5 h-3.5 text-[#20D9FF]" />
                  <span>Read-Only Operator Mode</span>
                </div>
              )}
            </div>
          }
        />

        {/* Multi-Tenant Organization Scope Pill */}
        <div className="flex items-center justify-between p-3 px-4 rounded-xl bg-[#0D1D36]/70 border border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#20D9FF]" />
            <span className="text-[#94A3B8]">Active Facility Scope:</span>
            <span className="font-bold text-[#F8FAFC]">{activeOrgName}</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#20D9FF] border border-white/10">
              {activeOrgId}
            </span>
          </div>
          <span className="text-[11px] text-[#94A3B8]">
            Organization Isolation Enforced
          </span>
        </div>

        {/* =========================================================
            2. KPI METRICS CARDS STRIP
        ========================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Registered Vehicles"
            value={stats.total}
            subtext="In active organization"
            icon={Car}
            color="text-[#20D9FF]"
          />
          <MetricCard
            title="Vehicles Currently Inside"
            value={stats.vehiclesInside}
            subtext="Live facility presence"
            icon={LogIn}
            color="text-emerald-400"
          />
          <MetricCard
            title="Active Access Passes"
            value={stats.activePasses}
            subtext="Cleared for gate entry"
            icon={ShieldCheck}
            color="text-[#20D9FF]"
          />
          <MetricCard
            title="Restricted / Watchlist"
            value={stats.restrictedCount}
            subtext="Security alerts enabled"
            icon={ShieldAlert}
            color="text-rose-400"
          />
        </div>

        {/* =========================================================
            3. SEARCH & MULTI-FILTER CONTROL BAR
        ========================================================== */}
        <GlassCard className="p-4 flex flex-col gap-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Search Input (4 Cols) */}
            <div className="md:col-span-4">
              <Input
                placeholder="Search plate, owner, make, model, department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={Search}
                className="bg-[#07152B]"
              />
            </div>

            {/* Presence Filter (2 Cols) */}
            <div className="md:col-span-2">
              <Select
                value={filterPresence}
                onChange={(e) => setFilterPresence(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Presence' },
                  { value: 'INSIDE', label: 'Inside Facility' },
                  { value: 'OUTSIDE', label: 'Outside Facility' },
                  { value: 'UNKNOWN', label: 'Unknown Presence' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Category Filter (2 Cols) */}
            <div className="md:col-span-2">
              <Select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Categories' },
                  { value: 'EMPLOYEE', label: 'Employee' },
                  { value: 'VISITOR', label: 'Visitor' },
                  { value: 'RESIDENT', label: 'Resident' },
                  { value: 'DELIVERY', label: 'Delivery' },
                  { value: 'SERVICE', label: 'Service' },
                  { value: 'EMERGENCY', label: 'Emergency' },
                  { value: 'VIP', label: 'VIP' },
                  { value: 'OTHER', label: 'Other' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Registration Filter (2 Cols) */}
            <div className="md:col-span-2">
              <Select
                value={filterRegistration}
                onChange={(e) => setFilterRegistration(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Registration' },
                  { value: 'REGISTERED', label: 'Registered' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Access Status Filter (1 Col) */}
            <div className="md:col-span-1">
              <Select
                value={filterAccess}
                onChange={(e) => setFilterAccess(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Access' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'SUSPENDED', label: 'Suspended' },
                  { value: 'RESTRICTED', label: 'Restricted' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Vehicle Type Filter (1 Col) */}
            <div className="md:col-span-1">
              <Select
                value={filterVehicleType}
                onChange={(e) => setFilterVehicleType(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Type' },
                  { value: 'CAR', label: 'Car' },
                  { value: 'SUV', label: 'SUV' },
                  { value: 'BIKE', label: 'Bike' },
                  { value: 'EV', label: 'EV' },
                  { value: 'VAN', label: 'Van' },
                  { value: 'TRUCK', label: 'Truck' },
                ]}
                className="bg-[#07152B]"
              />
            </div>
          </div>

          {/* Active Filter Pills and Reset Button */}
          {isFiltered && (
            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-[#94A3B8]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#20D9FF] flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Active Filters:
                </span>
                {searchTerm && (
                  <span className="px-2 py-0.5 rounded-md bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/30 text-[11px]">
                    Query: "{searchTerm}"
                  </span>
                )}
                {filterPresence !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-[#20D9FF]/15 text-[#20D9FF] border border-[#20D9FF]/30 text-[11px]">
                    Presence: {filterPresence}
                  </span>
                )}
                {filterCategory !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-white/5 text-white border border-white/10 text-[11px]">
                    Category: {filterCategory}
                  </span>
                )}
                {filterRegistration !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-white/5 text-white border border-white/10 text-[11px]">
                    Registration: {filterRegistration}
                  </span>
                )}
                {filterAccess !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-white/5 text-white border border-white/10 text-[11px]">
                    Access: {filterAccess}
                  </span>
                )}
                {filterVehicleType !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-white/5 text-white border border-white/10 text-[11px]">
                    Type: {filterVehicleType}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1 text-[11px] text-[#20D9FF] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear All Filters
              </button>
            </div>
          )}
        </GlassCard>

        {/* =========================================================
            4. VEHICLE INTELLIGENCE DATA TABLE
        ========================================================== */}
        {isLoading ? (
          <LoadingState message="Loading vehicle intelligence records..." />
        ) : vehicles.length === 0 ? (
          <EmptyState
            title="Your vehicle intelligence registry is empty"
            description="Register your first vehicle to begin linking ANPR recognition, driver identity, access passes, and parking activity."
            actionLabel={isAdmin ? "+ Add First Vehicle" : undefined}
            onAction={isAdmin ? handleOpenAddModal : undefined}
            icon={Car}
          />
        ) : filteredVehicles.length === 0 ? (
          <EmptyState
            title="No vehicles match your current filters"
            description="Try broadening your search term or resetting the category and access filters."
            actionLabel="Reset All Filters"
            onAction={handleResetFilters}
            icon={Search}
          />
        ) : (
          <Table containerClassName="shadow-xl">
            <TableHeader>
              <TableRow hover={false}>
                <TableHead>License Plate</TableHead>
                <TableHead>Vehicle Specs</TableHead>
                <TableHead>Owner / Driver</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Presence</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Access Status</TableHead>
                <TableHead>Last Seen</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVehicles.map((v) => {
                const activity = getVehicleRecognitionStats(v);

                return (
                  <TableRow
                    key={v.id}
                    onClick={() => handleOpenDetailsModal(v)}
                    className="group"
                  >
                    {/* Plate Column with HSRP Styling */}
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

                    {/* Vehicle Make, Model, Type & Year */}
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-[#F8FAFC]">
                          {v.make} {v.model}
                        </span>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                          <span className="font-mono text-[#20D9FF]">{v.vehicleType}</span>
                          <span>•</span>
                          <span>{v.color}</span>
                          <span>•</span>
                          <span>{v.manufacturingYear}</span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Owner / Driver & Contact */}
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-[#F8FAFC]">{v.ownerName}</span>
                        <span className="text-[11px] text-[#94A3B8] font-mono">{v.ownerPhone}</span>
                      </div>
                    </TableCell>

                    {/* Vehicle Category */}
                    <TableCell>
                      {renderCategoryBadge(v.category)}
                    </TableCell>

                    {/* Presence State (Phase 7) */}
                    <TableCell>
                      <StatusBadge status={v.presence || 'UNKNOWN'} size="sm" />
                    </TableCell>

                    {/* Department */}
                    <TableCell>
                      <span className="text-xs text-[#CBD5E1] truncate max-w-[160px] block">
                        {v.department || 'General Access'}
                      </span>
                    </TableCell>

                    {/* Registration Status */}
                    <TableCell>
                      <StatusBadge status={v.registrationStatus} size="sm" />
                    </TableCell>

                    {/* Access Status */}
                    <TableCell>
                      <StatusBadge status={v.accessStatus} size="sm" />
                    </TableCell>

                    {/* Recognition Linkage / Last Seen */}
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-xs text-[#F8FAFC]">
                          {activity.lastSeen}
                        </span>
                        <span className="text-[10px] text-[#20D9FF] font-mono">
                          {activity.count > 0 ? `${activity.count} scan(s) logged` : '0 detections'}
                        </span>
                      </div>
                    </TableCell>

                    {/* Actions Column */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {/* View Details */}
                        <button
                          type="button"
                          onClick={() => handleOpenDetailsModal(v)}
                          title="View Vehicle Intelligence Dossier"
                          className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-[#20D9FF] hover:bg-[#146CFF]/20 border border-white/10 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Edit (Admin only) */}
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => handleOpenEditModal(v, e)}
                              title="Edit Vehicle Record"
                              className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/10 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Toggle Inactive/Active */}
                            <button
                              type="button"
                              onClick={(e) => handleToggleActiveStatus(v, e)}
                              title={v.registrationStatus === 'INACTIVE' ? 'Restore to Active' : 'Mark as Inactive'}
                              className={`p-1.5 rounded-lg border transition-colors ${
                                v.registrationStatus === 'INACTIVE'
                                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/30'
                                  : 'bg-white/5 text-[#94A3B8] border-white/10 hover:text-rose-400 hover:bg-rose-500/10'
                              }`}
                            >
                              <Shield className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {/* =========================================================
            5. VEHICLE DETAILS DOSSIER MODAL (INTELLIGENCE VIEW)
        ========================================================== */}
        {selectedVehicle && (
          <Modal
            isOpen={isDetailsModalOpen}
            onClose={() => setIsDetailsModalOpen(false)}
            title="Vehicle Intelligence Dossier"
            subtitle={`Comprehensive identity profile & security records for ${selectedVehicle.plateNumber}`}
            size="lg"
            footer={
              <div className="flex items-center justify-between w-full">
                <span className="text-xs text-[#64748B] font-mono">
                  ID: {selectedVehicle.id}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsDetailsModalOpen(false)}
                  >
                    Close
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setIsDetailsModalOpen(false);
                        handleOpenEditModal(selectedVehicle);
                      }}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit Vehicle
                    </Button>
                  )}
                </div>
              </div>
            }
          >
            <div className="flex flex-col gap-6 text-left">
              {/* Identity Header Card */}
              <div className="p-4 rounded-2xl bg-[#07152B] border border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 rounded-xl bg-black/80 border-2 border-white/20 flex items-center gap-2 shadow-inner">
                    <div className="h-6 w-1.5 bg-[#146CFF] rounded-full" />
                    <span className="font-plate text-2xl font-extrabold text-white tracking-widest">
                      {selectedVehicle.plateNumber}
                    </span>
                    <span className="text-[9px] font-mono text-[#20D9FF] px-1 rounded bg-[#20D9FF]/20">
                      IND
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {renderCategoryBadge(selectedVehicle.category)}
                      <StatusBadge status={selectedVehicle.registrationStatus} size="sm" />
                    </div>
                    <span className="text-xs text-[#94A3B8] font-mono">
                      Normalized: {selectedVehicle.normalizedPlate}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-1">
                  <span className="text-[10px] text-[#64748B] uppercase font-bold">Access Status</span>
                  <StatusBadge status={selectedVehicle.accessStatus} size="md" />
                </div>
              </div>

              {/* Multi-Section Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Vehicle Specifications */}
                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20D9FF] border-b border-white/5 pb-2">
                    <Car className="w-4 h-4" />
                    <span>Vehicle Specifications</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Make</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedVehicle.make}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Model</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedVehicle.model}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Vehicle Type</span>
                      <span className="font-semibold text-[#20D9FF] font-mono">{selectedVehicle.vehicleType}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Color</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedVehicle.color}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Manufacturing Year</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedVehicle.manufacturingYear}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Driver / Owner Details */}
                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20D9FF] border-b border-white/5 pb-2">
                    <User className="w-4 h-4" />
                    <span>Driver / Owner Identity</span>
                  </div>
                  <div className="flex flex-col gap-2 text-xs">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Full Name</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedVehicle.ownerName}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Contact Phone</span>
                      <span className="font-mono text-[#F8FAFC]">{selectedVehicle.ownerPhone || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Department / Unit</span>
                      <span className="text-[#F8FAFC]">{selectedVehicle.department || 'General Access'}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Organization Context */}
                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20D9FF] border-b border-white/5 pb-2">
                    <Building2 className="w-4 h-4" />
                    <span>Tenant Organization Context</span>
                  </div>
                  <div className="flex flex-col gap-2 text-xs">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Organization Name</span>
                      <span className="font-semibold text-[#F8FAFC]">{activeOrgName}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Organization ID</span>
                      <span className="font-mono text-[#20D9FF]">{selectedVehicle.organizationId}</span>
                    </div>
                  </div>
                </div>

                {/* 4. Security Notes & Audit Dates */}
                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20D9FF] border-b border-white/5 pb-2">
                    <Shield className="w-4 h-4" />
                    <span>Security & Audit Notes</span>
                  </div>
                  <div className="flex flex-col gap-2 text-xs">
                    <div>
                      <span className="text-[#64748B] block text-[11px]">Remarks</span>
                      <p className="text-[#CBD5E1] text-[11px] leading-relaxed">
                        {selectedVehicle.notes || 'No special security remarks registered.'}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] text-[#64748B] font-mono">
                      <div>Created: {selectedVehicle.createdAt ? new Date(selectedVehicle.createdAt).toLocaleDateString() : 'N/A'}</div>
                      <div>Updated: {selectedVehicle.updatedAt ? new Date(selectedVehicle.updatedAt).toLocaleDateString() : 'N/A'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. ANPR Recognition Activity Summary */}
              <div className="p-4 rounded-xl bg-[#07152B] border border-white/10 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#20D9FF]" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                      ANPR Optical Recognition Activity
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono text-[#20D9FF]">
                    {selectedVehicleIntelligence?.count || 0} Total Detection(s)
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="text-[10px] text-[#64748B] block">Last Detected</span>
                    <span className="font-semibold text-[#F8FAFC]">
                      {selectedVehicleIntelligence?.lastSeen}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="text-[10px] text-[#64748B] block">Last Known Source</span>
                    <span className="font-mono text-[#20D9FF]">
                      {selectedVehicleIntelligence?.lastSource}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="text-[10px] text-[#64748B] block">Registry Link Status</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Persistent Entity
                    </span>
                  </div>
                </div>

                {/* Recent Matched Events */}
                {selectedVehicleIntelligence?.events?.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-2">
                    <span className="text-[10px] font-bold text-[#64748B] uppercase">
                      Recent Linked Scans
                    </span>
                    <div className="divide-y divide-white/5 rounded-lg border border-white/5 overflow-hidden">
                      {selectedVehicleIntelligence.events.map((event) => (
                        <div
                          key={event.recognitionId}
                          className="p-2 flex items-center justify-between text-xs bg-white/[0.01]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[#20D9FF] text-[11px]">
                              {event.recognitionId}
                            </span>
                            <span className="text-[10px] text-[#94A3B8] font-mono">
                              ({event.source})
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-emerald-400 font-bold text-[11px]">
                              {event.confidence}% OCR
                            </span>
                            <span className="text-[#94A3B8] text-[10px] font-mono">
                              {event.timestamp}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Unified Vehicle Journey Timeline (Phase 7 Synthesizer) */}
              <div className="p-4 rounded-xl bg-[#07152B] border border-white/10 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-[#20D9FF]" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                      Unified Multi-Gate Journey Timeline
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#64748B]">Current Presence:</span>
                    <StatusBadge
                      status={vehicleTimeline?.currentPresence || selectedVehicle.presence || 'UNKNOWN'}
                      size="sm"
                    />
                  </div>
                </div>

                {isLoadingTimeline ? (
                  <LoadingState message="Synthesizing multi-gate timeline events..." />
                ) : !vehicleTimeline || vehicleTimeline.events?.length === 0 ? (
                  <p className="text-center text-xs text-[#64748B] py-4">
                    No unified gate or parking journey events recorded yet.
                  </p>
                ) : (
                  <div className="relative pl-5 border-l border-white/10 space-y-3.5 pt-1">
                    {vehicleTimeline.events.map((evt) => {
                      let IconComponent = Clock;
                      let iconColor = 'text-[#20D9FF]';

                      if (evt.type === 'ENTRY') {
                        IconComponent = LogIn;
                        iconColor = 'text-emerald-400';
                      } else if (evt.type === 'EXIT') {
                        IconComponent = LogOut;
                        iconColor = 'text-[#20D9FF]';
                      } else if (evt.type === 'ACCESS_DECISION') {
                        IconComponent = Shield;
                        iconColor = evt.decision === 'ALLOW' ? 'text-emerald-400' : 'text-rose-400';
                      } else if (evt.type.startsWith('PARKING')) {
                        IconComponent = ParkingSquare;
                        iconColor = 'text-purple-400';
                      } else if (evt.type === 'ANPR_DETECTION') {
                        IconComponent = Activity;
                        iconColor = 'text-cyan-400';
                      }

                      return (
                        <div key={evt.id} className="relative group text-xs">
                          {/* Node Icon */}
                          <div className="absolute -left-[27px] top-0.5 p-1 rounded-full bg-[#07152B] border border-white/20">
                            <IconComponent className={`w-3 h-3 ${iconColor}`} />
                          </div>

                          <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">{evt.title}</span>
                              <span className="text-[10px] font-mono text-[#94A3B8]">
                                {new Date(evt.timestamp).toLocaleString()}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                              {evt.gateName && (
                                <span>
                                  Terminal: <strong className="text-[#CBD5E1]">{evt.gateName}</strong>
                                </span>
                              )}
                              {evt.durationFormatted && (
                                <span className="font-mono text-[#20D9FF]">
                                  Stay: {evt.durationFormatted}
                                </span>
                              )}
                              {evt.slotId && (
                                <span className="font-mono text-purple-400">Bay: {evt.slotId}</span>
                              )}
                              {evt.reason && (
                                <span className="font-mono text-amber-400/90">{evt.reason}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}

        {/* =========================================================
            6. ADD / EDIT VEHICLE MODAL
        ========================================================== */}
        <Modal
          isOpen={isAddEditModalOpen}
          onClose={() => setIsAddEditModalOpen(false)}
          title={editingVehicleId ? 'Edit Vehicle Intelligence Record' : 'Register Vehicle to Intelligence DB'}
          subtitle={
            editingVehicleId
              ? 'Update vehicle specifications, driver details, and access authorization'
              : 'Add a new persistent vehicle entity into your organization registry'
          }
          size="lg"
        >
          <form onSubmit={handleSaveVehicle} className="flex flex-col gap-4 text-left">
            {/* Live Normalization Preview */}
            <div className="p-3 rounded-xl bg-[#07152B] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#94A3B8]">Normalized String Preview:</span>
                <span className="font-mono font-bold text-sm text-[#20D9FF] px-2 py-0.5 rounded bg-[#146CFF]/20 border border-[#20D9FF]/30">
                  {formData.plateNumber ? normalizePlateString(formData.plateNumber) : '—'}
                </span>
              </div>
              <span className="text-[10px] text-[#64748B]">Auto-formatted uppercase alphanumeric</span>
            </div>

            {/* Row 1: License Plate & Vehicle Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="License Plate Number"
                name="plateNumber"
                placeholder="e.g. TS 09 AB 4821"
                value={formData.plateNumber}
                onChange={handleInputChange}
                error={formErrors.plateNumber}
                required
                className="font-plate text-base uppercase tracking-wider"
              />

              <Select
                label="Vehicle Type"
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleInputChange}
                options={[
                  { value: 'CAR', label: 'Car / Sedan' },
                  { value: 'SUV', label: 'SUV' },
                  { value: 'BIKE', label: 'Bike / Two-Wheeler' },
                  { value: 'EV', label: 'EV (Electric Vehicle)' },
                  { value: 'VAN', label: 'Van / Light Commercial' },
                  { value: 'TRUCK', label: 'Truck / Heavy Vehicle' },
                  { value: 'OTHER', label: 'Other Special Vehicle' },
                ]}
              />
            </div>

            {/* Row 2: Make, Model, Color, Year */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-1">
                <Input
                  label="Make / Manufacturer"
                  name="make"
                  placeholder="e.g. Toyota"
                  value={formData.make}
                  onChange={handleInputChange}
                />
              </div>

              <div className="sm:col-span-1">
                <Input
                  label="Model"
                  name="model"
                  placeholder="e.g. Innova Crysta"
                  value={formData.model}
                  onChange={handleInputChange}
                />
              </div>

              <div className="sm:col-span-1">
                <Input
                  label="Color"
                  name="color"
                  placeholder="e.g. Pearl White"
                  value={formData.color}
                  onChange={handleInputChange}
                />
              </div>

              <div className="sm:col-span-1">
                <Input
                  label="Mfg Year"
                  name="manufacturingYear"
                  type="number"
                  placeholder="2023"
                  value={formData.manufacturingYear}
                  onChange={handleInputChange}
                  error={formErrors.manufacturingYear}
                />
              </div>
            </div>

            {/* Row 3: Owner Name, Phone, Department */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Driver / Owner Name"
                name="ownerName"
                placeholder="e.g. Vikram Malhotra"
                value={formData.ownerName}
                onChange={handleInputChange}
                error={formErrors.ownerName}
                required
              />

              <Input
                label="Contact Phone"
                name="ownerPhone"
                placeholder="+91 98490 12345"
                value={formData.ownerPhone}
                onChange={handleInputChange}
              />

              <Input
                label="Department / Unit"
                name="department"
                placeholder="e.g. Operations / Floor 4"
                value={formData.department}
                onChange={handleInputChange}
              />
            </div>

            {/* Row 4: Vehicle Category, Registration Status, Access Status */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Vehicle Category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                options={[
                  { value: 'EMPLOYEE', label: 'Employee' },
                  { value: 'VISITOR', label: 'Visitor' },
                  { value: 'RESIDENT', label: 'Resident' },
                  { value: 'DELIVERY', label: 'Delivery' },
                  { value: 'SERVICE', label: 'Service' },
                  { value: 'EMERGENCY', label: 'Emergency' },
                  { value: 'VIP', label: 'VIP' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />

              <Select
                label="Registration Status"
                name="registrationStatus"
                value={formData.registrationStatus}
                onChange={handleInputChange}
                options={[
                  { value: 'REGISTERED', label: 'Registered' },
                  { value: 'PENDING', label: 'Pending Verification' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
              />

              <Select
                label="Access Status"
                name="accessStatus"
                value={formData.accessStatus}
                onChange={handleInputChange}
                options={[
                  { value: 'ACTIVE', label: 'Active Pass' },
                  { value: 'SUSPENDED', label: 'Suspended' },
                  { value: 'RESTRICTED', label: 'Restricted / Watchlist' },
                ]}
              />
            </div>

            {/* Row 5: Security Notes & Remarks */}
            <div>
              <label className="text-xs font-semibold text-[#94A3B8] block mb-1.5">
                Security Notes & Remarks
              </label>
              <textarea
                name="notes"
                rows={2}
                placeholder="Special access instructions, VIP bay reservations, or security alert remarks..."
                value={formData.notes}
                onChange={handleInputChange}
                className="w-full p-3 rounded-xl bg-[#07152B] border border-white/10 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:ring-2 focus:ring-[#20D9FF] focus:border-[#20D9FF] transition-all"
              />
            </div>

            {/* Form Footer */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsAddEditModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                className="shadow-lg shadow-[#146CFF]/30 font-semibold"
              >
                {isSubmitting
                  ? 'Saving...'
                  : editingVehicleId
                  ? 'Update Vehicle Record'
                  : 'Register Vehicle'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};

export default VehiclesView;
