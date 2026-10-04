import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import GlassCard from '../ui/GlassCard';

/**
 * TrafficChart Component
 * Reusable hourly gate throughput visualization.
 */
export const TrafficChart = ({
  data = [],
  title = '24-Hour Gate Traffic Density',
  subtitle = 'Real-time vehicle entries vs exits across active lanes',
}) => {
  return (
    <GlassCard className="p-5 flex flex-col gap-4 text-left">
      <div>
        <h3 className="text-base font-bold text-[#F8FAFC]">{title}</h3>
        <p className="text-xs text-[#94A3B8]">{subtitle}</p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="entryGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#20D9FF" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#20D9FF" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="exitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#146CFF" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#146CFF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="hour" stroke="#64748B" fontSize={11} tickLine={false} />
            <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0D1D36',
                borderColor: '#20D9FF40',
                borderRadius: '0.75rem',
                fontSize: '12px',
                color: '#F8FAFC',
              }}
            />
            <Area
              type="monotone"
              dataKey="entries"
              name="Entries"
              stroke="#20D9FF"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#entryGrad)"
            />
            <Area
              type="monotone"
              dataKey="exits"
              name="Exits"
              stroke="#146CFF"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#exitGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
};

export default TrafficChart;
