import apiClient from './api';

/**
 * Reproducible IEEE Research Evaluation & Benchmark Service
 */
export const evaluationService = {
  getLatest: async () => {
    return await apiClient.get('/evaluation/latest');
  },

  listRuns: async () => {
    const res = await apiClient.get('/evaluation/runs');
    return res?.runs || [];
  },

  getRun: async (runId) => {
    return await apiClient.get(`/evaluation/runs/${runId}`);
  },

  getStatus: async (runId) => {
    return await apiClient.get(`/evaluation/status/${runId}`);
  },

  startRun: async (payload = { profile: 'standard', run_tests: true }) => {
    return await apiClient.post('/evaluation/run', payload, { timeout: 30000 });
  },

  downloadReport: async (runId, format = 'json') => {
    return await apiClient.get(`/evaluation/report/${runId}`, {
      params: { format },
      responseType: 'blob',
    });
  },
};

export default evaluationService;
