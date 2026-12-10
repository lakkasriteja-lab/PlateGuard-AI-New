import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, RefreshCw, Car, Clock, IndianRupee, ScanLine } from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import AppLayout from '../../components/app/AppLayout';
import { PageHeader, Panel, MetricCard, Button, Select, EmptyState, LoadingState } from '../../components/ui';
import telemetryService, { TIME_RANGES } from '../../services/telemetry';
import { useToast } from '../../context/ToastContext';

const CHART_COLORS = ['#0F766E', '#334155', '#0D9488', '#64748B', '#B45309', '#475569'];

export const AnalyticsView = () => {
  const { error: showError } = useToast();
  const [timeFilter, setTimeFilter] = useState(TIME_RANGES.LAST_7_DAYS);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [throughput, setThroughput] = useState([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [anData, tpData] = await Promise.all([
        telemetryService.getAnalytics(timeFilter),
        telemetryService.getThroughputMetrics(timeFilter),
      ]);
      setAnalytics(anData);
      setThroughput(Array.isArray(tpData) ? tpData : []);
    } catch (err) {
      showError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [timeFilter, showError]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Operational Analytics"
          description="Database-computed recognition confidence distributions, fleet composition, dwell metrics, and gate throughput."
          actions={
            <>
              <div className="w-40">
                <Select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  options={[
                    { value: TIME_RANGES.TODAY, label: 'Today' },
                    { value: TIME_RANGES.LAST_7_DAYS, label: 'Last 7 Days' },
                    { value: TIME_RANGES.LAST_30_DAYS, label: 'Last 30 Days' },
                    { value: TIME_RANGES.ALL, label: 'All Time' },
                  ]}
                />
              </div>
              <Button variant="secondary" size="md" onClick={loadAnalytics}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
            </>
          }
        />

        {loading ? (
          <LoadingState skeletonRows={4} message="Computing analytics..." />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <MetricCard
                title="Registered Fleet"
                value={analytics?.totalRegisteredVehicles ?? 0}
                icon={Car}
                accent="teal"
              />
              <MetricCard
                title="ANPR Recognitions"
                value={analytics?.totalRecognitions ?? 0}
                icon={ScanLine}
                accent="neutral"
              />
              <MetricCard
                title="Average Dwell"
                value={`${analytics?.avgDwellMinutes ?? 0} min`}
                icon={Clock}
                accent="neutral"
              />
              <MetricCard
                title="Parking Revenue"
                value={`₹${(analytics?.totalParkingRevenue ?? 0).toFixed(2)}`}
                icon={IndianRupee}
                accent="success"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Confidence Histogram */}
              <Panel className="p-4 flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-[#0F172A]">OCR Confidence Distribution</h2>
                {(analytics?.totalRecognitions ?? 0) === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No Recognition Data"
                    description="Run ANPR scans to populate real confidence buckets."
                    className="border-0 my-0 py-6"
                  />
                ) : (
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.confidenceDistribution || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" vertical={false} />
                        <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="count" name="Scans" fill="#0F766E" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>

              {/* Fleet Breakdown */}
              <Panel className="p-4 flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-[#0F172A]">Registered Vehicle Classes</h2>
                {(analytics?.vehicleTypeBreakdown?.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={Car}
                    title="No Vehicles Registered"
                    description="Register vehicles to view genuine class distribution."
                    className="border-0 my-0 py-6"
                  />
                ) : (
                  <div className="h-60 flex items-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.vehicleTypeBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {analytics.vehicleTypeBreakdown.map((entry, idx) => (
                            <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>
            </div>

            {/* Hourly Throughput */}
            <Panel className="p-4 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">Inbound & Outbound Gate Throughput</h2>
              {!throughput.some((t) => t.total > 0) ? (
                <EmptyState
                  icon={BarChart3}
                  title="No Gate Throughput Yet"
                  description="Entry and exit events in the selected period will appear here."
                  className="border-0 my-0 py-6"
                />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={throughput}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" vertical={false} />
                      <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="inbound" name="Inbound" fill="#0F766E" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="outbound" name="Outbound" fill="#64748B" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default AnalyticsView;
