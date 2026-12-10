import apiClient from './api.js';

export const auditService = {
  getAuditLogs: async ({ category = 'ALL', action = 'ALL', limit = 50, offset = 0 } = {}) => {
    const params = { limit, offset };
    if (category && category !== 'ALL') params.category = category;
    if (action && action !== 'ALL') params.action = action;
    return await apiClient.get('/audit', { params });
  },

  getSummary: async () => {
    return await apiClient.get('/audit/summary');
  },
};

export default auditService;
