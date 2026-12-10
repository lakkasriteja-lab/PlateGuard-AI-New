import React, { useState, useEffect, useCallback } from 'react';
import { Lock, Save, Play, ShieldCheck, ShieldX, RefreshCw } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  Input,
  Select,
  StatusBadge,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import accessService, { ACCESS_LOCATIONS } from '../../services/access';
import { useToast } from '../../context/ToastContext';

export const AccessControl = () => {
  const { success, error: showError, warning } = useToast();

  const [policy, setPolicy] = useState(null);
  const [events, setEvents] = useState([]);
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const [evalPlate, setEvalPlate] = useState('');
  const [evalGate, setEvalGate] = useState('MAIN_GATE');
  const [evalResult, setEvalResult] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pol, evts] = await Promise.all([
        accessService.getPolicy(),
        accessService.getEvents({ decision: decisionFilter, limit: 100 }),
      ]);
      setPolicy(pol);
      setEvents(Array.isArray(evts) ? evts : []);
    } catch (err) {
      showError(err.message || 'Failed to load access control data.');
    } finally {
      setLoading(false);
    }
  }, [decisionFilter, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!policy) return;
    setSavingPolicy(true);
    try {
      const updated = await accessService.updatePolicy({
        name: policy.name,
        allow_whitelist: policy.allow_whitelist,
        allow_registered: policy.allow_registered,
        allow_visitors: policy.allow_visitors,
        block_blacklist: policy.block_blacklist,
        block_suspended: policy.block_suspended,
        after_hours_restriction: policy.after_hours_restriction,
        start_hour: Number(policy.start_hour),
        end_hour: Number(policy.end_hour),
        repeated_denial_threshold: Number(policy.repeated_denial_threshold || 3),
        repeated_denial_window_minutes: Number(policy.repeated_denial_window_minutes || 30),
        is_active: policy.is_active,
      });
      setPolicy(updated);
      success('Access policy updated and audited.');
    } catch (err) {
      showError(err.message || 'Failed to update access policy.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!evalPlate.trim()) {
      showError('Enter a license plate to evaluate.');
      return;
    }
    setEvaluating(true);
    try {
      const res = await accessService.evaluateAccess({
        plateNumber: evalPlate,
        gateId: evalGate,
      });
      setEvalResult(res);
      if (res.decision === 'ALLOW') {
        success(`ALLOW: ${res.reason_message}`);
      } else {
        warning(`DENY (${res.reason_code}): ${res.reason_message}`);
      }
      loadData();
    } catch (err) {
      showError(err.message || 'Failed to evaluate access.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Access Policies & Decision Engine"
          description="12-step IEEE vehicle-centric decision evaluation, repeated-denial thresholds, after-hours rules, and audit trail."
          actions={
            <Button variant="secondary" size="md" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          }
        />

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading access policies..." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Policy Configuration */}
            <Panel className="lg:col-span-7 p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0F766E]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">Organization Perimeter Policy</h2>
                </div>
                <StatusBadge status={policy?.is_active ? 'ACTIVE' : 'INACTIVE'} size="sm" />
              </div>

              {policy && (
                <form onSubmit={handleSavePolicy} className="flex flex-col gap-3.5">
                  <Input
                    label="Policy Name"
                    value={policy.name || ''}
                    onChange={(e) => setPolicy({ ...policy, name: e.target.value })}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {[
                      ['is_active', 'Policy Active'],
                      ['allow_whitelist', 'Allow Whitelisted Vehicles'],
                      ['allow_registered', 'Allow Registered Vehicles'],
                      ['allow_visitors', 'Allow Registered Visitors'],
                      ['block_blacklist', 'Block Watchlist / Blacklist'],
                      ['block_suspended', 'Block Suspended Vehicles'],
                      ['after_hours_restriction', 'Enforce Operating Hours'],
                    ].map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 p-2.5 rounded-md border border-[#E2E6EC] bg-[#F8FAFC] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(policy[key])}
                          onChange={(e) => setPolicy({ ...policy, [key]: e.target.checked })}
                          className="rounded border-[#CBD5E1] text-[#0F766E] focus:ring-[#0F766E]"
                        />
                        <span className="font-medium text-[#334155]">{label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Input
                      label="Start Hour (0-23)"
                      type="number"
                      min={0}
                      max={23}
                      value={policy.start_hour ?? 6}
                      onChange={(e) => setPolicy({ ...policy, start_hour: e.target.value })}
                    />
                    <Input
                      label="End Hour (0-23)"
                      type="number"
                      min={0}
                      max={23}
                      value={policy.end_hour ?? 22}
                      onChange={(e) => setPolicy({ ...policy, end_hour: e.target.value })}
                    />
                    <Input
                      label="Denial Threshold"
                      type="number"
                      min={2}
                      max={20}
                      value={policy.repeated_denial_threshold ?? 3}
                      onChange={(e) => setPolicy({ ...policy, repeated_denial_threshold: e.target.value })}
                    />
                    <Input
                      label="Window (mins)"
                      type="number"
                      min={1}
                      max={1440}
                      value={policy.repeated_denial_window_minutes ?? 30}
                      onChange={(e) =>
                        setPolicy({ ...policy, repeated_denial_window_minutes: e.target.value })
                      }
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button type="submit" variant="primary" size="md" disabled={savingPolicy}>
                      <Save className="w-3.5 h-3.5" />
                      {savingPolicy ? 'Saving...' : 'Save Policy'}
                    </Button>
                  </div>
                </form>
              )}
            </Panel>

            {/* Live Policy Evaluator */}
            <Panel className="lg:col-span-5 p-4 flex flex-col gap-3.5">
              <div className="border-b border-[#F1F5F9] pb-2.5">
                <h2 className="text-sm font-semibold text-[#0F172A]">Gate Access Evaluation Test</h2>
                <p className="text-xs text-[#64748B]">
                  Executes the backend 12-step decision engine and writes a real audit event.
                </p>
              </div>

              <form onSubmit={handleEvaluate} className="flex flex-col gap-3">
                <Input
                  label="License Plate"
                  placeholder="e.g. TS 09 AB 4821"
                  value={evalPlate}
                  onChange={(e) => setEvalPlate(e.target.value)}
                  required
                />
                <Select
                  label="Gate Context"
                  value={evalGate}
                  onChange={(e) => setEvalGate(e.target.value)}
                  options={ACCESS_LOCATIONS.map((g) => ({ value: g.id, label: g.name }))}
                />
                <Button type="submit" variant="primary" size="md" disabled={evaluating}>
                  <Play className="w-3.5 h-3.5" />
                  {evaluating ? 'Evaluating...' : 'Evaluate Access'}
                </Button>
              </form>

              {evalResult && (
                <div
                  className={`p-3.5 rounded-md border text-xs flex flex-col gap-1.5 ${
                    evalResult.decision === 'ALLOW'
                      ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                      : 'bg-[#FEF2F2] border-[#FECACA]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      {evalResult.decision === 'ALLOW' ? (
                        <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                      ) : (
                        <ShieldX className="w-4 h-4 text-[#B91C1C]" />
                      )}
                      {evalResult.decision} · {evalResult.reason_code}
                    </span>
                    <StatusBadge status={evalResult.decision} size="sm" />
                  </div>
                  <p className="text-[#334155]">{evalResult.reason_message}</p>
                </div>
              )}
            </Panel>
          </div>
        )}

        {/* Access Decisions History */}
        <Panel className="p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A]">Access Decision Ledger</h2>
            <div className="w-40">
              <Select
                value={decisionFilter}
                onChange={(e) => setDecisionFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Decisions' },
                  { value: 'ALLOW', label: 'ALLOW' },
                  { value: 'DENY', label: 'DENY' },
                ]}
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <tr>
                <TableHead>Plate</TableHead>
                <TableHead>Decision</TableHead>
                <TableHead>Reason Code</TableHead>
                <TableHead>Explanation</TableHead>
                <TableHead>Gate</TableHead>
                <TableHead>Timestamp</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {events.length === 0 ? (
                <TableEmpty colSpan={6} message="No access decisions logged yet." />
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-plate text-xs">{ev.plate_number}</TableCell>
                    <TableCell>
                      <StatusBadge status={ev.decision} size="sm" />
                    </TableCell>
                    <TableCell className="text-xs font-mono-num text-[#334155]">{ev.reason_code}</TableCell>
                    <TableCell className="text-xs text-[#475569] max-w-md truncate">
                      {ev.reason_message}
                    </TableCell>
                    <TableCell className="text-xs text-[#475569]">{ev.gate_id}</TableCell>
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

export default AccessControl;
