import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRightLeft, LogIn, LogOut, RefreshCw, History } from 'lucide-react';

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
  TimelineList,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import entryExitService from '../../services/entryExit';
import { ACCESS_LOCATIONS } from '../../services/access';
import { useToast } from '../../context/ToastContext';

export const EntryExitView = () => {
  const { success, error: showError, warning } = useToast();

  const [activeInside, setActiveInside] = useState([]);
  const [events, setEvents] = useState([]);
  const [movementFilter, setMovementFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [plateInput, setPlateInput] = useState('');
  const [gateId, setGateId] = useState('MAIN_GATE');
  const [submitting, setSubmitting] = useState(false);

  const [timelineState, setTimelineState] = useState({ open: false, plate: '', data: null, loading: false });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [insideRows, eventRows] = await Promise.all([
        entryExitService.getActiveVehicles(200, 0),
        entryExitService.getEvents({ movementType: movementFilter, limit: 100 }),
      ]);
      setActiveInside(Array.isArray(insideRows) ? insideRows : []);
      setEvents(Array.isArray(eventRows) ? eventRows : []);
    } catch (err) {
      showError(err.message || 'Failed to load entry/exit records.');
    } finally {
      setLoading(false);
    }
  }, [movementFilter, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRecordEntry = async (e) => {
    e.preventDefault();
    if (!plateInput.trim()) return;
    setSubmitting(true);
    try {
      const gate = ACCESS_LOCATIONS.find((g) => g.id === gateId) || ACCESS_LOCATIONS[0];
      const res = await entryExitService.recordEntry({
        plateNumber: plateInput,
        gateId: gate.id,
        gateName: gate.name,
        lane: gate.lanes[0] || 'Lane 1',
      });
      if (res.access_decision === 'DENY') {
        warning(`Entry DENIED: ${res.access_reason}`);
      } else {
        success(
          `Entry recorded for ${res.plate_number}${
            res.slot_number ? ` · Allocated Bay ${res.slot_number}` : ''
          }`
        );
        setPlateInput('');
      }
      await loadData();
    } catch (err) {
      showError(err.message || 'Entry recording failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordExit = async (plate) => {
    setSubmitting(true);
    try {
      const res = await entryExitService.recordExit({
        plateNumber: plate,
        gateId: 'EXIT_GATE',
        gateName: 'Exit Gate',
      });
      success(
        `Exit recorded for ${res.plate_number} · Dwell: ${res.duration_minutes ?? 0}m${
          res.slot_number ? ` · Released Bay ${res.slot_number}` : ''
        }`
      );
      await loadData();
    } catch (err) {
      showError(err.message || 'Exit recording failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const openTimeline = async (plate) => {
    setTimelineState({ open: true, plate, data: null, loading: true });
    try {
      const data = await entryExitService.getVehicleTimeline(plate);
      setTimelineState({ open: true, plate, data, loading: false });
    } catch (err) {
      showError(err.message || 'Failed to retrieve timeline.');
      setTimelineState((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Entry & Exit Lifecycle"
          description="Transactional gate movements, active presence ledger, dwell duration computation, and parking slot release."
          actions={
            <Button variant="secondary" size="md" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          }
        />

        {/* Gate Movement Control */}
        <Panel className="p-4">
          <form onSubmit={handleRecordEntry} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <Input
                label="License Plate"
                placeholder="e.g. TS 09 AB 4821"
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value)}
                required
              />
            </div>
            <div className="md:col-span-4">
              <Select
                label="Gate Terminal"
                value={gateId}
                onChange={(e) => setGateId(e.target.value)}
                options={ACCESS_LOCATIONS.map((g) => ({ value: g.id, label: g.name }))}
              />
            </div>
            <div className="md:col-span-4 flex items-center gap-2">
              <Button type="submit" variant="primary" size="md" disabled={submitting} className="flex-1">
                <LogIn className="w-4 h-4" />
                Record Entry
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={submitting || !plateInput.trim()}
                onClick={() => handleRecordExit(plateInput)}
                className="flex-1"
              >
                <LogOut className="w-4 h-4" />
                Record Exit
              </Button>
            </div>
          </form>
        </Panel>

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading active presence & movement logs..." />
        ) : (
          <>
            {/* Active Vehicles Inside */}
            <Panel className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Vehicles Currently Inside ({activeInside.length})
                </h2>
              </div>
              <Table>
                <TableHeader>
                  <tr>
                    <TableHead>Plate</TableHead>
                    <TableHead>Driver / Class</TableHead>
                    <TableHead>Entry Gate</TableHead>
                    <TableHead>Parking Bay</TableHead>
                    <TableHead>Entered At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {activeInside.length === 0 ? (
                    <TableEmpty colSpan={6} message="No vehicles are currently inside the facility." />
                  ) : (
                    activeInside.map((vp) => (
                      <TableRow key={vp.id}>
                        <TableCell className="font-plate text-xs">{vp.plate_number}</TableCell>
                        <TableCell className="text-xs text-[#334155]">
                          {vp.driver_name} · {vp.category} ({vp.vehicle_type})
                        </TableCell>
                        <TableCell className="text-xs text-[#475569]">{vp.entry_gate}</TableCell>
                        <TableCell className="text-xs font-mono-num">
                          {vp.allocated_slot_number || 'Unassigned'}
                        </TableCell>
                        <TableCell className="text-xs text-[#64748B] font-mono-num">
                          {vp.entry_timestamp ? new Date(vp.entry_timestamp).toLocaleString() : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openTimeline(vp.normalized_plate)}
                            >
                              <History className="w-3.5 h-3.5" />
                              Timeline
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={submitting}
                              onClick={() => handleRecordExit(vp.plate_number)}
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              Exit
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Panel>

            {/* Historical Movement Ledger */}
            <Panel className="p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-[#0F766E]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">Movement History</h2>
                </div>
                <div className="w-40">
                  <Select
                    value={movementFilter}
                    onChange={(e) => setMovementFilter(e.target.value)}
                    options={[
                      { value: 'ALL', label: 'All Movements' },
                      { value: 'ENTRY', label: 'Entries Only' },
                      { value: 'EXIT', label: 'Exits Only' },
                    ]}
                  />
                </div>
              </div>

              <Table>
                <TableHeader>
                  <tr>
                    <TableHead>Plate</TableHead>
                    <TableHead>Movement</TableHead>
                    <TableHead>Decision</TableHead>
                    <TableHead>Gate / Lane</TableHead>
                    <TableHead>Bay</TableHead>
                    <TableHead>Dwell</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {events.length === 0 ? (
                    <TableEmpty colSpan={7} message="No entry or exit movements recorded yet." />
                  ) : (
                    events.map((ev) => (
                      <TableRow key={ev.id} onClick={() => openTimeline(ev.normalized_plate)}>
                        <TableCell className="font-plate text-xs">{ev.plate_number}</TableCell>
                        <TableCell>
                          <StatusBadge status={ev.movement_type} size="sm" />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={ev.access_decision} size="sm" />
                        </TableCell>
                        <TableCell className="text-xs text-[#475569]">
                          {ev.gate_name} ({ev.lane})
                        </TableCell>
                        <TableCell className="text-xs font-mono-num">{ev.slot_number || '—'}</TableCell>
                        <TableCell className="text-xs font-mono-num">
                          {ev.duration_minutes != null ? `${ev.duration_minutes}m` : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-[#64748B] font-mono-num">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Panel>
          </>
        )}

        <Modal
          isOpen={timelineState.open}
          onClose={() => setTimelineState({ open: false, plate: '', data: null, loading: false })}
          title={`Unified Timeline — ${timelineState.plate}`}
          size="lg"
        >
          {timelineState.loading ? (
            <LoadingState message="Loading timeline..." />
          ) : (
            <TimelineList items={timelineState.data?.timeline || []} />
          )}
        </Modal>
      </div>
    </AppLayout>
  );
};

export default EntryExitView;
