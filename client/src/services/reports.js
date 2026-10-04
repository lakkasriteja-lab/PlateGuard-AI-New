import apiClient from './api';

/**
 * Audit Reports & Telemetry Export Service
 */
export const reportsService = {
  /**
   * Fetch filterable historical audit trail
   */
  getAuditLogs: async (params = {}) => {
    return await apiClient.get('/reports/audit-logs', { params });
  },

  /**
   * Request server-side CSV export stream
   */
  exportCsv: async (params = {}) => {
    return await apiClient.get('/reports/export/csv', {
      params,
      responseType: 'blob',
    });
  },

  /**
   * Fetch rollup KPI metrics and telemetry
   */
  getTelemetrySummary: async () => {
    return await apiClient.get('/reports/telemetry-summary');
  },
};

export default reportsService;
