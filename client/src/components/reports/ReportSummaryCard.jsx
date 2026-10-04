import React from 'react';
import { FileSpreadsheet, Download, Printer } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';

/**
 * ReportSummaryCard Component
 * Renders an executive report summary container with 1-click export actions.
 */
export const ReportSummaryCard = ({
  title,
  period,
  totalScans = 0,
  totalViolations = 0,
  totalRevenue = 0,
  onExportCsv,
  onPrint,
}) => {
  return (
    <GlassCard className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
      <div className="flex items-start gap-3.5">
        <div className="p-3 rounded-xl bg-[#146CFF]/15 border border-[#20D9FF]/30 text-[#20D9FF]">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-bold text-[#F8FAFC]">{title}</h4>
          <span className="text-xs text-[#94A3B8]">Audit Period: {period}</span>
          <div className="flex items-center gap-4 text-xs font-semibold text-[#F8FAFC] mt-2">
            <span>Scans: <span className="text-[#20D9FF]">{totalScans.toLocaleString()}</span></span>
            <span>Alerts: <span className="text-rose-400">{totalViolations}</span></span>
            <span>Revenue: <span className="text-emerald-400">₹{totalRevenue.toLocaleString('en-IN')}</span></span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center">
        {onExportCsv && (
          <Button size="sm" variant="outline" onClick={onExportCsv} className="text-xs">
            <Download className="w-3.5 h-3.5" /> CSV
          </Button>
        )}
        {onPrint && (
          <Button size="sm" variant="secondary" onClick={onPrint} className="text-xs">
            <Printer className="w-3.5 h-3.5" /> Print
          </Button>
        )}
      </div>
    </GlassCard>
  );
};

export default ReportSummaryCard;
