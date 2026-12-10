import apiClient from './api.js';

export const entryExitService = {
  recordEntry: async ({ plateNumber, gateId = 'MAIN_GATE', gateName = 'Gate Alpha', lane = 'Lane 1', cameraId = null, ocrConfidence = 95.0 }) => {
    return await apiClient.post('/entry-exit/entry', {
      plate_number: plateNumber,
      gate_id: gateId,
      gate_name: gateName,
      lane,
      camera_id: cameraId,
      ocr_confidence: ocrConfidence,
    });
  },

  recordExit: async ({ plateNumber, gateId = 'EXIT_GATE', gateName = 'Gate Beta', lane = 'Lane 2', cameraId = null, ocrConfidence = 95.0 }) => {
    return await apiClient.post('/entry-exit/exit', {
      plate_number: plateNumber,
      gate_id: gateId,
      gate_name: gateName,
      lane,
      camera_id: cameraId,
      ocr_confidence: ocrConfidence,
    });
  },

  getActiveVehicles: async (limit = 100, offset = 0) => {
    return await apiClient.get('/entry-exit/active', { params: { limit, offset } });
  },

  getEvents: async ({ movementType = 'ALL', limit = 50, offset = 0 } = {}) => {
    const params = { limit, offset };
    if (movementType && movementType !== 'ALL') params.movement_type = movementType;
    return await apiClient.get('/entry-exit/events', { params });
  },

  getVehicleTimeline: async (plateNumber) => {
    return await apiClient.get(`/entry-exit/timeline/${encodeURIComponent(plateNumber)}`);
  },
};

export default entryExitService;
