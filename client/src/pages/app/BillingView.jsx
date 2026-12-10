import React, { useState, useEffect, useCallback } from 'react';
import { Receipt, RefreshCw, LogOut } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  StatusBadge,
  EmptyState,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import entryExitService from '../../services/entryExit';
import parkingService from '../../services/parking';
import { useToast } from '../../context/ToastContext';

export const BillingView = () => {
  const { success, error: showError } = useToast();

  const [activeInside, setActiveInside] = useState([]);
  const [tariffs, setTariffs] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settlingPlate, setSettlingPlate] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [insideRows, tariffRows, eventRows] = await Promise.all([
        entryExitService.getActiveVehicles(100, 0),
        parkingService.getTariffs(),
        parkingService.getEvents(50, 0),
      ]);
      setActiveInside(Array.isArray(insideRows) ? insideRows : []);
      setTariffs(Array.isArray(tariffRows) ? tariffRows : []);
      setEvents(Array.isArray(eventRows) ? eventRows : []);
    } catch (err) {
      showError(err.message || 'Failed to load billing data.');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCheckout = async (vp) => {
    setSettlingPlate(vp.plate_number);
    try {
      const res = await entryExitService.recordExit({
        plateNumber: vp.plate_number,
        gateId: 'EXIT_GATE',
        gateName: 'Settlement Exit Gate',
      });
      success(`Checkout completed for ${res.plate_number} · Dwell ${res.duration_minutes ?? 0}m`);
      await loadData();
    } catch (err) {
      showError(err.message || 'Checkout failed.');
    } finally {
      setSettlingPlate('');
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Tariffs & Exit Settlement"
          description="Configured organization parking tariffs, active sessions, and database-calculated exit fee logs."
          actions={
            <Button variant="secondary" size="md" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          }
        />

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading tariffs and sessions..." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Active Sessions */}
            <Panel className="lg:col-span-7 p-4 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Active Parked Sessions ({activeInside.length})
              </h2>
              {activeInside.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="No Active Sessions"
                  description="Vehicles currently inside with allocated bays will appear here for checkout and fee calculation."
                  className="border-0 my-0 py-6"
                />
              ) : (
                <Table>
                  <TableHeader>
                    <tr>
                      <TableHead>Plate</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Bay</TableHead>
                      <TableHead>Entered</TableHead>
                      <TableHead className="text-right">Checkout</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {activeInside.map((vp) => (
                      <TableRow key={vp.id}>
                        <TableCell className="font-plate text-xs">{vp.plate_number}</TableCell>
                        <TableCell className="text-xs">{vp.vehicle_type}</TableCell>
                        <TableCell className="text-xs font-mono-num">{vp.allocated_slot_number || '—'}</TableCell>
                        <TableCell className="text-xs text-[#64748B] font-mono-num">
                          {vp.entry_timestamp ? new Date(vp.entry_timestamp).toLocaleTimeString() : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={settlingPlate === vp.plate_number}
                            onClick={() => handleCheckout(vp)}
                          >
                            <LogOut className="w-3 h-3" />
                            Exit & Settle
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>

            {/* Configured Tariffs */}
            <Panel className="lg:col-span-5 p-4 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">Configured Tariffs</h2>
              {tariffs.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No tariffs configured yet. Configure vehicle tariffs in System Settings.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {tariffs.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-md bg-[#F8FAFC] border border-[#E2E6EC] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#0F172A]">{t.vehicle_type}</span>
                        <span className="block text-[#64748B]">
                          Base {t.base_hours}h · Grace {t.grace_period_mins}m
                        </span>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="font-semibold text-[#0F172A]">₹{t.base_fee}</div>
                        <div className="text-[#64748B]">+₹{t.hourly_rate}/hr</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        )}

        {/* Settlement History */}
        <Panel className="p-4 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-[#0F172A]">Parking Assignment & Release Ledger</h2>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Plate</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Time</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {events.length === 0 ? (
                <TableEmpty colSpan={6} message="No parking billing events recorded yet." />
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-plate text-xs">{ev.normalized_plate}</TableCell>
                    <TableCell>
                      <StatusBadge status={ev.event_type} size="sm" />
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">
                      {ev.duration_minutes ? `${ev.duration_minutes}m` : '—'}
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">
                      ₹{Number(ev.fee_amount || 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-xs text-[#475569] max-w-md truncate">{ev.notes}</TableCell>
                    <TableCell className="text-xs text-[#64748B] font-mono-num">
                      {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>
      </div>
    </AppLayout>
  );
};

export default BillingView;
