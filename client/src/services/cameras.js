import apiClient from './api.js';

export const camerasService = {
  getCameras: async () => {
    return await apiClient.get('/cameras');
  },

  getTelemetrySummary: async () => {
    return await apiClient.get('/cameras/telemetry/summary');
  },

  getCamera: async (cameraId) => {
    return await apiClient.get(`/cameras/${cameraId}`);
  },

  createCamera: async (payload) => {
    return await apiClient.post('/cameras', {
      name: payload.name,
      location: payload.location || 'Main Entrance',
      gate_id: payload.gateId || 'MAIN_GATE',
      lane: payload.lane || 'Lane 1',
      direction: payload.direction || 'IN',
      camera_type: payload.cameraType || 'ENTRY',
      source_type: payload.sourceType || 'SIMULATED',
      stream_url: payload.streamUrl || 'software://test-stream',
      enabled: payload.enabled !== false,
      inference_enabled: payload.inferenceEnabled !== false,
      target_inference_fps: Number(payload.targetInferenceFps || 3),
      display_fps: Number(payload.displayFps || 30),
      queue_capacity: Number(payload.queueCapacity || 10),
    });
  },

  updateCamera: async (cameraId, payload) => {
    return await apiClient.put(`/cameras/${cameraId}`, payload);
  },

  ingestTestFrame: async (cameraId, { plateNumber = null, latencyMs = 32.0, forceSample = true, autoProcess = true } = {}) => {
    return await apiClient.post(`/cameras/${cameraId}/ingest-frame`, {
      plate_number: plateNumber,
      latency_ms: latencyMs,
      force_sample: forceSample,
      auto_process: autoProcess,
    });
  },

  simulateBurst: async (cameraId, frameCount = 15) => {
    return await apiClient.post(`/cameras/${cameraId}/simulate-burst`, {
      frame_count: frameCount,
      force_sample: true,
    });
  },

  deleteCamera: async (cameraId) => {
    return await apiClient.delete(`/cameras/${cameraId}`);
  },
};

export default camerasService;
