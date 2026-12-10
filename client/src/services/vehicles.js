import apiClient from './api.js';

export const normalizePlateString = (plate) => {
  if (!plate) return '';
  return String(plate).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
};

const mapBackendVehicle = (v) => {
  if (!v) return null;
  return {
    id: v.id,
    plateNumber: v.plate_number || v.plateNumber,
    normalizedPlate: v.normalized_plate || v.normalizedPlate,
    vehicleType: v.vehicle_type || v.vehicleType || 'CAR',
    make: v.make || 'Unknown',
    model: v.model || 'Standard',
    color: v.color || 'Standard',
    manufacturingYear: v.manufacturing_year || v.manufacturingYear,
    ownerName: v.owner_name || v.ownerName || 'Registered Driver',
    ownerPhone: v.owner_phone || v.ownerPhone || '',
    department: v.department || 'General',
    organizationId: v.organization_id || v.organizationId,
    registrationStatus: v.registration_status || v.registrationStatus || 'REGISTERED',
    accessStatus: v.access_status || v.accessStatus || 'ACTIVE',
    category: v.category || 'EMPLOYEE',
    classification: v.classification || 'WHITELIST',
    presenceState: v.presence_state || v.presenceState || 'OUTSIDE',
    lastConfidence: v.last_confidence ?? v.lastConfidence ?? null,
    recognitionMetadata: v.recognition_metadata || v.recognitionMetadata || null,
    lastSeenAt: v.last_seen_at || v.lastSeenAt || null,
    lastCameraId: v.last_camera_id || v.lastCameraId || null,
    notes: v.notes || '',
    createdAt: v.created_at || v.createdAt,
    updatedAt: v.updated_at || v.updatedAt,
  };
};

export const vehiclesService = {
  normalizePlate: normalizePlateString,

  getVehicles: async (params = {}) => {
    const qParams = {};
    if (params.search) qParams.search = params.search;
    if (params.category && params.category !== 'ALL') qParams.category = params.category;
    if (params.classification && params.classification !== 'ALL') qParams.classification = params.classification;
    if (params.accessStatus && params.accessStatus !== 'ALL') qParams.access_status = params.accessStatus;
    if (params.vehicleType && params.vehicleType !== 'ALL') qParams.vehicle_type = params.vehicleType;
    if (params.registrationStatus && params.registrationStatus !== 'ALL') qParams.registration_status = params.registrationStatus;
    if (params.limit) qParams.limit = params.limit;
    if (params.offset !== undefined) qParams.offset = params.offset;

    const rows = await apiClient.get('/vehicles', { params: qParams });
    return Array.isArray(rows) ? rows.map(mapBackendVehicle) : [];
  },

  lookupByPlate: async (plate) => {
    const clean = normalizePlateString(plate);
    if (!clean) return null;
    try {
      const data = await apiClient.get(`/vehicles/lookup/${encodeURIComponent(clean)}`);
      return mapBackendVehicle(data);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },

  getVehicleById: async (id) => {
    const data = await apiClient.get(`/vehicles/${id}`);
    return mapBackendVehicle(data);
  },

  createVehicle: async (payload) => {
    const body = {
      plate_number: payload.plateNumber,
      vehicle_type: payload.vehicleType || 'CAR',
      make: payload.make || 'Unknown',
      model: payload.model || 'Standard',
      color: payload.color || 'Standard',
      manufacturing_year: payload.manufacturingYear ? Number(payload.manufacturingYear) : null,
      owner_name: payload.ownerName || 'Registered Driver',
      owner_phone: payload.ownerPhone || null,
      department: payload.department || 'General',
      category: payload.category || 'EMPLOYEE',
      registration_status: payload.registrationStatus || 'REGISTERED',
      access_status: payload.accessStatus || 'ACTIVE',
      classification: payload.classification || 'WHITELIST',
      notes: payload.notes || null,
    };
    const data = await apiClient.post('/vehicles', body);
    return mapBackendVehicle(data);
  },

  updateVehicle: async (id, payload) => {
    const body = {};
    if (payload.plateNumber !== undefined) body.plate_number = payload.plateNumber;
    if (payload.vehicleType !== undefined) body.vehicle_type = payload.vehicleType;
    if (payload.make !== undefined) body.make = payload.make;
    if (payload.model !== undefined) body.model = payload.model;
    if (payload.color !== undefined) body.color = payload.color;
    if (payload.manufacturingYear !== undefined) body.manufacturing_year = payload.manufacturingYear ? Number(payload.manufacturingYear) : null;
    if (payload.ownerName !== undefined) body.owner_name = payload.ownerName;
    if (payload.ownerPhone !== undefined) body.owner_phone = payload.ownerPhone;
    if (payload.department !== undefined) body.department = payload.department;
    if (payload.category !== undefined) body.category = payload.category;
    if (payload.registrationStatus !== undefined) body.registration_status = payload.registrationStatus;
    if (payload.accessStatus !== undefined) body.access_status = payload.accessStatus;
    if (payload.classification !== undefined) body.classification = payload.classification;
    if (payload.notes !== undefined) body.notes = payload.notes;

    const data = await apiClient.put(`/vehicles/${id}`, body);
    return mapBackendVehicle(data);
  },

  deleteVehicle: async (id) => {
    return await apiClient.delete(`/vehicles/${id}`);
  },
};

export default vehiclesService;
