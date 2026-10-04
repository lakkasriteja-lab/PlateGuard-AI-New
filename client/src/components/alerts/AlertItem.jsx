import React from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle, Clock, MapPin } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import StatusBadge from '../ui/StatusBadge';
import Button from '../ui/Button';

/**
 * AlertItem Component
 * Renders an interactive security incident card.
 */
export const AlertItem = ({
  alert,
  onAcknowledge,
}) => {
  const isResolved = alert.resolved;

  return (
    <GlassCard
      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left transition-all ${
        alert.severity === 'CRITICAL'
          ? 'border-rose-500/40 bg-[#2D0F16]/40'
          : 'border-amber-500/40 bg-[#2E1D09]/40'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`p-2.5 rounded-xl border flex items-center justify-center shrink-0 ${
            alert.severity === 'CRITICAL'
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
              : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
          }`}
        >
          {alert.severity === 'CRITICAL' ? (
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-plate text-sm font-bold text-white px-2 py-0.5 rounded bg-black/40 border border-white/20">
              {alert.plateNumber}
            </span>
            <StatusBadge status={alert.classification || 'BLACKLIST'} size="sm" />
            <span className="text-xs font-semibold text-rose-400">
              {alert.title}
            </span>
          </div>

          <p className="text-xs text-[#94A3B8] mt-0.5">{alert.description}</p>

          <div className="flex items-center gap-4 text-[11px] text-[#64748B] mt-1">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#20D9FF]" />
              {alert.timestamp}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#20D9FF]" />
              {alert.gate || 'Gate Alpha'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center">
        {isResolved ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle className="w-3.5 h-3.5" /> Resolved
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAcknowledge && onAcknowledge(alert.id)}
            className="text-xs font-semibold"
          >
            Acknowledge Incident
          </Button>
        )}
      </div>
    </GlassCard>
  );
};

export default AlertItem;
