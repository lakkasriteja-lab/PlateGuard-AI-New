import React, { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet, Download, RefreshCw } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  MetricCard,
  Button,
  Select,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import reportsService from '../../services/reports';
import { useToast } from '../../context/ToastContext';

export const ReportsView = () => {
  const { success, error: showError } = useToast();

  const [category, setCategory] = useState('ALL');
  const [exportType, setExportType] = useState('AUDIT_LOGS');
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumData, logRows] = await Promise.all([
        reportsService.getTelemetrySummary(),
        reportsService.getAuditLogs({ category, limit: 150 }),
      ]);
      setSummary(sumData);
      setLogs(Array.isArray(logRows) ? logRows : []);
    } catch (err) {
      showError(err.message || 'Failed to load audit reports.');
    } finally {
      setLoading(false);
    }
  }, [category, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blobData = await reportsService.exportCsv({ report_type: exportType });
      const blob = new Blob([blobData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `plateguard_${exportType.toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      success(`Exported ${exportType} CSV.`);
    } catch (err) {
      showError(err.message || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Audit Trail & Compliance Reports"
          description="Organization-scoped immutable operator/access audit logs and server-generated RFC-4180 CSV exports."
          actions={
            <>
              <div className="w-40">
                <Select
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value)}
                  options={[
                    { value: 'AUDIT_LOGS', label: 'Audit Logs CSV' },
                    { value: 'MOVEMENTS', label: 'Movements CSV' },
                    { value: 'ALERTS', label: 'Alerts CSV' },
                  ]}
                />
              </div>
              <Button variant="primary" size="md" onClick={handleExportCsv} disabled={exporting}>
                <Download className="w-3.5 h-3.5" />
                {exporting ? 'Exporting...' : 'Export CSV'}
              </Button>
              <Button variant="secondary" size="md" onClick={loadData}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <MetricCard title="Registered Vehicles" value={summary?.totalVehiclesRegistered ?? 0} accent="teal" />
          <MetricCard title="Movements Logged" value={summary?.totalMovementsRecorded ?? 0} accent="neutral" />
          <MetricCard title="Security Alerts" value={summary?.totalSecurityAlerts ?? 0} accent="warning" />
          <MetricCard title="Audit Events" value={summary?.totalAuditEvents ?? 0} icon={FileSpreadsheet} accent="neutral" />
        </div>

        <Panel className="p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A]">Audit Events</h2>
            <div className="w-48">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Categories' },
                  { value: 'ACCESS_CONTROL', label: 'Access Control' },
                  { value: 'SECURITY_OPERATIONS', label: 'Security Operations' },
                  { value: 'MOVEMENT_LIFECYCLE', label: 'Movement Lifecycle' },
                  { value: 'ORGANIZATION_SETTINGS', label: 'Organization Settings' },
                  { value: 'USER_MANAGEMENT', label: 'User Management' },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <LoadingState skeletonRows={5} message="Loading audit log..." />
          ) : (
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Action</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Operator</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Timestamp</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableEmpty colSpan={5} message="No audit events recorded yet." />
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs font-mono-num font-semibold text-[#0F172A]">
                        {log.action}
                      </TableCell>
                      <TableCell className="text-xs text-[#475569]">{log.category}</TableCell>
                      <TableCell className="text-xs text-[#334155]">{log.operator_name}</TableCell>
                      <TableCell className="text-xs text-[#475569] max-w-md truncate">{log.details}</TableCell>
                      <TableCell className="text-xs text-[#64748B] font-mono-num">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>
    </AppLayout>
  );
};

export default ReportsView;
