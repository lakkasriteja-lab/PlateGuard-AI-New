import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import GlassCard from './GlassCard';

/**
 * Reusable MetricCard Component for PlateGuard AI
 * Displays a KPI metric, icon container, trend indicator, and contextual subtext.
 */
export const MetricCard = ({
  title,
  value,
  subtext,
  icon: Icon,
  trend,
  trendDirection = 'up', // 'up' | 'down' | 'neutral'
  color = 'text-[#20D9FF]',
  iconBg = 'bg-[#146CFF]/15 border-[#20D9FF]/30',
  className = '',
  onClick,
}) => {
  const isPositive = trendDirection === 'up';

  return (
    <GlassCard
      hover={Boolean(onClick)}
      onClick={onClick}
      className={`p-5 flex flex-col justify-between gap-4 transition-all duration-300 border-white/10 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1 text-left">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            {title}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
            {value}
          </div>
        </div>

        {Icon && (
          <div className={`p-2.5 rounded-xl border flex items-center justify-center ${iconBg}`}>
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
        )}
      </div>

      {(subtext || trend) && (
        <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5">
          {subtext && <span className="text-[#94A3B8]">{subtext}</span>}
          {trend && (
            <span
              className={`inline-flex items-center gap-1 font-semibold text-[11px] px-1.5 py-0.5 rounded ${
                isPositive
                  ? 'text-emerald-400 bg-emerald-500/15'
                  : 'text-rose-400 bg-rose-500/15'
              }`}
            >
              {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {trend}
            </span>
          )}
        </div>
      )}
    </GlassCard>
  );
};

export default MetricCard;
