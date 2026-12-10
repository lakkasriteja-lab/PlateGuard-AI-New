import apiClient from './api.js';

export const SLOT_TYPES = [
  { id: 'EMERGENCY', label: 'Emergency', priority: 1 },
  { id: 'ACCESSIBLE', label: 'Accessible', priority: 2 },
  { id: 'EV', label: 'EV Charging', priority: 3 },
  { id: 'VIP', label: 'VIP', priority: 4 },
  { id: 'STAFF', label: 'Staff', priority: 5 },
  { id: 'STANDARD', label: 'Standard', priority: 6 },
];

export const SLOT_STATUSES = [
  { id: 'AVAILABLE', label: 'Available' },
  { id: 'OCCUPIED', label: 'Occupied' },
  { id: 'RESERVED', label: 'Reserved' },
  { id: 'OUT_OF_SERVICE', label: 'Out of Service' },
];

export const parkingService = {
  getAreas: async () => {
    return await apiClient.get('/parking/areas');
  },

  createArea: async (payload) => {
    return await apiClient.post('/parking/areas', {
      name: payload.name,
      location: payload.location || 'Main Campus',
      total_slots: Number(payload.totalSlots || 20),
      enabled: payload.enabled !== false,
    });
  },

  getSlots: async (filters = {}) => {
    const params = {};
    if (filters.parkingAreaId && filters.parkingAreaId !== 'ALL') params.parking_area_id = filters.parkingAreaId;
    if (filters.zone && filters.zone !== 'ALL') params.zone = filters.zone;
    if (filters.status && filters.status !== 'ALL') params.status = filters.status;
    if (filters.slotType && filters.slotType !== 'ALL') params.slot_type = filters.slotType;
    return await apiClient.get('/parking/slots', { params });
  },

  createSlot: async (payload) => {
    return await apiClient.post('/parking/slots', {
      parking_area_id: payload.parkingAreaId,
      slot_number: payload.slotNumber,
      floor: payload.floor || 'G',
      zone: payload.zone || 'Zone A',
      slot_type: payload.slotType || 'STANDARD',
      status: payload.status || 'AVAILABLE',
      notes: payload.notes || null,
    });
  },

  updateSlot: async (slotId, payload) => {
    return await apiClient.patch(`/parking/slots/${slotId}`, payload);
  },

  getStats: async () => {
    return await apiClient.get('/parking/stats');
  },

  allocateSlot: async ({ plateNumber, parkingAreaId = null, preferredSlotId = null, slotType = null, notes = null }) => {
    return await apiClient.post('/parking/allocate', {
      plate_number: plateNumber,
      parking_area_id: parkingAreaId,
      preferred_slot_id: preferredSlotId,
      slot_type: slotType,
      notes,
    });
  },

  releaseSlot: async ({ slotId = null, plateNumber = null }) => {
    return await apiClient.post('/parking/release', {
      slot_id: slotId,
      plate_number: plateNumber,
    });
  },

  getEvents: async (limit = 50, offset = 0) => {
    return await apiClient.get('/parking/events', { params: { limit, offset } });
  },

  getTariffs: async () => {
    return await apiClient.get('/parking/tariffs');
  },

  upsertTariff: async (vehicleType, payload) => {
    return await apiClient.put(`/parking/tariffs/${vehicleType}`, payload);
  },
};

export default parkingService;
