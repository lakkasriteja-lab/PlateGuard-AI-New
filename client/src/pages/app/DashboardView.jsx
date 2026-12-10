import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  CarFront,
  ParkingSquare,
  ShieldAlert,
  Video,
  RefreshCw,
  ScanLine,
  Cpu,
  Database,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  MetricCard,
  Button,
  Select,
  StatusBadge,
  EmptyState,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import telemetryService, { TIME_RANGES } from '../../services/telemetry';

const TIME_OPTIONS = [
  { value: TIME_RANGES.TODAY, label: 'Today' },
  { value: TIME_RANGES.YESTERDAY, label: 'Yesterday' },
  { value: TIME_RANGES.LAST_7_DAYS, label: 'Last 7 Days' },
  { value: TIME_RANGES.LAST_30_DAYS, label: 'Last 30 Days' },
  { value: TIME_RANGES.ALL, label: 'All Time' },
];

export const DashboardView = () => {
  const { organization } = useAuth();
  const [timeFilter, setTimeFilter] = useState(TIME_RANGES.TODAY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [snapshot, setSnapshot] = useState(null);
  const [throughput, setThroughput] = useState([]);
  const [feed, setFeed] = useState([]);
  const [health, setHealth] = useState(null);

  const loadData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      setError('');
      try {
        const [snap, tp, feedRows, sysHealth] = await Promise.all([
          telemetryService.getOperationalSnapshot(timeFilter),
          telemetryService.getThroughputMetrics(timeFilter),
          telemetryService.getLiveActivityFeed(12),
          telemetryService.getSystemHealth().catch(() => null),
        ]);
        setSnapshot(snap);
        setThroughput(Array.isArray(tp) ? tp : []);
        setFeed(Array.isArray(feedRows) ? feedRows : []);
        setHealth(sysHealth);
      } catch (err) {
        setError(err.message || 'Failed to load operational telemetry.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [timeFilter]
  );

  useEffect(() => {
    loadData(false);
    const timer = setInterval(() => loadData(false), 30000);
    return () => clearInterval(timer);
  }, [loadData]);

  const parking = snapshot?.parking || {};
  const anpr = snapshot?.anpr || {};
  const cameras = snapshot?.cameras || {};
  const byClass = parking.byClass || {};
  const hasThroughput = throughput.some((b) => (b.total || 0) > 0);

  const dbComp = health?.components?.database || {};
  const detComp = health?.components?.anpr_detector || {};
  const ocrComp = health?.components?.ocr_engine || {};

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Operational Command Center"
          description={`Live vehicle intelligence, access control, smart parking, and AI readiness for ${
            organization?.name || 'your facility'
          }.`}
          badge={<StatusBadge status={snapshot?.systemHealth || 'OPERATIONAL'} size="sm" />}
          actions={
            <>
              <div className="w-36">
                <Select
                  aria-label="Telemetry time window"
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  options={TIME_OPTIONS}
                />
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => loadData(true)}
                disabled={refreshing}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Link to="/app/scanner">
                <Button variant="primary" size="md">
                  <ScanLine className="w-3.5 h-3.5" />
                  ANPR Scan
                </Button>
              </Link>
            </>
          }
        />

        {error && (
          <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading facility telemetry..." />
        ) : (
          <>
            {/* Primary Operational KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <MetricCard
                title="Registered Vehicles"
                value={snapshot?.registeredVehicles ?? 0}
                subtext="Org-scoped registry"
                icon={Car}
                accent="teal"
              />
              <MetricCard
                title="Vehicles Inside"
                value={snapshot?.vehiclesInside ?? 0}
                subtext={`${snapshot?.inboundEntries ?? 0} in / ${snapshot?.outboundExits ?? 0} out`}
                icon={CarFront}
                accent="success"
              />
              <MetricCard
                title="Parking Available"
                value={`${parking.availableSlots ?? 0} / ${parking.totalSlots ?? 0}`}
                subtext={`${parking.occupancyRate ?? 0}% occupancy (${parking.reservedSlots ?? 0} reserved)`}
                icon={ParkingSquare}
                accent="neutral"
              />
              <MetricCard
                title="Active Alerts"
                value={snapshot?.activeAlerts ?? 0}
                subtext={`${snapshot?.criticalAlerts ?? 0} critical open`}
                icon={ShieldAlert}
                accent={(snapshot?.activeAlerts ?? 0) > 0 ? 'danger' : 'neutral'}
              />
              <MetricCard
                title="Camera Fleet"
                value={`${cameras.online ?? 0} / ${cameras.total ?? 0}`}
                subtext={`${cameras.degraded ?? 0} degraded, ${cameras.offline ?? 0} offline`}
                icon={Video}
                accent={(cameras.offline ?? 0) > 0 ? 'warning' : 'teal'}
              />
            </div>

            {/* Middle Row: Throughput Chart + AI/System Readiness */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <Panel className="lg:col-span-7 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">Gate Throughput Distribution</h2>
                    <p className="text-xs text-[#64748B]">2-hour interval inbound vs outbound movements</p>
                  </div>
                  <span className="text-xs font-mono-num text-[#475569]">
                    {anpr.allowedDecisions ?? 0} allowed · {anpr.deniedDecisions ?? 0} denied
                  </span>
                </div>

                {!hasThroughput ? (
                  <EmptyState
                    icon={Activity}
                    title="No Gate Movements Recorded"
                    description="Vehicle entry and exit movements will plot here automatically as gates process traffic."
                    className="my-0 border-0 py-8"
                  />
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={throughput} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" vertical={false} />
                        <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E6EC',
                            borderRadius: '6px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="inbound" name="Entries" fill="#0F766E" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="outbound" name="Exits" fill="#64748B" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>

              <Panel className="lg:col-span-5 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">AI & System Readiness</h2>
                    <p className="text-xs text-[#64748B]">Measured pipeline & persistence diagnostics</p>
                  </div>
                  <StatusBadge status={health?.status || 'OPERATIONAL'} size="sm" />
                </div>

                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E6EC]">
                    <span className="flex items-center gap-2 font-medium text-[#334155]">
                      <Cpu className="w-3.5 h-3.5 text-[#0F766E]" />
                      YOLOv8 + OpenCV Detector
                    </span>
                    <span className="font-mono-num text-[#0F172A]">
                      {detComp.yolo_ready ? 'READY' : detComp.ready ? 'OPENCV' : 'INIT'} · {detComp.device || 'CPU'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E6EC]">
                    <span className="flex items-center gap-2 font-medium text-[#334155]">
                      <ScanLine className="w-3.5 h-3.5 text-[#0F766E]" />
                      EasyOCR Engine
                    </span>
                    <span className="font-mono-num text-[#0F172A]">
                      {ocrComp.easyocr_ready ? 'READY' : 'LOADING'} · {ocrComp.device || 'CPU'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E6EC]">
                    <span className="flex items-center gap-2 font-medium text-[#334155]">
                      <Database className="w-3.5 h-3.5 text-[#0F766E]" />
                      Database ({dbComp.engine || 'PostgreSQL'})
                    </span>
                    <span className="font-mono-num text-[#0F172A]">
                      {dbComp.connected ? `${dbComp.latency_ms ?? 0} ms` : 'OFFLINE'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 rounded-md border border-[#E2E6EC]">
                      <div className="text-[11px] text-[#64748B]">ANPR Scans</div>
                      <div className="text-base font-semibold text-[#0F172A] font-mono-num mt-0.5">
                        {anpr.totalScans ?? 0}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-md border border-[#E2E6EC]">
                      <div className="text-[11px] text-[#64748B]">Avg Inference</div>
                      <div className="text-base font-semibold text-[#0F172A] font-mono-num mt-0.5">
                        {anpr.averageLatencyMs ? `${anpr.averageLatencyMs} ms` : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>
            </div>

            {/* Bottom Row: Parking Priority Occupancy + Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <Panel className="lg:col-span-5 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">Priority Parking Allocation</h2>
                    <p className="text-xs text-[#64748B]">Emergency → Accessible → EV → VIP → Staff → Standard</p>
                  </div>
                  <Link to="/app/parking" className="text-xs font-medium text-[#0F766E] hover:underline inline-flex items-center gap-1">
                    Manage
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {(parking.totalSlots ?? 0) === 0 ? (
                  <EmptyState
                    icon={ParkingSquare}
                    title="No Parking Slots Configured"
                    description="Create a parking area and slots to track priority bay occupancy."
                    className="my-0 border-0 py-6"
                  />
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {(parking.priorityOrder || ['EMERGENCY', 'ACCESSIBLE', 'EV', 'VIP', 'STAFF', 'STANDARD']).map((cls) => {
                      const row = byClass[cls] || { total: 0, occupied: 0, available: 0 };
                      const pct = row.total > 0 ? Math.round((row.occupied / row.total) * 100) : 0;
                      return (
                        <div key={cls} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#334155]">{cls}</span>
                            <span className="font-mono-num text-[#64748B]">
                              {row.occupied} occ / {row.available} avail ({row.total} total)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                            <div
                              className="h-full bg-[#0F766E] transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>

              <Panel className="lg:col-span-7 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">Recent Operational Activity</h2>
                    <p className="text-xs text-[#64748B]">Latest persisted access, movement, and alert events</p>
                  </div>
                  <Link to="/app/entry-exit" className="text-xs font-medium text-[#0F766E] hover:underline inline-flex items-center gap-1">
                    Full Log
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <Table containerClassName="border-0">
                  <TableHeader>
                    <tr>
                      <TableHead>Domain</TableHead>
                      <TableHead>Plate</TableHead>
                      <TableHead>Event</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Time</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {feed.length === 0 ? (
                      <TableEmpty colSpan={5} message="No operational events recorded yet." />
                    ) : (
                      feed.map((item) => (
                        <TableRow key={`${item.domain}-${item.id}`}>
                          <TableCell className="text-xs font-medium text-[#475569]">{item.domain}</TableCell>
                          <TableCell className="font-plate text-xs">{item.plateNumber || '—'}</TableCell>
                          <TableCell className="text-xs text-[#0F172A] max-w-[220px] truncate">{item.title}</TableCell>
                          <TableCell>
                            <StatusBadge status={item.status} size="sm" />
                          </TableCell>
                          <TableCell className="text-xs text-[#64748B] font-mono-num">
                            {item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : '—'}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Panel>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default DashboardView;
