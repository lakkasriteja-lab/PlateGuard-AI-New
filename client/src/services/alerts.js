import securityService from './security.js';

export const alertsService = {
  getAlerts: (params = {}) => securityService.getAlerts(params),
  getMetrics: () => securityService.getAlertMetrics(),
  updateStatus: (alertId, payload) => securityService.updateAlertStatus(alertId, payload),
};

export default alertsService;
