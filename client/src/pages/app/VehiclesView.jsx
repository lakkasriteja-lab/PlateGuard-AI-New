import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Car,
  Plus,
  Search,
  Edit2,
  Trash2,
  History,
  RefreshCw,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  Input,
  Select,
  StatusBadge,
  Modal,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  TimelineList,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  PaginationBar,
} from '../../components/ui';
import vehiclesService from '../../services/vehicles';
import entryExitService from '../../services/entryExit';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  plateNumber: '',
  vehicleType: 'CAR',
  make: '',
  model: '',
  color: '',
  ownerName: '',
  ownerPhone: '',
  department: '',
  category: 'EMPLOYEE',
  classification: 'WHITELIST',
  accessStatus: 'ACTIVE',
  registrationStatus: 'REGISTERED',
  notes: '',
};

const PAGE_SIZE = 10;

export const VehiclesView = () => {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToast();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState({ field: 'createdAt', dir: 'desc' });
  const [page, setPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [timelineModal, setTimelineModal] = useState({ open: false, vehicle: null, data: null, loading: false });

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await vehiclesService.getVehicles({
        search,
        category: categoryFilter,
        accessStatus: statusFilter,
        limit: 200,
      });
      setVehicles(rows);
    } catch (err) {
      showError(err.message || 'Failed to load vehicle registry.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter, showError]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const sortedVehicles = useMemo(() => {
    const copy = [...vehicles];
    copy.sort((a, b) => {
      const va = String(a[sortBy.field] || '').toLowerCase();
      const vb = String(b[sortBy.field] || '').toLowerCase();
      if (va < vb) return sortBy.dir === 'asc' ? -1 : 1;
      if (va > vb) return sortBy.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [vehicles, sortBy]);

  const pagedVehicles = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return sortedVehicles.slice(start, start + PAGE_SIZE);
  }, [sortedVehicles, page]);

  const toggleSort = (field) => {
    setSortBy((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc',
    }));
  };

  const openCreateModal = () => {
    setEditingVehicle(null);
    setFormData(INITIAL_FORM);
    setIsFormOpen(true);
  };

  const openEditModal = (v) => {
    setEditingVehicle(v);
    setFormData({
      plateNumber: v.plateNumber,
      vehicleType: v.vehicleType,
      make: v.make,
      model: v.model,
      color: v.color,
      ownerName: v.ownerName,
      ownerPhone: v.ownerPhone || '',
      department: v.department || '',
      category: v.category,
      classification: v.classification,
      accessStatus: v.accessStatus,
      registrationStatus: v.registrationStatus,
      notes: v.notes || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (!formData.plateNumber.trim()) {
      showError('License plate number is required.');
      return;
    }
    setSaving(true);
    try {
      if (editingVehicle) {
        await vehiclesService.updateVehicle(editingVehicle.id, formData);
        success(`Updated vehicle ${formData.plateNumber}`);
      } else {
        await vehiclesService.createVehicle(formData);
        success(`Registered vehicle ${formData.plateNumber}`);
      }
      setIsFormOpen(false);
      await loadVehicles();
    } catch (err) {
      showError(err.message || 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await vehiclesService.deleteVehicle(deleteTarget.id);
      success(`Removed vehicle ${deleteTarget.plateNumber}`);
      setDeleteTarget(null);
      await loadVehicles();
    } catch (err) {
      showError(err.message || 'Failed to delete vehicle.');
    } finally {
      setDeleting(false);
    }
  };

  const openTimeline = async (vehicle) => {
    setTimelineModal({ open: true, vehicle, data: null, loading: true });
    try {
      const data = await entryExitService.getVehicleTimeline(vehicle.normalizedPlate || vehicle.plateNumber);
      setTimelineModal({ open: true, vehicle, data, loading: false });
    } catch (err) {
      showError(err.message || 'Failed to load vehicle timeline.');
      setTimelineModal((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Vehicle Identity Registry"
          description="Organization-scoped vehicle records linking plate normalization, authorization status, presence, and unified timelines."
          actions={
            <>
              <Button variant="secondary" size="md" onClick={loadVehicles}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
              {isAdmin && (
                <Button variant="primary" size="md" onClick={openCreateModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Register Vehicle
                </Button>
              )}
            </>
          }
        />

        {/* Filter Bar */}
        <Panel className="p-3.5 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <Input
              placeholder="Search plate, owner, make, model, or department..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              icon={Search}
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Categories' },
              { value: 'EMPLOYEE', label: 'Employee' },
              { value: 'VIP', label: 'VIP' },
              { value: 'EMERGENCY', label: 'Emergency' },
              { value: 'ACCESSIBLE', label: 'Accessible' },
              { value: 'RESIDENT', label: 'Resident' },
              { value: 'VISITOR', label: 'Visitor' },
              { value: 'DELIVERY', label: 'Delivery' },
            ]}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Access Statuses' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'SUSPENDED', label: 'Suspended' },
              { value: 'RESTRICTED', label: 'Restricted' },
              { value: 'WATCHLIST', label: 'Watchlist' },
            ]}
          />
        </Panel>

        {loading ? (
          <LoadingState skeletonRows={6} message="Loading vehicles..." />
        ) : sortedVehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No Vehicles Registered"
            description="Register your organization's vehicles to enable automated ANPR matching, access authorization, and parking priority allocation."
            action={
              isAdmin && (
                <Button variant="primary" size="md" onClick={openCreateModal}>
                  <Plus className="w-3.5 h-3.5" />
                  Register First Vehicle
                </Button>
              )
            }
          />
        ) : (
          <Panel className="overflow-hidden">
            <Table containerClassName="border-0 rounded-none">
              <TableHeader>
                <tr>
                  <TableHead
                    sortable
                    sortDirection={sortBy.field === 'plateNumber' ? sortBy.dir : null}
                    onSort={() => toggleSort('plateNumber')}
                  >
                    Plate Number
                  </TableHead>
                  <TableHead
                    sortable
                    sortDirection={sortBy.field === 'ownerName' ? sortBy.dir : null}
                    onSort={() => toggleSort('ownerName')}
                  >
                    Owner / Dept
                  </TableHead>
                  <TableHead>Class & Type</TableHead>
                  <TableHead>Classification</TableHead>
                  <TableHead>Access Status</TableHead>
                  <TableHead>Presence</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {pagedVehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <div className="font-plate text-xs text-[#0F172A]">{v.plateNumber}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {v.make} {v.model}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-[#0F172A]">{v.ownerName}</div>
                      <div className="text-[11px] text-[#64748B]">{v.department}</div>
                    </TableCell>
                    <TableCell className="text-xs text-[#334155]">
                      {v.category} · {v.vehicleType}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={v.classification} size="sm" />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={v.accessStatus} size="sm" />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={v.presenceState || 'OUTSIDE'} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openTimeline(v)}
                          title="Unified Vehicle Timeline"
                        >
                          <History className="w-3.5 h-3.5" />
                          Timeline
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(v)}
                              aria-label={`Edit ${v.plateNumber}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(v)}
                              aria-label={`Delete ${v.plateNumber}`}
                              className="text-[#B91C1C] hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <PaginationBar
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={sortedVehicles.length}
              onPageChange={setPage}
            />
          </Panel>
        )}

        {/* Create / Edit Vehicle Modal */}
        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title={editingVehicle ? `Edit Vehicle (${editingVehicle.plateNumber})` : 'Register Vehicle'}
          subtitle="All vehicle records are strictly isolated to the current organization."
          size="lg"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsFormOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveVehicle} disabled={saving}>
                {saving ? 'Saving...' : editingVehicle ? 'Save Changes' : 'Register Vehicle'}
              </Button>
            </>
          }
        >
          <form onSubmit={handleSaveVehicle} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="License Plate"
              value={formData.plateNumber}
              onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value })}
              placeholder="e.g. TS 09 AB 4821"
              required
            />
            <Input
              label="Owner Name"
              value={formData.ownerName}
              onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
              placeholder="Full name"
              required
            />
            <Select
              label="Vehicle Type"
              value={formData.vehicleType}
              onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
              options={['CAR', 'SUV', 'EV', 'BIKE', 'VAN', 'TRUCK', 'OTHER']}
            />
            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={['EMPLOYEE', 'VIP', 'EMERGENCY', 'ACCESSIBLE', 'RESIDENT', 'VISITOR', 'DELIVERY', 'SERVICE']}
            />
            <Select
              label="Classification"
              value={formData.classification}
              onChange={(e) => setFormData({ ...formData, classification: e.target.value })}
              options={['WHITELIST', 'VIP', 'VISITOR', 'WATCHLIST', 'BLACKLIST']}
            />
            <Select
              label="Access Status"
              value={formData.accessStatus}
              onChange={(e) => setFormData({ ...formData, accessStatus: e.target.value })}
              options={['ACTIVE', 'SUSPENDED', 'RESTRICTED', 'WATCHLIST']}
            />
            <Input
              label="Make"
              value={formData.make}
              onChange={(e) => setFormData({ ...formData, make: e.target.value })}
              placeholder="e.g. Toyota"
            />
            <Input
              label="Model"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              placeholder="e.g. Innova"
            />
            <Input
              label="Department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="e.g. Engineering"
            />
            <Input
              label="Phone"
              value={formData.ownerPhone}
              onChange={(e) => setFormData({ ...formData, ownerPhone: e.target.value })}
              placeholder="+91 ..."
            />
          </form>
        </Modal>

        {/* Unified Vehicle Timeline Modal */}
        <Modal
          isOpen={timelineModal.open}
          onClose={() => setTimelineModal({ open: false, vehicle: null, data: null, loading: false })}
          title={`Unified Vehicle Timeline — ${timelineModal.vehicle?.plateNumber || ''}`}
          subtitle="Chronological recognitions, access decisions, entry/exit movements, parking allocations, and security alerts."
          size="lg"
        >
          {timelineModal.loading ? (
            <LoadingState message="Loading unified timeline..." />
          ) : (
            <div className="flex flex-col gap-4">
              {timelineModal.vehicle && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-md bg-[#F8FAFC] border border-[#E2E6EC] text-xs">
                  <div>
                    <span className="text-[#64748B]">Owner</span>
                    <div className="font-semibold text-[#0F172A] mt-0.5">{timelineModal.vehicle.ownerName}</div>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Class</span>
                    <div className="font-semibold text-[#0F172A] mt-0.5">
                      {timelineModal.vehicle.category} ({timelineModal.vehicle.vehicleType})
                    </div>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Presence</span>
                    <div className="mt-0.5">
                      <StatusBadge status={timelineModal.data?.presenceState || 'OUTSIDE'} size="sm" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Last Confidence</span>
                    <div className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                      {timelineModal.vehicle.lastConfidence ? `${timelineModal.vehicle.lastConfidence}%` : '—'}
                    </div>
                  </div>
                </div>
              )}
              <TimelineList items={timelineModal.data?.timeline || []} />
            </div>
          )}
        </Modal>

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteVehicle}
          title="Remove Vehicle"
          message={`Are you sure you want to remove ${deleteTarget?.plateNumber} from the organization registry?`}
          confirmLabel="Remove Vehicle"
          loading={deleting}
        />
      </div>
    </AppLayout>
  );
};

export default VehiclesView;
