import React, { useState, useEffect, useCallback } from 'react';
import { ParkingSquare, Plus, RefreshCw, LogOut, Car } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  MetricCard,
  Button,
  Input,
  Select,
  StatusBadge,
  Modal,
  EmptyState,
  LoadingState,
} from '../../components/ui';
import parkingService, { SLOT_TYPES, SLOT_STATUSES } from '../../services/parking';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const ParkingView = () => {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToast();

  const [areas, setAreas] = useState([]);
  const [slots, setSlots] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [areaFilter, setAreaFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');

  const [areaModal, setAreaModal] = useState(false);
  const [areaForm, setAreaForm] = useState({ name: '', location: '', totalSlots: 24 });

  const [slotModal, setSlotModal] = useState(false);
  const [slotForm, setSlotForm] = useState({
    parkingAreaId: '',
    slotNumber: '',
    floor: 'G',
    zone: 'Zone A',
    slotType: 'STANDARD',
  });

  const [allocModal, setAllocModal] = useState(false);
  const [allocForm, setAllocForm] = useState({ plateNumber: '', slotType: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [areaRows, slotRows, statData] = await Promise.all([
        parkingService.getAreas(),
        parkingService.getSlots({
          parkingAreaId: areaFilter,
          status: statusFilter,
          slotType: classFilter,
        }),
        parkingService.getStats(),
      ]);
      setAreas(Array.isArray(areaRows) ? areaRows : []);
      setSlots(Array.isArray(slotRows) ? slotRows : []);
      setStats(statData);
      if (areaRows?.length > 0 && !slotForm.parkingAreaId) {
        setSlotForm((prev) => ({ ...prev, parkingAreaId: areaRows[0].id }));
      }
    } catch (err) {
      showError(err.message || 'Failed to load parking inventory.');
    } finally {
      setLoading(false);
    }
  }, [areaFilter, statusFilter, classFilter, slotForm.parkingAreaId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateArea = async (e) => {
    e.preventDefault();
    try {
      await parkingService.createArea(areaForm);
      success(`Created parking area "${areaForm.name}"`);
      setAreaModal(false);
      setAreaForm({ name: '', location: '', totalSlots: 24 });
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to create area.');
    }
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    try {
      await parkingService.createSlot(slotForm);
      success(`Created slot ${slotForm.slotNumber}`);
      setSlotModal(false);
      setSlotForm((prev) => ({ ...prev, slotNumber: '' }));
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to create slot.');
    }
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    try {
      const assigned = await parkingService.allocateSlot({
        plateNumber: allocForm.plateNumber,
        slotType: allocForm.slotType || null,
      });
      success(`Allocated bay ${assigned.slot_number} (${assigned.slot_type}) to ${allocForm.plateNumber}`);
      setAllocModal(false);
      setAllocForm({ plateNumber: '', slotType: '' });
      await loadData();
    } catch (err) {
      showError(err.message || 'Allocation failed.');
    }
  };

  const handleRelease = async (slot) => {
    try {
      const res = await parkingService.releaseSlot({ slotId: slot.id });
      success(`Released bay ${res.slotNumber} (${res.durationMinutes}m · Fee ₹${res.feeAmount})`);
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to release slot.');
    }
  };

  const handleToggleSlotStatus = async (slot, nextStatus) => {
    try {
      await parkingService.updateSlot(slot.id, { status: nextStatus });
      success(`Updated slot ${slot.slot_number} to ${nextStatus}`);
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to update slot status.');
    }
  };

  const byClass = stats?.byClass || {};

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Priority Smart Parking"
          description="Database-backed bay inventory following Emergency → Accessible → EV → VIP → Staff → Standard priority order."
          actions={
            <>
              <Button variant="secondary" size="md" onClick={loadData}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
              <Button variant="secondary" size="md" onClick={() => setAllocModal(true)} disabled={slots.length === 0}>
                <Car className="w-3.5 h-3.5" />
                Allocate Bay
              </Button>
              {isAdmin && (
                <>
                  <Button variant="secondary" size="md" onClick={() => setAreaModal(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    New Area
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setSlotModal(true)}
                    disabled={areas.length === 0}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Slot
                  </Button>
                </>
              )}
            </>
          }
        />

        {/* Inventory Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricCard title="Total Slots" value={stats?.totalSlots ?? 0} accent="neutral" />
          <MetricCard title="Available" value={stats?.availableSlots ?? 0} accent="success" />
          <MetricCard title="Occupied" value={stats?.occupiedSlots ?? 0} accent="danger" />
          <MetricCard title="Reserved" value={stats?.reservedSlots ?? 0} accent="warning" />
          <MetricCard title="Out of Service" value={stats?.outOfServiceSlots ?? 0} accent="neutral" />
          <MetricCard title="Occupancy" value={`${stats?.occupancyRate ?? 0}%`} accent="teal" />
        </div>

        {/* Occupancy by Priority Class */}
        {Object.keys(byClass).length > 0 && (
          <Panel className="p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-3">
              Occupancy by Priority Class
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {SLOT_TYPES.map((st) => {
                const row = byClass[st.id] || { total: 0, occupied: 0, available: 0 };
                return (
                  <div key={st.id} className="p-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E6EC] text-xs">
                    <div className="font-semibold text-[#0F172A]">
                      {st.priority}. {st.label}
                    </div>
                    <div className="text-[#475569] font-mono-num mt-1">
                      {row.occupied}/{row.total} occ · {row.available} free
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        )}

        {/* Filters */}
        <Panel className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select
            label="Parking Area"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            options={[{ value: 'ALL', label: 'All Areas' }, ...areas.map((a) => ({ value: a.id, label: a.name }))]}
          />
          <Select
            label="Slot Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[{ value: 'ALL', label: 'All Statuses' }, ...SLOT_STATUSES.map((s) => ({ value: s.id, label: s.label }))]}
          />
          <Select
            label="Slot Class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            options={[{ value: 'ALL', label: 'All Classes' }, ...SLOT_TYPES.map((t) => ({ value: t.id, label: t.label }))]}
          />
        </Panel>

        {/* Slot Inventory Grid */}
        {loading ? (
          <LoadingState skeletonRows={4} message="Loading parking layout..." />
        ) : areas.length === 0 ? (
          <EmptyState
            icon={ParkingSquare}
            title="No Parking Areas Configured"
            description="Create a parking area and add classified slots (Emergency, Accessible, EV, VIP, Staff, Standard) to enable smart allocation."
            action={
              isAdmin && (
                <Button variant="primary" size="md" onClick={() => setAreaModal(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Create Parking Area
                </Button>
              )
            }
          />
        ) : slots.length === 0 ? (
          <EmptyState
            icon={ParkingSquare}
            title="No Parking Slots Found"
            description="Add parking bays to your configured area or clear active filters."
            action={
              isAdmin && (
                <Button variant="primary" size="md" onClick={() => setSlotModal(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Add First Slot
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {slots.map((slot) => (
              <Panel
                key={slot.id}
                className={`p-3.5 flex flex-col justify-between gap-2.5 ${
                  slot.status === 'OCCUPIED'
                    ? 'border-[#FECACA] bg-[#FEF2F2]/30'
                    : slot.status === 'RESERVED'
                    ? 'border-[#FDE68A] bg-[#FFFBEB]/30'
                    : slot.status === 'OUT_OF_SERVICE'
                    ? 'bg-[#F8FAFC] opacity-80'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono-num text-base font-semibold text-[#0F172A]">{slot.slot_number}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {slot.zone} · Floor {slot.floor} · {slot.slot_type}
                    </div>
                  </div>
                  <StatusBadge status={slot.status} size="sm" />
                </div>

                <div className="text-xs border-t border-[#F1F5F9] pt-2">
                  {slot.status === 'OCCUPIED' ? (
                    <div className="flex items-center justify-between">
                      <span className="font-plate text-xs text-[#0F172A]">{slot.normalized_plate}</span>
                      <Button variant="secondary" size="sm" onClick={() => handleRelease(slot)}>
                        <LogOut className="w-3 h-3" />
                        Release
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[#64748B]">
                        {slot.status === 'AVAILABLE' ? 'Ready for allocation' : slot.status}
                      </span>
                      {isAdmin && (
                        <select
                          aria-label={`Change status for ${slot.slot_number}`}
                          value={slot.status}
                          onChange={(e) => handleToggleSlotStatus(slot, e.target.value)}
                          className="text-[11px] border border-[#CBD5E1] rounded px-1.5 py-0.5 bg-white text-[#334155]"
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="RESERVED">RESERVED</option>
                          <option value="OUT_OF_SERVICE">OUT_OF_SERVICE</option>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              </Panel>
            ))}
          </div>
        )}

        {/* Modals */}
        <Modal
          isOpen={areaModal}
          onClose={() => setAreaModal(false)}
          title="Create Parking Area"
          size="sm"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setAreaModal(false)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleCreateArea}>Create Area</Button>
            </>
          }
        >
          <form onSubmit={handleCreateArea} className="flex flex-col gap-3">
            <Input
              label="Area Name"
              value={areaForm.name}
              onChange={(e) => setAreaForm({ ...areaForm, name: e.target.value })}
              placeholder="e.g. Main Block Ground Parking"
              required
            />
            <Input
              label="Location"
              value={areaForm.location}
              onChange={(e) => setAreaForm({ ...areaForm, location: e.target.value })}
              placeholder="e.g. North Wing"
              required
            />
            <Input
              label="Planned Capacity"
              type="number"
              min={1}
              value={areaForm.totalSlots}
              onChange={(e) => setAreaForm({ ...areaForm, totalSlots: e.target.value })}
            />
          </form>
        </Modal>

        <Modal
          isOpen={slotModal}
          onClose={() => setSlotModal(false)}
          title="Add Parking Slot"
          size="sm"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setSlotModal(false)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleCreateSlot}>Add Slot</Button>
            </>
          }
        >
          <form onSubmit={handleCreateSlot} className="flex flex-col gap-3">
            <Select
              label="Parking Area"
              value={slotForm.parkingAreaId}
              onChange={(e) => setSlotForm({ ...slotForm, parkingAreaId: e.target.value })}
              options={areas.map((a) => ({ value: a.id, label: a.name }))}
            />
            <Input
              label="Slot Number"
              value={slotForm.slotNumber}
              onChange={(e) => setSlotForm({ ...slotForm, slotNumber: e.target.value })}
              placeholder="e.g. A-01"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Zone"
                value={slotForm.zone}
                onChange={(e) => setSlotForm({ ...slotForm, zone: e.target.value })}
              />
              <Input
                label="Floor"
                value={slotForm.floor}
                onChange={(e) => setSlotForm({ ...slotForm, floor: e.target.value })}
              />
            </div>
            <Select
              label="Slot Priority Class"
              value={slotForm.slotType}
              onChange={(e) => setSlotForm({ ...slotForm, slotType: e.target.value })}
              options={SLOT_TYPES.map((t) => ({ value: t.id, label: `${t.priority}. ${t.label}` }))}
            />
          </form>
        </Modal>

        <Modal
          isOpen={allocModal}
          onClose={() => setAllocModal(false)}
          title="Priority Bay Allocation"
          size="sm"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setAllocModal(false)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleAllocate}>Allocate</Button>
            </>
          }
        >
          <form onSubmit={handleAllocate} className="flex flex-col gap-3">
            <Input
              label="Vehicle License Plate"
              value={allocForm.plateNumber}
              onChange={(e) => setAllocForm({ ...allocForm, plateNumber: e.target.value })}
              placeholder="e.g. TS 09 AB 4821"
              required
            />
            <Select
              label="Override Class (Optional)"
              value={allocForm.slotType}
              onChange={(e) => setAllocForm({ ...allocForm, slotType: e.target.value })}
              options={[{ value: '', label: 'Auto-derive from Vehicle' }, ...SLOT_TYPES.map((t) => ({ value: t.id, label: t.label }))]}
            />
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};

export default ParkingView;
