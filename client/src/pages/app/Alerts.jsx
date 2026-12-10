import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldAlert, RefreshCw, Check, CheckCircle2, XCircle, Search } from 'lucide-react';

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
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui';
import securityService, { ALERT_SEVERITIES } from '../../services/security';
import { useToast } from '../../context/ToastContext';

export const Alerts = () => {
  const { success, error: showError } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [selectedAlert, setSelectedAlert] = useState(null);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, met] = await Promise.all([
        securityService.getAlerts({ status: statusFilter, severity: severityFilter, limit: 200 }),
        securityService.getAlertMetrics(),
      ]);
      setAlerts(Array.isArray(rows) ? rows : []);
      setMetrics(met);
    } catch (err) {
      showError(err.message || 'Failed to load security alerts.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return alerts;
    return alerts.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.plate_number || '').toLowerCase().includes(q) ||
        (a.event_type || '').toLowerCase().includes(q)
    );
  }, [alerts, search]);

  const handleTransition = async (alertId, nextStatus, customNotes = null) => {
    setUpdating(true);
    try {
      const updated = await securityService.updateAlertStatus(alertId, {
        status: nextStatus,
        investigationNotes: customNotes ?? notes ?? null,
      });
      success(`Alert updated to ${updated.status}`);
      if (selectedAlert?.id === alertId) {
        setSelectedAlert(updated);
      }
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to update alert status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Security Alerts & Triage"
          description="Duplicate-merged security alerts for unknown vehicles, watchlists, repeated denials, camera degradation, and queue overflows."
          actions={
            <Button variant="secondary" size="md" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          }
        />

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <MetricCard title="Total Alerts" value={metrics?.totalAlerts ?? 0} accent="neutral" />
          <MetricCard title="Open / Active" value={metrics?.openAlerts ?? 0} accent="warning" />
          <MetricCard title="Critical Open" value={metrics?.criticalAlerts ?? 0} accent="danger" />
          <MetricCard title="High Open" value={metrics?.highAlerts ?? 0} accent="warning" />
          <MetricCard title="Today" value={metrics?.alertsToday ?? 0} accent="teal" />
        </div>

        <Panel className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            placeholder="Search plate, event type, or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={Search}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Alert Statuses' },
              { value: 'NEW', label: 'New' },
              { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'DISMISSED', label: 'Dismissed' },
            ]}
          />
          <Select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Severities' },
              ...ALERT_SEVERITIES.map((s) => ({ value: s, label: s })),
            ]}
          />
        </Panel>

        {loading ? (
          <LoadingState skeletonRows={5} message="Loading security alerts..." />
        ) : filteredAlerts.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No Security Alerts"
            description="No security alerts match your current filters."
          />
        ) : (
          <Panel className="overflow-hidden">
            <Table containerClassName="border-0 rounded-none">
              <TableHeader>
                <tr>
                  <TableHead>Severity</TableHead>
                  <TableHead>Type & Title</TableHead>
                  <TableHead>Vehicle / Camera</TableHead>
                  <TableHead>Occurrences</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Triage</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredAlerts.map((a) => (
                  <TableRow
                    key={a.id}
                    onClick={() => {
                      setSelectedAlert(a);
                      setNotes(a.investigation_notes || '');
                    }}
                  >
                    <TableCell>
                      <StatusBadge status={a.severity} size="sm" />
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold text-[#0F172A]">{a.title}</div>
                      <div className="text-[11px] font-mono-num text-[#64748B]">{a.event_type}</div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-plate">{a.plate_number || '—'}</span>
                      {a.camera_id && (
                        <span className="block text-[11px] text-[#64748B] font-mono-num">
                          Cam: {a.camera_id}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">{a.occurrence_count || 1}x</TableCell>
                    <TableCell>
                      <StatusBadge status={a.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-xs text-[#64748B] font-mono-num">
                      {a.created_at ? new Date(a.created_at).toLocaleString() : '—'}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        {(a.status === 'NEW' || a.status === 'OPEN') && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={updating}
                            onClick={() => handleTransition(a.id, 'ACKNOWLEDGED')}
                          >
                            <Check className="w-3 h-3" />
                            Ack
                          </Button>
                        )}
                        {a.status !== 'RESOLVED' && a.status !== 'DISMISSED' && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={updating}
                              onClick={() => handleTransition(a.id, 'RESOLVED')}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Resolve
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={updating}
                              onClick={() => handleTransition(a.id, 'DISMISSED')}
                            >
                              <XCircle className="w-3 h-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}

        <Modal
          isOpen={Boolean(selectedAlert)}
          onClose={() => setSelectedAlert(null)}
          title={selectedAlert?.title || 'Alert Detail'}
          subtitle={`${selectedAlert?.event_type || ''} · Occurrences: ${selectedAlert?.occurrence_count || 1}`}
          size="md"
          footer={
            selectedAlert && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={updating}
                  onClick={() => handleTransition(selectedAlert.id, 'ACKNOWLEDGED', notes)}
                >
                  Acknowledge
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={updating}
                  onClick={() => handleTransition(selectedAlert.id, 'DISMISSED', notes)}
                >
                  Dismiss
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={updating}
                  onClick={() => handleTransition(selectedAlert.id, 'RESOLVED', notes)}
                >
                  Resolve
                </Button>
              </>
            )
          }
        >
          {selectedAlert && (
            <div className="flex flex-col gap-3 text-xs">
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedAlert.severity} size="sm" />
                <StatusBadge status={selectedAlert.status} size="sm" />
              </div>
              <p className="text-sm text-[#334155] leading-relaxed">{selectedAlert.description}</p>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-md bg-[#F8FAFC] border border-[#E2E6EC]">
                <div>
                  <span className="text-[#64748B]">Plate:</span>{' '}
                  <span className="font-plate">{selectedAlert.plate_number || '—'}</span>
                </div>
                <div>
                  <span className="text-[#64748B]">Gate:</span> {selectedAlert.gate_id || '—'}
                </div>
                <div>
                  <span className="text-[#64748B]">Camera:</span> {selectedAlert.camera_id || '—'}
                </div>
                <div>
                  <span className="text-[#64748B]">Last Seen:</span>{' '}
                  {selectedAlert.last_seen_at ? new Date(selectedAlert.last_seen_at).toLocaleString() : '—'}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#334155] block mb-1">
                  Investigation Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Document operator action or verification details..."
                  className="w-full rounded-md border border-[#CBD5E1] p-2.5 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AppLayout>
  );
};

export default Alerts;
