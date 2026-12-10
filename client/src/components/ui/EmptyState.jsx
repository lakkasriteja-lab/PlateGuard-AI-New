import React from 'react';
import { ShieldCheck } from 'lucide-react';
import Panel from './GlassCard';

export const EmptyState = ({
  icon: Icon = ShieldCheck,
  title = 'No records available',
  description = 'No records match the current selection.',
  action,
  className = '',
}) => {
  return (
    <Panel className={`p-8 flex flex-col items-center justify-center text-center gap-2.5 border-dashed ${className}`}>
      <div className="p-3 rounded-lg bg-[#F1F5F9] border border-[#E2E6EC] text-[#475569]">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="text-xs text-[#64748B] max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </Panel>
  );
};

export default EmptyState;
