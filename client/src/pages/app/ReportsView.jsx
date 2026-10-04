import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Filter,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  ArrowUpDown,
  X,
  FileText,
  Clock,
  User,
  Activity,
  Layers,
  RefreshCw,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import auditService from '../../services/audit';
import entryExitService from '../../services/entryExit';

export const ReportsView = () => {
  const { currentOrg, currentUser } = useAuth();
  const { success, warning, error: toastError, info } = useToast();
  const orgId = currentOrg?.id || 'org_nexus_01';

  const [activeTab, setActiveTab] = useState('AUDIT'); // 'AUDIT' | 'MOVEMENTS'
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [timeRangeFilter, setTimeRangeFilter] = useState('TODAY');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [auditLogs, setAuditLogs] = useState([]);
  const [movementLogs, setMovementLogs] = useState([]);
  const [auditSummary, setAuditSummary] = useState(null);

  const loadReportData = useCallback(async () => {
    setLoading(true);
    try {
      const [logsData, movementsData, reportData] = await Promise.all([
        auditService.getAuditEvents(orgId, {
          action: actionFilter,
          timeRange: timeRangeFilter,
          search: searchTerm,
        }),
        entryExitService.getEntryExitEvents(orgId, {
          dateRange: timeRangeFilter,
          search: searchTerm,
        }),
        auditService.generateAuditReport(orgId, timeRangeFilter),
      ]);

      setAuditLogs(logsData);
      setMovementLogs(movementsData);
      setAuditSummary(reportData.summary);
    } catch (err) {
      console.error('[ReportsView] Error loading audit reports:', err);
      toastError('Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [orgId, actionFilter, timeRangeFilter, searchTerm, toastError]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  // Real RFC-4180 CSV Download Handler
  const handleExportCSV = async () => {
    try {
      const recordsToExport = activeTab === 'AUDIT' ? auditLogs : movementLogs;
      if (recordsToExport.length === 0) {
        toastError('No records available to export for selected filter.');
        return;
      }

      let csvContent = '';
      if (activeTab === 'AUDIT') {
        csvContent = await auditService.exportAuditData(recordsToExport, currentOrg?.name || 'PlateGuard');
      } else {
        const headers = ['Event ID', 'Timestamp (ISO)', 'Plate Number', 'Gate', 'Direction', 'Source', 'Duration Minutes'];
        const escapeField = (f) => `"${String(f ?? '').replace(/"/g, '""')}"`;
        const rows = recordsToExport.map((m) => [
          escapeField(m.eventId),
          escapeField(m.timestamp),
          escapeField(m.normalizedPlate || m.plateNumber),
          escapeField(m.gateName || m.gateId),
          escapeField(m.direction || m.eventType),
          escapeField(m.source),
          escapeField(m.durationMinutes || 0),
        ]);
        csvContent = [headers.map(escapeField).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
      }

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `PlateGuard_${activeTab}_Audit_${(currentOrg?.name || 'Org').replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      success(`Exported ${recordsToExport.length} ${activeTab.toLowerCase()} records to CSV successfully!`);
    } catch (err) {
      toastError(err.message || 'Failed to export CSV data.');
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-12">
        {/* =========================================================
            HEADER & ACTIONS
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-[#20D9FF]">
                {currentOrg?.name || 'PlateGuard Organization'}
              </span>
              <span className="text-xs text-[#64748B]">•</span>
              <span className="text-xs text-[#94A3B8]">Compliance & Audit Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight flex items-center gap-3">
              <FileSpreadsheet className="w-7 h-7 text-[#20D9FF]" />
              <span>Automated Audit & Compliance Reports</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsPrintModalOpen(true)}
              className="font-semibold"
            >
              <Printer className="w-4 h-4 text-[#20D9FF]" />
              <span>Print Summary</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCSV}
              className="shadow-xl shadow-[#146CFF]/30 font-semibold"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* =========================================================
            AUDIT SUMMARY KPI RIBBON
        ========================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard className="p-4 border-white/10 text-left">
            <span className="text-[11px] font-semibold text-[#94A3B8] block mb-1">Total Audit Actions</span>
            <div className="text-2xl font-extrabold font-mono text-white">
              {auditSummary?.totalActions ?? 0}
            </div>
            <span className="text-[10px] text-[#20D9FF] font-medium">Logged in period</span>
          </GlassCard>

          <GlassCard className="p-4 border-white/10 text-left">
            <span className="text-[11px] font-semibold text-[#94A3B8] block mb-1">Alert Acknowledgments</span>
            <div className="text-2xl font-extrabold font-mono text-amber-400">
              {auditSummary?.acknowledgments ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Operator responses</span>
          </GlassCard>

          <GlassCard className="p-4 border-white/10 text-left">
            <span className="text-[11px] font-semibold text-[#94A3B8] block mb-1">Closed Resolutions</span>
            <div className="text-2xl font-extrabold font-mono text-emerald-400">
              {auditSummary?.resolutions ?? 0}
            </div>
            <span className="text-[10px] text-emerald-400 font-medium">Incidents cleared</span>
          </GlassCard>

          <GlassCard className="p-4 border-white/10 text-left">
            <span className="text-[11px] font-semibold text-[#94A3B8] block mb-1">Manual Security Flags</span>
            <div className="text-2xl font-extrabold font-mono text-purple-400">
              {auditSummary?.manualFlags ?? 0}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Staff escalated</span>
          </GlassCard>
        </div>

        {/* =========================================================
            TABS & FILTERS TOOLBAR
        ========================================================== */}
        <GlassCard className="p-4 border-white/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* View Switcher Tabs */}
            <div className="flex items-center bg-[#07152B] p-1 rounded-xl border border-white/10 w-max">
              <button
                onClick={() => setActiveTab('AUDIT')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'AUDIT'
                    ? 'bg-[#146CFF] text-white shadow-md'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Operator Audit Trail ({auditLogs.length})
              </button>
              <button
                onClick={() => setActiveTab('MOVEMENTS')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'MOVEMENTS'
                    ? 'bg-[#146CFF] text-white shadow-md'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Gate Movement History ({movementLogs.length})
              </button>
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]" />
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder-[#64748B] focus:outline-none focus:border-[#20D9FF]"
                />
              </div>

              {/* Time Range */}
              <select
                value={timeRangeFilter}
                onChange={(e) => setTimeRangeFilter(e.target.value)}
                className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
              >
                <option value="TODAY">Today</option>
                <option value="YESTERDAY">Yesterday</option>
                <option value="LAST_7_DAYS">Last 7 Days</option>
                <option value="LAST_30_DAYS">Last 30 Days</option>
                <option value="ALL">All Time</option>
              </select>

              {activeTab === 'AUDIT' && (
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="bg-[#07152B] border border-white/10 text-xs rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-[#20D9FF]"
                >
                  <option value="ALL">All Audit Actions</option>
                  <option value="SECURITY_EVENT_ACKNOWLEDGED">Acknowledged</option>
                  <option value="ALERT_INVESTIGATED">Investigated</option>
                  <option value="ALERT_RESOLVED">Resolved</option>
                  <option value="ALERT_DISMISSED">Dismissed</option>
                  <option value="ALERT_ESCALATED">Escalated</option>
                  <option value="SECURITY_CONFIG_UPDATED">Config Updated</option>
                </select>
              )}
            </div>
          </div>
        </GlassCard>

        {/* =========================================================
            DATA TABLE
        ========================================================== */}
        <GlassCard className="p-6 border-white/10 overflow-hidden">
          {loading ? (
            <div className="py-16">
              <LoadingState message="Loading compliance audit records..." />
            </div>
          ) : activeTab === 'AUDIT' ? (
            /* Operator Audit Trail Table */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#64748B]">
                    <th className="pb-3 font-semibold">Audit ID</th>
                    <th className="pb-3 font-semibold">Action Taken</th>
                    <th className="pb-3 font-semibold">Operator / User</th>
                    <th className="pb-3 font-semibold">Target Event</th>
                    <th className="pb-3 font-semibold">Details & Notes</th>
                    <th className="pb-3 font-semibold text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-[#64748B]">
                        No audit trail records found for selected period.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.auditId} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 font-mono text-[#20D9FF] font-semibold">{log.auditId}</td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 border border-white/10 text-white">
                            {log.action?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-[#CBD5E1]">
                          <div>{log.userName}</div>
                          <div className="text-[10px] text-[#64748B]">{log.userRole}</div>
                        </td>
                        <td className="py-3 font-mono text-[#94A3B8]">{log.targetEventId || '—'}</td>
                        <td className="py-3 text-[#94A3B8] max-w-xs truncate">{log.details}</td>
                        <td className="py-3 text-right font-mono text-[#94A3B8]">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Movement Logs Table */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#64748B]">
                    <th className="pb-3 font-semibold">Event ID</th>
                    <th className="pb-3 font-semibold">License Plate</th>
                    <th className="pb-3 font-semibold">Gate Terminal</th>
                    <th className="pb-3 font-semibold">Movement</th>
                    <th className="pb-3 font-semibold">Stay Duration</th>
                    <th className="pb-3 font-semibold text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {movementLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-[#64748B]">
                        No gate movement records found for selected period.
                      </td>
                    </tr>
                  ) : (
                    movementLogs.map((m) => (
                      <tr key={m.eventId} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 font-mono text-[#20D9FF]">{m.eventId}</td>
                        <td className="py-3 font-mono font-bold text-white">{m.normalizedPlate}</td>
                        <td className="py-3 text-[#CBD5E1]">{m.gateName || m.gateId}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              m.eventType === 'ENTRY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}
                          >
                            {m.eventType || m.direction}
                          </span>
                        </td>
                        <td className="py-3 text-[#94A3B8]">
                          {m.metadata?.totalDurationFormatted || (m.durationMinutes ? `${m.durationMinutes}m` : '—')}
                        </td>
                        <td className="py-3 text-right font-mono text-[#94A3B8]">
                          {m.timestamp ? new Date(m.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        {/* =========================================================
            PRINT PREVIEW MODAL
        ========================================================== */}
        {isPrintModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#0D1D36] border border-[#20D9FF]/40 rounded-3xl p-8 max-w-2xl w-full shadow-2xl relative text-left">
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="border-b border-white/10 pb-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-[#20D9FF]" />
                    <h3 className="text-lg font-bold text-white">PlateGuard AI Official Audit Certificate</h3>
                  </div>
                  <span className="text-xs font-mono text-[#94A3B8]">
                    Generated: {new Date().toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Tenant: <span className="text-white font-semibold">{currentOrg?.name}</span> • Period: {timeRangeFilter}
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#07152B] border border-white/10 text-center">
                  <div>
                    <span className="text-[#94A3B8] block text-[10px]">Total Actions</span>
                    <span className="text-lg font-bold text-white font-mono">{auditSummary?.totalActions ?? 0}</span>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block text-[10px]">Resolved Incidents</span>
                    <span className="text-lg font-bold text-emerald-400 font-mono">{auditSummary?.resolutions ?? 0}</span>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block text-[10px]">Movements Logged</span>
                    <span className="text-lg font-bold text-[#20D9FF] font-mono">{movementLogs.length}</span>
                  </div>
                </div>

                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  This report certifies that all recorded operator actions, security rule evaluations, and vehicle barrier movements have been authenticated against PlateGuard AI zero-trust audit partitions.
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-end gap-3">
                <Button variant="ghost" size="sm" onClick={() => setIsPrintModalOpen(false)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => window.print()}
                  className="font-semibold"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Audit Document
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ReportsView;
