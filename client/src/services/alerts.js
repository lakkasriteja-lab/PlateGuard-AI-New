import securityService from './security.js';

/**
 * Security Alerts & Incident Response Service (Phase 10 proxy)
 */
export const alertsService = {
  /**
   * Fetch active high-priority security alerts and flagged events
   */
  getAlerts: async (params = {}) => {
    const orgId = params.organizationId || params.orgId || 'org_nexus_01';
    return await securityService.getSecurityEvents(orgId, params);
  },

  /**
   * Acknowledge and resolve a security alert
   */
  acknowledgeAlert: async (alertId, notes = '', userId = 'operator_01', orgId = 'org_nexus_01') => {
    return await securityService.acknowledgeSecurityEvent(alertId, notes, userId, orgId);
  },

  /**
   * Resolve a security alert
   */
  resolveAlert: async (alertId, notes = '', userId = 'operator_01', orgId = 'org_nexus_01') => {
    return await securityService.resolveSecurityEvent(alertId, notes, userId, orgId);
  },

  /**
   * Get flagged / blacklisted vehicles watchlist
   */
  getWatchlist: async (orgId = 'org_nexus_01') => {
    return await securityService.getSecurityEvents(orgId, { eventType: 'WATCHLIST_VEHICLE' });
  },
};

export default alertsService;
