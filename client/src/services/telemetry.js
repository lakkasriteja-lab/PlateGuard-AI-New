import apiClient, { getServerRootUrl } from './api.js';

export const TIME_RANGES = {
  TODAY: 'TODAY',
  YESTERDAY: 'YESTERDAY',
  LAST_7_DAYS: '7_DAYS',
  LAST_30_DAYS: '30_DAYS',
  ALL: 'ALL',
};

export const telemetryService = {
  getOperationalSnapshot: async (timeFilter = 'TODAY') => {
    return await apiClient.get('/telemetry/snapshot', { params: { time_filter: timeFilter } });
  },

  getThroughputMetrics: async (timeFilter = 'TODAY') => {
    return await apiClient.get('/telemetry/throughput', { params: { time_filter: timeFilter } });
  },

  getGateActivity: async (timeFilter = 'TODAY') => {
    return await apiClient.get('/telemetry/gate-activity', { params: { time_filter: timeFilter } });
  },

  getLiveActivityFeed: async (limit = 20) => {
    return await apiClient.get('/telemetry/feed', { params: { limit } });
  },

  getAnalytics: async (timeFilter = '7_DAYS') => {
    return await apiClient.get('/telemetry/analytics', { params: { time_filter: timeFilter } });
  },

  getSystemHealth: async () => {
    const res = await fetch(`${getServerRootUrl()}/health`);
    if (!res.ok) throw new Error('Health check failed');
    return await res.json();
  },
};

export default telemetryService;
