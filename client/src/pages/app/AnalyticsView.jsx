import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Car,
  IndianRupee,
  ShieldCheck,
  Calendar,
  Sparkles,
  Zap,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

const weeklyRevenueData = [
  { day: 'Mon', revenue: 42300, scans: 2410 },
  { day: 'Tue', revenue: 48900, scans: 2680 },
  { day: 'Wed', revenue: 51200, scans: 2950 },
  { day: 'Thu', revenue: 47800, scans: 2710 },
  { day: 'Fri', revenue: 58600, scans: 3420 },
  { day: 'Sat', revenue: 64200, scans: 3890 },
  { day: 'Sun', revenue: 69800, scans: 4120 },
];

const vehicleTypeData = [
  { name: 'Sedan / Car', value: 48, color: '#146CFF' },
  { name: 'SUV', value: 26, color: '#20D9FF' },
  { name: 'Two-Wheeler', value: 16, color: '#10B981' },
  { name: 'EV / Hybrid', value: 7, color: '#8B5CF6' },
  { name: 'Commercial Van', value: 3, color: '#F59E0B' },
];

const confidenceDistData = [
  { range: '99% – 100%', count: 820 },
  { range: '97% – 98%', count: 340 },
  { range: '95% – 96%', count: 110 },
  { range: '90% – 94%', count: 28 },
  { range: '< 90%', count: 4 },
];

const hourlyThroughputData = [
  { time: '00:00', flow: 12 },
  { time: '04:00', flow: 8 },
  { time: '08:00', flow: 185 },
  { time: '10:00', flow: 340 },
  { time: '12:00', flow: 260 },
  { time: '14:00', flow: 290 },
  { time: '16:00', flow: 310 },
  { time: '18:00', flow: 420 },
  { time: '20:00', flow: 210 },
  { time: '22:00', flow: 85 },
];

export const AnalyticsView = () => {
  const [timeRange, setTimeRange] = useState('7d');

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-10">
        {/* =========================================================
            HEADER & TIME RANGE
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="cyan" className="text-[10px] uppercase font-bold">
                Neural Telemetry & AI Analytics
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
              Enterprise Telemetry & Performance Reports
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Real-time insights across optical recognition accuracy, revenue trajectories, and peak vehicle flow.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#0D1D36] border border-white/10 rounded-xl">
            {['24h', '7d', '30d', 'Quarterly'].map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  timeRange === range
                    ? 'bg-[#146CFF] text-white shadow-md shadow-[#146CFF]/30'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        {/* =========================================================
            TOP KPI CARDS
        ========================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassCard className="p-5 border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94A3B8]">Total Weekly Revenue</span>
              <IndianRupee className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">₹3,82,800</div>
            <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">
              ↑ 16.4% vs last week
            </span>
          </GlassCard>

          <GlassCard className="p-5 border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94A3B8]">Mean OCR Recognition</span>
              <ShieldCheck className="w-4 h-4 text-[#20D9FF]" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">99.4%</div>
            <span className="text-[10px] text-[#20D9FF] font-semibold mt-1 block">
              42ms optical inference
            </span>
          </GlassCard>

          <GlassCard className="p-5 border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94A3B8]">Average Gate Dwell Time</span>
              <Clock className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">2.8 sec</div>
            <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">
              Zero manual bottleneck
            </span>
          </GlassCard>

          <GlassCard className="p-5 border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94A3B8]">Automated Fastag / UPI %</span>
              <Zap className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">94.2%</div>
            <span className="text-[10px] text-[#94A3B8] mt-1 block">
              Paperless digital receipts
            </span>
          </GlassCard>
        </div>

        {/* =========================================================
            CHARTS ROW 1: REVENUE TREND & VEHICLE BREAKDOWN
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Weekly Revenue Bar Chart */}
          <div className="lg:col-span-8">
            <GlassCard className="p-6 border-white/10 flex flex-col justify-between min-h-[380px]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                    Daily Revenue & Scan Telemetry
                  </h3>
                  <p className="text-xs text-[#94A3B8]">Aggregated parking fees and optical scans</p>
                </div>
                <Badge variant="cyan" className="text-[10px]">
                  Daily Aggregated
                </Badge>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyRevenueData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1D36',
                        borderColor: '#20D9FF40',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Revenue']}
                    />
                    <Bar dataKey="revenue" fill="#146CFF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Top Revenue Day: Sunday (₹69,800)</span>
                <span className="text-emerald-400 font-semibold font-mono">100% Reconciled</span>
              </div>
            </GlassCard>
          </div>

          {/* Vehicle Type Donut Pie Chart */}
          <div className="lg:col-span-4">
            <GlassCard className="p-6 border-white/10 flex flex-col justify-between min-h-[380px]">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                  Vehicle Distribution
                </h3>
                <p className="text-xs text-[#94A3B8]">Proportion of registered traffic</p>
              </div>

              <div className="h-48 w-full relative flex items-center justify-center my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={vehicleTypeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {vehicleTypeData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1D36',
                        borderColor: '#20D9FF40',
                        borderRadius: '12px',
                        fontSize: '11px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 text-xs">
                {vehicleTypeData.map((t) => (
                  <div key={t.name} className="flex justify-between items-center text-[11px]">
                    <span className="flex items-center gap-2 text-[#94A3B8]">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                      {t.name}
                    </span>
                    <span className="text-white font-bold font-mono">{t.value}%</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>

        {/* =========================================================
            CHARTS ROW 2: OCR CONFIDENCE & PEAK HOUR TRAFFIC
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* OCR Precision Distribution */}
          <GlassCard className="p-6 border-white/10 flex flex-col justify-between min-h-[320px]">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                ANPR OCR Recognition Confidence
              </h3>
              <p className="text-xs text-[#94A3B8]">Distribution of optical character matching accuracy</p>
            </div>

            <div className="h-52 w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={confidenceDistData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                  <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                  <YAxis type="category" dataKey="range" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1D36',
                      borderColor: '#20D9FF40',
                      borderRadius: '12px',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="count" fill="#20D9FF" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
              <span>98.6% of all detections require zero manual intervention</span>
            </div>
          </GlassCard>

          {/* 24-Hour Traffic Flow Area */}
          <GlassCard className="p-6 border-white/10 flex flex-col justify-between min-h-[320px]">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                24-Hour Gate Traffic Density
              </h3>
              <p className="text-xs text-[#94A3B8]">Hourly ingress & egress volume throughout the day</p>
            </div>

            <div className="h-52 w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyThroughputData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1D36',
                      borderColor: '#10B98140',
                      borderRadius: '12px',
                      fontSize: '11px',
                    }}
                  />
                  <Area type="monotone" dataKey="flow" stroke="#10B981" strokeWidth={2} fill="url(#flowGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Evening Rush Hour Peak: 18:00 (420 vehicles/hr)</span>
            </div>
          </GlassCard>
        </div>
      </div>
    </AppLayout>
  );
};

export default AnalyticsView;
