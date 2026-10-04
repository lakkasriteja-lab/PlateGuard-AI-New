import React from 'react';
import { motion } from 'framer-motion';
import {
  Car,
  CarFront,
  ParkingSquare,
  LogIn,
  IndianRupee,
  ShieldAlert,
  ArrowUpRight,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import GlassCard from '../ui/GlassCard';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

/* ── Static sample data ── */

const activityData = [
  { time: '06:00', vehicles: 42 },
  { time: '08:00', vehicles: 118 },
  { time: '10:00', vehicles: 246 },
  { time: '12:00', vehicles: 384 },
  { time: '14:00', vehicles: 312 },
  { time: '16:00', vehicles: 428 },
  { time: '18:00', vehicles: 516 },
  { time: '20:00', vehicles: 284 },
];

const parkingZones = [
  { name: 'Zone A', occupied: 92, total: 120 },
  { name: 'Zone B', occupied: 176, total: 240 },
  { name: 'Zone C', occupied: 248, total: 320 },
  { name: 'Zone D', occupied: 168, total: 320 },
];

const recentActivity = [
  { plate: 'TS 09 AB 4821', type: 'Car',  status: 'AUTHORIZED',     event: 'Entry',  time: '10:42 AM' },
  { plate: 'TS 08 CD 2190', type: 'Bike', status: 'AUTHORIZED',     event: 'Entry',  time: '10:38 AM' },
  { plate: 'TS 10 EF 6734', type: 'SUV',  status: 'PARKING ACTIVE', event: 'Inside', time: '10:21 AM' },
  { plate: 'TS 07 GH 9012', type: 'Car',  status: 'RESTRICTED',     event: 'Denied', time: '10:12 AM' },
  { plate: 'TS 11 JK 3847', type: 'Bike', status: 'AUTHORIZED',     event: 'Exit',   time: '09:58 AM' },
];

const stats = [
  { label: 'Total Registered Vehicles', value: '12,486', icon: Car,          trend: '+8.4%',  trendUp: true,  sub: null                  },
  { label: 'Vehicles Currently Inside',  value: '684',    icon: CarFront,     trend: '+12.6%', trendUp: true,  sub: null                  },
  { label: 'Available Parking Slots',    value: '316',    icon: ParkingSquare, trend: null,    trendUp: null,  sub: 'Available'            },
  { label: "Today's Vehicle Entries",    value: '1,842',  icon: LogIn,        trend: '+18.2%', trendUp: true,  sub: null                  },
  { label: "Today's Parking Revenue",    value: '₹48,650',icon: IndianRupee, trend: '+14.8%',  trendUp: true,  sub: null                  },
  { label: 'Unauthorized Attempts',      value: '17',     icon: ShieldAlert,  trend: null,    trendUp: null,  sub: 'Requires Review', alert: true },
];

/* ── Helpers ── */

const statusMeta = {
  'AUTHORIZED':     { variant: 'success',  label: 'AUTHORIZED'     },
  'PARKING ACTIVE': { variant: 'cyan',     label: 'PARKING ACTIVE' },
  'RESTRICTED':     { variant: 'danger',   label: 'RESTRICTED'     },
};

// Custom tooltip for the chart
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0D1D36]/95 border border-[#20D9FF]/30 rounded-xl px-3 py-2 shadow-xl backdrop-blur-sm">
      <p className="text-[11px] text-[#94A3B8] font-medium mb-0.5">{label}</p>
      <p className="text-sm font-bold text-[#20D9FF]">{payload[0].value} vehicles</p>
    </div>
  );
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay } }),
};

/* ── Component ── */

export const DashboardPreviewSection = () => {
  const totalCapacity = 1000;
  const occupied = 684;
  const available = totalCapacity - occupied;
  const occupiedPct = ((occupied / totalCapacity) * 100).toFixed(1);

  // Circular stroke for the donut
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (occupied / totalCapacity) * circumference;

  return (
    <section id="dashboard-preview" className="relative z-10 py-16 md:py-24 overflow-hidden">
      {/* Background ambient blobs */}
      <div className="absolute top-20 right-0 w-[600px] h-[600px] rounded-full bg-[#146CFF]/7 blur-[160px] pointer-events-none" />
      <div className="absolute bottom-20 left-0 w-[500px] h-[500px] rounded-full bg-[#20D9FF]/5 blur-[140px] pointer-events-none" />

      <Container size="default">
        {/* Section heading */}
        <SectionHeading
          badge="REAL-TIME OPERATIONAL INTELLIGENCE"
          title="See Every Vehicle."
          highlightedText="Understand Every Operation."
          description="Monitor vehicle activity, parking capacity, access decisions, and operational performance from one intelligent dashboard."
          align="center"
          className="mb-14"
        />

        {/* ── Stats Grid ── */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6"
        >
          {stats.map((s, i) => {
            const IconComponent = s.icon;
            return (
              <motion.div
                key={s.label}
                custom={i * 0.07}
                variants={fadeUp}
                className={`flex items-center gap-4 p-5 rounded-2xl border backdrop-blur-md shadow-lg transition-all duration-300 hover:-translate-y-0.5 ${
                  s.alert
                    ? 'bg-rose-500/10 border-rose-500/25 hover:border-rose-500/40'
                    : 'bg-[#0D1D36]/80 border-white/10 hover:border-[#20D9FF]/25'
                }`}
              >
                {/* Icon */}
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  s.alert
                    ? 'bg-rose-500/20 border border-rose-500/30'
                    : 'bg-[#146CFF]/15 border border-[#20D9FF]/25'
                }`}>
                  <IconComponent className={`w-5 h-5 ${s.alert ? 'text-rose-400' : 'text-[#20D9FF]'}`} />
                </div>

                {/* Text */}
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-[11px] text-[#94A3B8] font-medium truncate">{s.label}</span>
                  <span className={`text-2xl font-extrabold tracking-tight mt-0.5 ${s.alert ? 'text-rose-400' : 'text-[#F8FAFC]'}`}>
                    {s.value}
                  </span>
                  {s.trend && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 mt-0.5">
                      <TrendingUp className="w-3 h-3" />
                      {s.trend} from yesterday
                    </span>
                  )}
                  {s.sub && !s.trend && (
                    <span className={`text-[11px] font-semibold mt-0.5 ${s.alert ? 'text-rose-400/80' : 'text-emerald-400'}`}>
                      {s.sub}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* ── Main Dashboard Area ── */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6"
        >
          {/* Left: Vehicle Activity Chart */}
          <GlassCard className="lg:col-span-2 p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC]">Vehicle Activity</h3>
                {/* Live indicator */}
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25">
                  <motion.div
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Live</span>
                </div>
              </div>
              <span className="text-[11px] text-[#94A3B8]">Today — Hourly</span>
            </div>

            <div className="h-52 sm:h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vehicleGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#20D9FF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#20D9FF" stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0d" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="vehicles"
                    stroke="#20D9FF"
                    strokeWidth={2}
                    fill="url(#vehicleGradient)"
                    dot={{ fill: '#20D9FF', r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#20D9FF', stroke: '#07152B', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Right: Parking Capacity */}
          <GlassCard className="p-5 flex flex-col gap-5">
            <h3 className="text-sm font-bold text-[#F8FAFC]">Parking Capacity</h3>

            {/* Donut / SVG circle */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative w-36 h-36">
                <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                  {/* Track */}
                  <circle cx="70" cy="70" r={radius} fill="none" stroke="#ffffff0f" strokeWidth="12" />
                  {/* Progress */}
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="url(#donutGrad)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                  <defs>
                    <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%"   stopColor="#146CFF" />
                      <stop offset="100%" stopColor="#20D9FF" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-[#F8FAFC]">{occupiedPct}%</span>
                  <span className="text-[10px] text-[#94A3B8] font-medium">Occupied</span>
                </div>
              </div>

              {/* Legend row */}
              <div className="flex items-center gap-5 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-[#146CFF] to-[#20D9FF]" />
                  <span className="text-[#94A3B8]">Occupied <span className="text-[#F8FAFC] font-bold ml-1">{occupied}</span></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <span className="text-[#94A3B8]">Free <span className="text-[#F8FAFC] font-bold ml-1">{available}</span></span>
                </div>
              </div>
            </div>

            {/* Zone breakdown */}
            <div className="flex flex-col gap-2.5 border-t border-white/10 pt-4">
              {parkingZones.map((zone) => {
                const pct = Math.round((zone.occupied / zone.total) * 100);
                return (
                  <div key={zone.name} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#F8FAFC]">{zone.name}</span>
                      <span className="text-[#94A3B8]">{zone.occupied} / {zone.total}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#146CFF] to-[#20D9FF]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Recent Vehicle Activity Panel ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <GlassCard className="p-5 flex flex-col gap-4">
            {/* Panel header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC]">Recent Vehicle Activity</h3>
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#146CFF]/15 border border-[#146CFF]/25">
                  <motion.div
                    className="w-1.5 h-1.5 rounded-full bg-[#20D9FF]"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <span className="text-[10px] font-bold text-[#20D9FF] uppercase tracking-wider">Live Activity</span>
                </div>
              </div>
              <Clock className="w-4 h-4 text-[#94A3B8]" />
            </div>

            {/* Table header — hidden on mobile */}
            <div className="hidden sm:grid grid-cols-5 text-[10px] font-bold uppercase tracking-widest text-[#94A3B8] border-b border-white/10 pb-2">
              <span>Plate</span>
              <span>Type</span>
              <span>Status</span>
              <span>Event</span>
              <span>Time</span>
            </div>

            {/* Rows */}
            <div className="flex flex-col gap-0.5">
              {recentActivity.map((row, i) => {
                const meta = statusMeta[row.status];
                return (
                  <div
                    key={i}
                    className="flex flex-col sm:grid sm:grid-cols-5 items-start sm:items-center gap-1.5 sm:gap-0 px-3 py-3 rounded-xl hover:bg-white/[0.03] transition-colors duration-150 border border-transparent hover:border-white/5"
                  >
                    {/* Plate */}
                    <span className="font-mono text-sm font-bold text-[#F8FAFC] tracking-wider">
                      {row.plate}
                    </span>

                    {/* Type */}
                    <span className="text-xs text-[#94A3B8]">
                      <span className="sm:hidden text-[10px] text-[#94A3B8]/60 mr-1">Type:</span>
                      {row.type}
                    </span>

                    {/* Status badge */}
                    <div>
                      <Badge variant={meta.variant} className="text-[10px] font-bold tracking-wider">
                        {meta.label === 'AUTHORIZED'     && <CheckCircle2 className="w-3 h-3" />}
                        {meta.label === 'RESTRICTED'     && <AlertCircle className="w-3 h-3" />}
                        {meta.label === 'PARKING ACTIVE' && <ParkingSquare className="w-3 h-3" />}
                        {meta.label}
                      </Badge>
                    </div>

                    {/* Event */}
                    <span className="text-xs text-[#94A3B8]">
                      <span className="sm:hidden text-[10px] text-[#94A3B8]/60 mr-1">Event:</span>
                      {row.event}
                    </span>

                    {/* Time */}
                    <span className="text-xs font-mono text-[#94A3B8]">{row.time}</span>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Bottom CTA ── */}
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-[#94A3B8] max-w-xl leading-relaxed">
            Real-time visibility into every vehicle, every entry, and every parking operation —{' '}
            <span className="text-[#20D9FF] font-semibold">all in one place.</span>
          </p>
          <Button variant="primary" size="lg">
            Explore Platform Dashboard
            <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
          </Button>
        </div>
      </Container>
    </section>
  );
};

export default DashboardPreviewSection;
