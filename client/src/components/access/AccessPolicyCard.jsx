import React from 'react';
import { ShieldCheck, ShieldAlert, Clock, Lock } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import StatusBadge from '../ui/StatusBadge';

/**
 * AccessPolicyCard Component
 * Displays an access control rule, lane authorization, and schedule.
 */
export const AccessPolicyCard = ({
  name,
  description,
  classification,
  barrierAction = 'AUTO_RAISE',
  schedule = '24/7 Unrestricted',
  isActive = true,
}) => {
  return (
    <GlassCard className="p-5 flex flex-col justify-between gap-3 text-left">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#146CFF]/15 border border-[#20D9FF]/30 text-[#20D9FF]">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#F8FAFC]">{name}</h4>
            <p className="text-xs text-[#94A3B8]">{description}</p>
          </div>
        </div>
        <StatusBadge status={classification} />
      </div>

      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/5 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#20D9FF]" />
          <span>{schedule}</span>
        </div>
        <div className="flex items-center gap-1.5 justify-end">
          {barrierAction === 'AUTO_RAISE' ? (
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Barrier Auto-Raise
            </span>
          ) : (
            <span className="text-rose-400 font-medium flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Alarm & Lockout
            </span>
          )}
        </div>
      </div>
    </GlassCard>
  );
};

export default AccessPolicyCard;
