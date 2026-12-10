import apiClient from './api.js';

export const ACCESS_LOCATIONS = [
  { id: 'MAIN_GATE', name: 'Main Entrance Terminal (Gate Alpha)', lanes: ['Lane 1', 'Lane 2'] },
  { id: 'NORTH_GATE', name: 'North Staff Terminal (Gate Bravo)', lanes: ['Lane 3'] },
  { id: 'SOUTH_GATE', name: 'South VIP / EV Corridor (Gate Charlie)', lanes: ['Lane 1'] },
  { id: 'SERVICE_GATE', name: 'Service & Logistics Dock (Gate Delta)', lanes: ['Dock 1'] },
  { id: 'EMERGENCY_GATE', name: 'Emergency Rapid Response Corridor', lanes: ['Priority 1'] },
];

export const accessService = {
  getPolicy: async () => {
    return await apiClient.get('/access/policy');
  },

  updatePolicy: async (payload) => {
    return await apiClient.put('/access/policy', payload);
  },

  evaluateAccess: async ({ plateNumber, gateId = 'MAIN_GATE', gateLane = 'Lane 1', cameraId = null, ocrConfidence = 95.0 }) => {
    return await apiClient.post('/access/evaluate', {
      plate_number: plateNumber,
      gate_id: gateId,
      gate_lane: gateLane,
      camera_id: cameraId,
      ocr_confidence: ocrConfidence,
    });
  },

  getEvents: async ({ decision = 'ALL', limit = 50, offset = 0 } = {}) => {
    const params = { limit, offset };
    if (decision && decision !== 'ALL') params.decision = decision;
    return await apiClient.get('/access/events', { params });
  },
};

export default accessService;
