import React from 'react';
import { ShieldCheck } from 'lucide-react';
import GlassCard from './GlassCard';

/**
 * Reusable EmptyState Component for PlateGuard AI
 * Renders when a search, filter, or data list has no matching entries.
 */
export const EmptyState = ({
  icon: Icon = ShieldCheck,
  title = 'No Records Found',
  description = 'There are no active records matching the current criteria or filter parameters.',
  action,
  className = '',
}) => {
  return (
    <GlassCard className={`p-10 flex flex-col items-center justify-center text-center gap-3 border-dashed border-white/15 my-4 ${className}`}>
      <div className="p-4 rounded-2xl bg-[#146CFF]/10 border border-[#20D9FF]/20 text-[#20D9FF]">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-bold text-[#F8FAFC]">
        {title}
      </h3>
      <p className="text-xs text-[#94A3B8] max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </GlassCard>
  );
};

export default EmptyState;
