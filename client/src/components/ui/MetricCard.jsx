import React from 'react';
import Panel from './GlassCard';

export const MetricCard = ({
  title,
  value,
  subtext,
  icon: Icon,
  accent = 'neutral', // 'neutral' | 'teal' | 'success' | 'danger' | 'warning'
  className = '',
  onClick,
}) => {
  const iconColors = {
    neutral: 'bg-[#F1F5F9] text-[#334155] border-[#E2E6EC]',
    teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    success: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  };

  return (
    <Panel
      hover={Boolean(onClick)}
      onClick={onClick}
      className={`p-4 flex flex-col justify-between gap-2.5 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 text-left min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">
            {title}
          </span>
          <div className="text-2xl font-semibold text-[#0F172A] tracking-tight font-mono-num">
            {value}
          </div>
        </div>

        {Icon && (
          <div className={`p-2 rounded-md border flex items-center justify-center shrink-0 ${iconColors[accent] || iconColors.neutral}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {subtext && (
        <div className="text-xs text-[#64748B] pt-2 border-t border-[#F1F5F9] truncate text-left">
          {subtext}
        </div>
      )}
    </Panel>
  );
};

export default MetricCard;
