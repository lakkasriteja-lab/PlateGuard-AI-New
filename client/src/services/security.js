import apiClient from './api.js';

export const ALERT_STATUSES = ['NEW', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED'];
export const ALERT_SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export const securityService = {
  getAlerts: async ({ status = 'ALL', severity = 'ALL', eventType = 'ALL', limit = 50, offset = 0 } = {}) => {
    const params = { limit, offset };
    if (status && status !== 'ALL') params.status = status;
    if (severity && severity !== 'ALL') params.severity = severity;
    if (eventType && eventType !== 'ALL') params.event_type = eventType;
    return await apiClient.get('/alerts', { params });
  },

  getAlertMetrics: async () => {
    return await apiClient.get('/alerts/metrics/summary');
  },

  createAlert: async (payload) => {
    return await apiClient.post('/alerts', payload);
  },

  updateAlertStatus: async (alertId, { status, investigationNotes = null, assignedTo = null }) => {
    return await apiClient.patch(`/alerts/${alertId}/status`, {
      status,
      investigation_notes: investigationNotes,
      assigned_to: assignedTo,
    });
  },
};

export default securityService;
