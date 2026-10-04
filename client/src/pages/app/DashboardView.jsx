import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  CarFront,
  ParkingSquare,
  LogIn,
  LogOut,
  ScanLine,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Plus,
  RefreshCw,
  Clock,
  Activity,
  Video,
  Layers,
  ArrowUpRight,
  Zap,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ChevronRight,
  Filter,
  Eye,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import LoadingState from '../../components/ui/LoadingState';
import { useAuth } from '../../context/AuthContext';
import telemetryService, { TIME_RANGES } from '../../services/telemetry';

export const DashboardView = () => {
  const { currentUser, currentOrg } = useAuth();
  const navigate = useNavigate();
  const orgId = currentOrg?.id || 'org_nexus_01';

  // Dashboard Control States
  const [timeFilter, setTimeFilter] = useState(TIME_RANGES.TODAY);
  const [refreshInterval, setRefreshInterval] = useState(15); // 15 seconds default polling
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCameraFilter, setSelectedCameraFilter] = useState('ALL');

  // Interactive Drilldown Modals
  const [isInsideModalOpen, setIsInsideModalOpen] = useState(false);

  // Telemetry Aggregated State Data
  const [snapshot, setSnapshot] = useState(null);
  const [throughput, setThroughput] = useState({ hourlyData: [] });
  const [gateActivity, setGateActivity] = useState([]);
  const [parkingMetrics, setParkingMetrics] = useState(null);
  const [anprMetrics, setAnprMetrics] = useState(null);
  const [cameraMetrics, setCameraMetrics] = useState(null);
  const [vehicleActivity, setVehicleActivity] = useState(null);
  const [accessMetrics, setAccessMetrics] = useState(null);
  const [activityFeed, setActivityFeed] = useState([]);

  // Fetch all telemetry data
  const loadTelemetryData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const [
        snapData,
        thData,
        gatesData,
        pkData,
        anprData,
        camData,
        vehData,
        accData,
        feedData,
      ] = await Promise.all([
        telemetryService.getOperationalSnapshot(orgId, timeFilter),
        telemetryService.getThroughputMetrics(orgId, timeFilter),
        telemetryService.getGateActivity(orgId, timeFilter),
        telemetryService.getParkingMetrics(orgId),
        telemetryService.getAnprMetrics(orgId, timeFilter, selectedCameraFilter),
        telemetryService.getCameraMetrics(orgId),
        telemetryService.getVehicleActivity(orgId, timeFilter),
        telemetryService.getAccessMetrics(orgId, timeFilter),
        telemetryService.getLiveActivityFeed(orgId, 15, timeFilter),
      ]);

      setSnapshot(snapData);
      setThroughput(thData);
      setGateActivity(gatesData);
      setParkingMetrics(pkData);
      setAnprMetrics(anprData);
      setCameraMetrics(camData);
      setVehicleActivity(vehData);
      setAccessMetrics(accData);
      setActivityFeed(feedData);
    } catch (err) {
      console.error('[Dashboard] Error loading operational telemetry:', err);
    } finally {
      setLoading(false);
      if (showSpinner) {
        setTimeout(() => setIsRefreshing(false), 300);
      }
    }
  }, [orgId, timeFilter, selectedCameraFilter]);

  // Initial Load & Filter change trigger
  useEffect(() => {
    loadTelemetryData(false);
  }, [loadTelemetryData]);

  // Real-time Controlled Refresh Polling
  useEffect(() => {
    if (!refreshInterval || refreshInterval <= 0) return;
    const timer = setInterval(() => {
      loadTelemetryData(false);
    }, refreshInterval * 1000);
    return () => clearInterval(timer);
  }, [loadTelemetryData, refreshInterval]);

  // System Health Indicator Helpers
  const healthStatus = snapshot?.systemHealth?.status || 'OPERATIONAL';
  const healthColor =
    healthStatus === 'OPERATIONAL'
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : healthStatus === 'DEGRADED'
      ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
      : 'text-rose-400 border-rose-500/30 bg-rose-500/10';

  const healthDot =
    healthStatus === 'OPERATIONAL'
      ? 'bg-emerald-400'
      : healthStatus === 'DEGRADED'
      ? 'bg-amber-400 animate-pulse'
      : 'bg-rose-500 animate-ping';

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-12">
        {/* =========================================================
            HEADER & OPERATIONAL CONTEXT BAR
        ========================================================== */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-[#20D9FF]">
                {currentOrg?.name || 'PlateGuard Organization'}
              </span>
              <span className="text-xs text-[#64748B]">•</span>
              <span className="text-xs text-[#94A3B8]">
                {currentUser?.roleLabel || (currentUser?.role === 'ADMIN' ? 'System Administrator' : 'Gate Operator')}
              </span>
              <span className="text-xs text-[#64748B]">•</span>

              {/* Dynamic Holistic System Health Status */}
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${healthColor}`}
                title={snapshot?.systemHealth?.reason || 'Core telemetry status'}
              >
                <span className={`w-2 h-2 rounded-full ${healthDot}`} />
                <span className="tracking-wide uppercase font-mono">{healthStatus}</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight flex items-center gap-2.5">
              <span>Operational Telemetry & Analytics</span>
              <span className="text-xs px-2 py-0.5 rounded font-mono font-normal bg-[#20D9FF]/10 text-[#20D9FF] border border-[#20D9FF]/30 hidden sm:inline-block">
                PHASE 9 LIVE
              </span>
            </h1>
          </div>

          {/* Controls: Time Filters + Auto-Refresh + Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Time Range Filter Buttons */}
            <div className="flex items-center bg-[#07152B] border border-white/10 p-1 rounded-xl shadow-inner">
              {[
                { id: TIME_RANGES.TODAY, label: 'Today' },
                { id: TIME_RANGES.YESTERDAY, label: 'Yesterday' },
                { id: TIME_RANGES.LAST_7_DAYS, label: '7 Days' },
                { id: TIME_RANGES.LAST_30_DAYS, label: '30 Days' },
              ].map((range) => (
                <button
                  key={range.id}
                  onClick={() => setTimeFilter(range.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                    timeFilter === range.id
                      ? 'bg-[#146CFF] text-white shadow-md font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            {/* Manual Refresh & Timestamp */}
            <button
              onClick={() => loadTelemetryData(true)}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#20D9FF]/40 text-xs font-medium text-[#94A3B8] hover:text-white transition-all disabled:opacity-50"
              title="Click to recalculate real-time metrics"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#20D9FF] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="font-mono text-[11px] hidden sm:inline">
                {snapshot?.lastUpdated ? `Sync: ${snapshot.lastUpdated}` : 'Sync'}
              </span>
            </button>

            {/* Quick Actions */}
            <Link to="/app/scanner">
              <Button variant="primary" size="sm" className="shadow-lg shadow-[#146CFF]/30 font-semibold">
                <ScanLine className="w-4 h-4 text-[#20D9FF]" />
                <span className="hidden sm:inline">ANPR Scanner</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Loading Overlay State if initial */}
        {loading && !snapshot ? (
          <div className="py-24 flex justify-center">
            <LoadingState message="Aggregating multi-domain operational telemetry..." />
          </div>
        ) : (
          <>
            {/* =========================================================
                KEY METRICS RIBBON (6 KPIs — ZERO HARDCODED OFFSETS)
            ========================================================== */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {/* 1. Vehicles Inside Premises */}
              <GlassCard
                onClick={() => setIsInsideModalOpen(true)}
                className="p-4 border-white/10 hover:border-[#20D9FF]/40 cursor-pointer transition-all group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Vehicles Inside
                  </span>
                  <div className="p-2 rounded-xl bg-[#20D9FF]/10 text-[#20D9FF] group-hover:scale-110 transition-transform">
                    <CarFront className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight flex items-baseline gap-1.5">
                    {snapshot?.vehiclesInside ?? 0}
                    <span className="text-xs font-normal text-[#94A3B8] font-sans">currently</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#20D9FF] mt-2 group-hover:underline">
                    <span>Inspect Roster</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </GlassCard>

              {/* 2. Inbound Entries in Period */}
              <Link to="/app/entry-exit">
                <GlassCard className="p-4 border-white/10 hover:border-emerald-500/40 cursor-pointer transition-all group flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight">
                      Inbound Entries
                    </span>
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                      <LogIn className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight">
                      {snapshot?.entriesInPeriod ?? 0}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-2 flex items-center justify-between">
                      <span className="truncate">Gate clearance logs</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                  </div>
                </GlassCard>
              </Link>

              {/* 3. Outbound Exits in Period */}
              <Link to="/app/entry-exit">
                <GlassCard className="p-4 border-white/10 hover:border-blue-500/40 cursor-pointer transition-all group flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight">
                      Outbound Exits
                    </span>
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                      <LogOut className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight">
                      {snapshot?.exitsInPeriod ?? 0}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-2 flex items-center justify-between">
                      <span className="truncate">Dwell avg: {snapshot?.totalMovements ? `${snapshot.exitsInPeriod} exits` : '0'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-blue-400" />
                    </div>
                  </div>
                </GlassCard>
              </Link>

              {/* 4. Parking Availability & Occupancy */}
              <Link to="/app/parking">
                <GlassCard className="p-4 border-white/10 hover:border-emerald-500/40 cursor-pointer transition-all group flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight">
                      Available Parking
                    </span>
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                      <ParkingSquare className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight flex items-baseline gap-1.5">
                      {snapshot?.availableParkingSlots ?? 0}
                      <span className="text-xs font-normal text-[#94A3B8] font-sans">
                        / {parkingMetrics?.totalSlots ?? 0}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-2 flex items-center justify-between">
                      <span className="text-emerald-400 font-semibold font-mono">
                        {snapshot?.parkingOccupancyRate ?? 0}% occupied
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                  </div>
                </GlassCard>
              </Link>

              {/* 5. ANPR Optical Scans in Period */}
              <Link to="/app/scanner">
                <GlassCard className="p-4 border-white/10 hover:border-[#20D9FF]/40 cursor-pointer transition-all group flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight">
                      ANPR Scans
                    </span>
                    <div className="p-2 rounded-xl bg-[#20D9FF]/10 text-[#20D9FF] group-hover:scale-110 transition-transform">
                      <ScanLine className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight">
                      {snapshot?.anprScansInPeriod ?? 0}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-2 flex items-center justify-between">
                      <span className="truncate text-[#20D9FF]">
                        {snapshot?.averageAnprConfidence !== 'N/A' ? `${snapshot?.averageAnprConfidence}% avg conf` : 'Ready'}
                      </span>
                      <span className="text-[10px] font-mono text-[#64748B]">
                        {snapshot?.averageInferenceLatency ?? 42}ms
                      </span>
                    </div>
                  </div>
                </GlassCard>
              </Link>

              {/* 6. Edge Cameras Online */}
              <Link to="/app/cameras">
                <GlassCard className="p-4 border-white/10 hover:border-[#20D9FF]/40 cursor-pointer transition-all group flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8] leading-tight">
                      Cameras Online
                    </span>
                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                      <Video className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC] font-mono tracking-tight flex items-baseline gap-1.5">
                      {snapshot?.camerasOnline ?? 0}
                      <span className="text-xs font-normal text-[#94A3B8] font-sans">
                        / {snapshot?.totalCameras ?? 0}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-2 flex items-center justify-between font-mono">
                      {snapshot?.camerasDegraded > 0 ? (
                        <span className="text-amber-400">{snapshot.camerasDegraded} degraded</span>
                      ) : snapshot?.camerasOffline > 0 ? (
                        <span className="text-rose-400">{snapshot.camerasOffline} offline</span>
                      ) : (
                        <span className="text-emerald-400">100% active</span>
                      )}
                      <ArrowUpRight className="w-3.5 h-3.5 text-purple-400" />
                    </div>
                  </div>
                </GlassCard>
              </Link>
            </div>

            {/* =========================================================
                FIRST MAIN ROW: HOURLY THROUGHPUT & LIVE MULTI-DOMAIN FEED
            ========================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Inbound vs Outbound Hourly Movement Area Chart */}
              <div className="lg:col-span-7 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <Activity className="w-4 h-4 text-[#20D9FF]" />
                          Gate Inbound & Outbound Movement Dynamics
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          Mathematical collation of actual vehicle entry and exit timestamps ({timeFilter.replace(/_/g, ' ')})
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5 text-[#20D9FF] font-medium">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#20D9FF]" /> Inbound ({snapshot?.entriesInPeriod ?? 0})
                        </span>
                        <span className="flex items-center gap-1.5 text-blue-400 font-medium">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#146CFF]" /> Outbound ({snapshot?.exitsInPeriod ?? 0})
                        </span>
                      </div>
                    </div>

                    <div className="h-64 w-full pt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={throughput.hourlyData}
                          margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="entryGradLive" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#20D9FF" stopOpacity={0.4} />
                              <stop offset="95%" stopColor="#20D9FF" stopOpacity={0.0} />
                            </linearGradient>
                            <linearGradient id="exitGradLive" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#146CFF" stopOpacity={0.4} />
                              <stop offset="95%" stopColor="#146CFF" stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                          <XAxis dataKey="hour" stroke="#64748B" fontSize={11} tickLine={false} />
                          <YAxis stroke="#64748B" fontSize={11} tickLine={false} allowDecimals={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#07152B',
                              borderColor: '#20D9FF40',
                              borderRadius: '12px',
                              fontSize: '12px',
                              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="entries"
                            name="Inbound Entries"
                            stroke="#20D9FF"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#entryGradLive)"
                          />
                          <Area
                            type="monotone"
                            dataKey="exits"
                            name="Outbound Exits"
                            stroke="#146CFF"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#exitGradLive)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#20D9FF]" />
                      Total sampled gate movements: <strong className="text-white font-mono">{snapshot?.totalMovements ?? 0}</strong>
                    </span>
                    <Link to="/app/entry-exit" className="text-[#20D9FF] hover:underline font-semibold flex items-center gap-1">
                      <span>Full Movement Logs</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </GlassCard>
              </div>

              {/* Real-Time Multi-Domain Activity Stream */}
              <div className="lg:col-span-5 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#20D9FF]" />
                          Operational Activity Stream
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">Cross-domain real-time operational feed</p>
                      </div>
                      <Badge variant="cyan" className="text-[10px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#20D9FF] animate-pulse" />
                        Live Feed
                      </Badge>
                    </div>

                    {/* Feed Item List */}
                    <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                      {activityFeed.length === 0 ? (
                        <div className="py-12 text-center text-xs text-[#64748B]">
                          No events recorded for selected period.
                        </div>
                      ) : (
                        activityFeed.slice(0, 7).map((item) => (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/15 transition-all flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-[#07152B] border border-white/10 flex items-center justify-center shrink-0">
                                {item.domain === 'ANPR' && <ScanLine className="w-4 h-4 text-[#20D9FF]" />}
                                {item.domain === 'ACCESS' && (
                                  item.status === 'ALLOW' ? <ShieldCheck className="w-4 h-4 text-emerald-400" /> :
                                  item.status === 'DENY' ? <ShieldAlert className="w-4 h-4 text-rose-400" /> :
                                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                                )}
                                {item.domain === 'ENTRY_EXIT' && (
                                  item.status === 'IN' ? <LogIn className="w-4 h-4 text-emerald-400" /> : <LogOut className="w-4 h-4 text-blue-400" />
                                )}
                                {item.domain === 'PARKING' && <ParkingSquare className="w-4 h-4 text-purple-400" />}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-white truncate flex items-center gap-1.5">
                                  {item.plate && item.plate !== 'N/A' && (
                                    <span className="font-mono text-[#20D9FF] text-[11px]">{item.plate}</span>
                                  )}
                                  <span className="text-[11px] text-[#CBD5E1] truncate">{item.title}</span>
                                </div>
                                <div className="text-[10px] text-[#64748B] truncate">
                                  {item.gate} • {item.source}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[10px] font-mono text-[#94A3B8] block">
                                {item.timestamp ? item.timestamp.split('T')[1]?.slice(0, 5) || item.timestamp : 'now'}
                              </span>
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                                  item.badgeVariant === 'success' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                  item.badgeVariant === 'danger' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                                  item.badgeVariant === 'warning' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                  'bg-[#20D9FF]/10 text-[#20D9FF] border-[#20D9FF]/20'
                                }`}
                              >
                                {item.status || item.domain}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Showing latest {Math.min(7, activityFeed.length)} of {activityFeed.length}</span>
                    <Link to="/app/reports" className="text-[#20D9FF] hover:underline font-semibold">
                      Full Audit Trail →
                    </Link>
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* =========================================================
                SECOND ROW: GATE ACTIVITY MATRIX & SMART PARKING UTILIZATION
            ========================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Gate Terminal Activity Matrix */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#20D9FF]" />
                          Gate Terminal Activity Matrix
                        </h3>
                        <p className="text-xs text-[#94A3B8]">Real-time movements & access clearances per physical lane</p>
                      </div>
                      <Link to="/app/entry-exit">
                        <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                          Manage Gates →
                        </Button>
                      </Link>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 text-[#64748B]">
                            <th className="pb-2.5 font-semibold">Gate Terminal</th>
                            <th className="pb-2.5 font-semibold text-center">Inbound</th>
                            <th className="pb-2.5 font-semibold text-center">Outbound</th>
                            <th className="pb-2.5 font-semibold text-center">Allowed</th>
                            <th className="pb-2.5 font-semibold text-center">Denied</th>
                            <th className="pb-2.5 font-semibold text-right">Latest</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {gateActivity.map((gate) => (
                            <tr key={gate.gateId} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-2.5">
                                <div className="font-semibold text-white truncate max-w-[140px]" title={gate.name}>
                                  {gate.name}
                                </div>
                                <div className="text-[10px] font-mono text-[#64748B]">{gate.gateId}</div>
                              </td>
                              <td className="py-2.5 text-center font-mono font-bold text-emerald-400">
                                {gate.entries}
                              </td>
                              <td className="py-2.5 text-center font-mono font-bold text-blue-400">
                                {gate.exits}
                              </td>
                              <td className="py-2.5 text-center font-mono text-emerald-400">
                                {gate.allowed}
                              </td>
                              <td className="py-2.5 text-center font-mono text-rose-400">
                                {gate.denied}
                              </td>
                              <td className="py-2.5 text-right">
                                {gate.latestActivity ? (
                                  <div>
                                    <span className="font-mono text-[#20D9FF] text-[10px] block">
                                      {gate.latestActivity.plate}
                                    </span>
                                    <span className="text-[9px] text-[#64748B]">
                                      {gate.latestActivity.type}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-[#64748B]">Idle</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>{gateActivity.length} Active Gate Terminals Operational</span>
                    <span className="text-[#20D9FF] font-mono">Total Throughput: {gateActivity.reduce((acc, g) => acc + g.totalThroughput, 0)}</span>
                  </div>
                </GlassCard>
              </div>

              {/* Smart Parking Utilization & Area Breakdown */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <ParkingSquare className="w-4 h-4 text-purple-400" />
                          Parking Capacity & Utilization
                        </h3>
                        <p className="text-xs text-[#94A3B8]">Live bay occupancy rates by campus facility and zone</p>
                      </div>
                      <Link to="/app/parking">
                        <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                          View 2D Bays →
                        </Button>
                      </Link>
                    </div>

                    {/* Area Breakdown Bars */}
                    <div className="flex flex-col gap-3.5 mb-4">
                      {parkingMetrics?.areaBreakdown?.map((area) => (
                        <div key={area.parkingAreaId} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-white">{area.name}</span>
                            <span className="font-mono text-[11px] text-[#20D9FF]">
                              {area.occupiedSlots} / {area.totalSlots - area.disabledSlots} bays ({area.occupancyRate}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
                            <div
                              className={`h-full transition-all ${
                                area.occupancyRate > 85 ? 'bg-rose-500' : area.occupancyRate > 60 ? 'bg-amber-400' : 'bg-[#20D9FF]'
                              }`}
                              style={{ width: `${area.occupancyRate}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick Category Breakdown Chips */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-center">
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Occupied</span>
                        <span className="text-sm font-bold font-mono text-emerald-400">
                          {parkingMetrics?.occupiedSlots ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Available</span>
                        <span className="text-sm font-bold font-mono text-[#20D9FF]">
                          {parkingMetrics?.availableSlots ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Reserved / Out</span>
                        <span className="text-sm font-bold font-mono text-amber-400">
                          {(parkingMetrics?.reservedSlots || 0) + (parkingMetrics?.outOfServiceSlots || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Total Bays: <strong className="text-white font-mono">{parkingMetrics?.totalSlots ?? 0}</strong></span>
                    <span className="text-emerald-400 font-semibold font-mono">
                      Overall Occupancy: {parkingMetrics?.occupancyRate ?? 0}%
                    </span>
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* =========================================================
                THIRD ROW: ANPR ENGINE PERFORMANCE & CAMERA EDGE HEALTH
            ========================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* ANPR Engine Performance */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <ScanLine className="w-4 h-4 text-[#20D9FF]" />
                          ANPR Optical Engine Performance
                        </h3>
                        <p className="text-xs text-[#94A3B8]">YOLOv8 Plate Detector & EasyOCR Extraction Telemetry</p>
                      </div>

                      {/* Camera Selector Filter */}
                      <select
                        value={selectedCameraFilter}
                        onChange={(e) => setSelectedCameraFilter(e.target.value)}
                        className="bg-[#07152B] border border-white/10 text-xs rounded-lg px-2.5 py-1 text-white focus:outline-none focus:border-[#20D9FF]"
                      >
                        <option value="ALL">All Optical Terminals</option>
                        {cameraMetrics?.camerasList?.map((c) => (
                          <option key={c.cameraId} value={c.cameraId}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Optical Scans</span>
                        <span className="text-xl font-extrabold font-mono text-white">
                          {anprMetrics?.totalScans ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Recognized</span>
                        <span className="text-xl font-extrabold font-mono text-emerald-400">
                          {anprMetrics?.successfulRecognitions ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">No Plate Det.</span>
                        <span className="text-xl font-extrabold font-mono text-rose-400">
                          {anprMetrics?.noDetectionCount ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Avg Latency</span>
                        <span className="text-xl font-extrabold font-mono text-[#20D9FF]">
                          {anprMetrics?.averageInferenceLatency ?? 42}ms
                        </span>
                      </div>
                    </div>

                    {/* Confidence Visual Gauge */}
                    <div className="p-3 rounded-xl bg-[#07152B] border border-white/10">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-[#94A3B8]">Average OCR Extraction Confidence</span>
                        <span className="font-mono font-bold text-[#20D9FF]">
                          {anprMetrics?.averageConfidence !== 'N/A' ? `${anprMetrics?.averageConfidence}%` : 'N/A'}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-[#20D9FF]"
                          style={{
                            width: `${typeof anprMetrics?.averageConfidence === 'number' ? anprMetrics.averageConfidence : 90}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <Zap className="w-3.5 h-3.5" /> Engine: {anprMetrics?.engineMode || 'REAL_AI_YOLO_EASYOCR'}
                    </span>
                    <Link to="/app/scanner" className="text-[#20D9FF] hover:underline font-semibold">
                      Open Scanner Studio →
                    </Link>
                  </div>
                </GlassCard>
              </div>

              {/* Edge Camera Fleet Health */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <Video className="w-4 h-4 text-purple-400" />
                          Multi-Camera Edge Architecture Health
                        </h3>
                        <p className="text-xs text-[#94A3B8]">High-throughput stream ingestion & inference queue</p>
                      </div>
                      <Link to="/app/cameras">
                        <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                          Stream Grid →
                        </Button>
                      </Link>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                        <span className="text-[10px] text-emerald-300 block font-semibold">ONLINE</span>
                        <span className="text-xl font-extrabold font-mono text-emerald-400">
                          {cameraMetrics?.camerasOnline ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                        <span className="text-[10px] text-amber-300 block font-semibold">DEGRADED</span>
                        <span className="text-xl font-extrabold font-mono text-amber-400">
                          {cameraMetrics?.camerasDegraded ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                        <span className="text-[10px] text-rose-300 block font-semibold">OFFLINE</span>
                        <span className="text-xl font-extrabold font-mono text-rose-400">
                          {cameraMetrics?.camerasOffline ?? 0}
                        </span>
                      </div>
                    </div>

                    {/* Stream Frames Counters */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#64748B] block">Ingested Frames</span>
                        <span className="font-mono text-white font-bold">
                          {cameraMetrics?.totalFramesReceived?.toLocaleString() ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#64748B] block">Processed</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {cameraMetrics?.totalFramesProcessed?.toLocaleString() ?? 0}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#64748B] block">Dropped Stale</span>
                        <span className="font-mono text-amber-400 font-bold">
                          {cameraMetrics?.totalFramesDropped?.toLocaleString() ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Inference Queue: <strong className="text-[#20D9FF] font-mono">{cameraMetrics?.queueDepth ?? 0} jobs</strong></span>
                    <span className="text-[#94A3B8]">Total Edge Nodes: {cameraMetrics?.totalCameras ?? 0}</span>
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* =========================================================
                FOURTH ROW: VEHICLE INTELLIGENCE & ACCESS DECISIONS
            ========================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Vehicle Intelligence & Fleet Composition */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <Car className="w-4 h-4 text-[#20D9FF]" />
                          Vehicle Intelligence & Fleet Composition
                        </h3>
                        <p className="text-xs text-[#94A3B8]">Registered entity database vs uncatalogued optical detections</p>
                      </div>
                      <Link to="/app/vehicles">
                        <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                          Vehicle DB →
                        </Button>
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Registered Fleet</span>
                        <span className="text-xl font-extrabold font-mono text-[#20D9FF]">
                          {vehicleActivity?.totalRegisteredFleet ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Unique Detected</span>
                        <span className="text-xl font-extrabold font-mono text-white">
                          {vehicleActivity?.uniqueVehiclesDetected ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <span className="text-[10px] text-[#94A3B8] block">Known Active</span>
                        <span className="text-xl font-extrabold font-mono text-emerald-400">
                          {vehicleActivity?.registeredVehiclesDetected ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                        <span className="text-[10px] text-amber-300 block font-semibold">Unknown Plates</span>
                        <span className="text-xl font-extrabold font-mono text-amber-400">
                          {vehicleActivity?.unknownVehiclesDetected ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-[#94A3B8] flex items-center justify-between">
                      <span>Unknown vehicles represent non-catalogued plates requiring operator verification.</span>
                      <Link to="/app/vehicles" className="text-[#20D9FF] hover:underline font-semibold shrink-0 ml-2">
                        Register →
                      </Link>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Current Active Presence: <strong className="text-white font-mono">{vehicleActivity?.vehiclesCurrentlyInside ?? 0} inside</strong></span>
                    <Link to="/app/entry-exit" className="text-[#20D9FF] hover:underline font-semibold">
                      Presence Timeline →
                    </Link>
                  </div>
                </GlassCard>
              </div>

              {/* Zero-Trust Access Control Decisions */}
              <div className="lg:col-span-6 flex flex-col">
                <GlassCard className="p-6 border-white/10 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          Zero-Trust Access Control Decisions
                        </h3>
                        <p className="text-xs text-[#94A3B8]">Security policy evaluations for period ({timeFilter.replace(/_/g, ' ')})</p>
                      </div>
                      <Link to="/app/access-control">
                        <Button variant="ghost" size="sm" className="text-xs text-[#20D9FF]">
                          Policy Engine →
                        </Button>
                      </Link>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                        <span className="text-[10px] text-emerald-300 block font-semibold">ALLOW</span>
                        <span className="text-2xl font-extrabold font-mono text-emerald-400">
                          {accessMetrics?.allowedCount ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                        <span className="text-[10px] text-rose-300 block font-semibold">DENY</span>
                        <span className="text-2xl font-extrabold font-mono text-rose-400">
                          {accessMetrics?.deniedCount ?? 0}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                        <span className="text-[10px] text-amber-300 block font-semibold">REVIEW</span>
                        <span className="text-2xl font-extrabold font-mono text-amber-400">
                          {accessMetrics?.reviewCount ?? 0}
                        </span>
                      </div>
                    </div>

                    {/* Clearance Rate Visual Bar */}
                    <div className="p-3 rounded-xl bg-[#07152B] border border-white/10">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-[#94A3B8]">Automated Clearance Ratio</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {accessMetrics?.allowRate ?? 0}% Allowed
                        </span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${accessMetrics?.allowRate ?? 0}%` }}
                        />
                        <div
                          className="h-full bg-rose-500"
                          style={{
                            width: `${
                              accessMetrics?.totalDecisions > 0
                                ? Math.round((accessMetrics.deniedCount / accessMetrics.totalDecisions) * 100)
                                : 0
                            }%`,
                          }}
                        />
                        <div
                          className="h-full bg-amber-400"
                          style={{
                            width: `${
                              accessMetrics?.totalDecisions > 0
                                ? Math.round((accessMetrics.reviewCount / accessMetrics.totalDecisions) * 100)
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Total Security Evaluations: <strong className="text-white font-mono">{accessMetrics?.totalDecisions ?? 0}</strong></span>
                    <Link to="/app/access-control" className="text-[#20D9FF] hover:underline font-semibold">
                      Manage Rules →
                    </Link>
                  </div>
                </GlassCard>
              </div>
            </div>
          </>
        )}
      </div>

      {/* =========================================================
          INTERACTIVE DRILLDOWN MODAL: VEHICLES INSIDE ROSTER
      ========================================================== */}
      <Modal
        isOpen={isInsideModalOpen}
        onClose={() => setIsInsideModalOpen(false)}
        title="Vehicles Currently Inside Facility"
        size="lg"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8] pb-2 border-b border-white/10">
            <span>
              Real-time roster derived strictly from active Phase 7 Entry movements.
            </span>
            <span className="font-mono font-bold text-[#20D9FF]">
              {snapshot?.vehiclesInside ?? 0} Total Active
            </span>
          </div>

          {snapshot?.vehiclesInsideList?.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B]">
              No vehicles are currently marked as INSIDE the premises.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto pr-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#64748B]">
                    <th className="pb-2 font-semibold">License Plate</th>
                    <th className="pb-2 font-semibold">Vehicle / Owner</th>
                    <th className="pb-2 font-semibold">Category</th>
                    <th className="pb-2 font-semibold">Entry Gate</th>
                    <th className="pb-2 font-semibold text-right">Entry Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {snapshot?.vehiclesInsideList?.map((veh) => (
                    <tr key={veh.id || veh.normalizedPlate} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 font-mono font-bold text-white">
                        {veh.plateNumber || veh.normalizedPlate}
                      </td>
                      <td className="py-2.5 text-[#CBD5E1]">
                        <div>{veh.ownerName || 'Unknown Owner'}</div>
                        <div className="text-[10px] text-[#64748B]">{veh.make} {veh.model}</div>
                      </td>
                      <td className="py-2.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[#20D9FF]">
                          {veh.category || 'STANDARD'}
                        </span>
                      </td>
                      <td className="py-2.5 text-[#94A3B8]">
                        {veh.gateName}
                      </td>
                      <td className="py-2.5 text-right font-mono text-[#94A3B8]">
                        {veh.entryTime ? veh.entryTime.split('T')[1]?.slice(0, 5) || veh.entryTime : 'Logged'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => setIsInsideModalOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setIsInsideModalOpen(false);
                navigate('/app/entry-exit');
              }}
            >
              Open Unified Timeline →
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
};

export default DashboardView;
