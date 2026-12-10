import apiClient, { getServerRootUrl } from './api.js';
import { normalizePlateString } from './vehicles.js';

export const anprService = {
  normalizePlate: normalizePlateString,

  getConfidenceCategory: (scoreInput) => {
    const score = Number(scoreInput) || 0;
    if (score >= 90) {
      return { level: 'HIGH', label: 'High Confidence', variant: 'success' };
    }
    if (score >= 70) {
      return { level: 'MEDIUM', label: 'Medium Confidence', variant: 'warning' };
    }
    return { level: 'LOW', label: 'Low Confidence', variant: 'danger' };
  },

  checkAIHealth: async () => {
    try {
      const data = await apiClient.get('/anpr/status');
      return {
        online: true,
        status: data.status,
        detector: data.detector,
        ocr_engine: data.ocr_engine,
        device: data.device || 'CPU',
      };
    } catch {
      return { online: false, status: 'OFFLINE', device: 'OFFLINE' };
    }
  },

  getSystemHealth: async () => {
    const res = await fetch(`${getServerRootUrl()}/health`);
    if (!res.ok) throw new Error('Health endpoint unavailable');
    return await res.json();
  },

  scanAndProcess: async ({
    imageFile,
    gateId = 'MAIN_GATE',
    gateName = 'Main Entrance Terminal',
    lane = 'Lane 1',
    direction = 'IN',
    cameraId = null,
    autoProcessMovement = false,
  }) => {
    const formData = new FormData();
    formData.append('file', imageFile);
    formData.append('gate_id', gateId);
    formData.append('gate_name', gateName);
    formData.append('lane', lane);
    formData.append('direction', direction);
    if (cameraId) formData.append('camera_id', cameraId);
    formData.append('auto_process_movement', String(Boolean(autoProcessMovement)));

    return await apiClient.post('/anpr/scan-and-process', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    });
  },

  getHistory: async (limit = 50, offset = 0) => {
    return await apiClient.get('/anpr/history', { params: { limit, offset } });
  },
};

export default anprService;
