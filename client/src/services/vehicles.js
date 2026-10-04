import apiClient from './api.js';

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
    ownerName: v.owner_name || v.ownerName || 'Unregistered Driver',
    ownerPhone: v.owner_phone || v.ownerPhone,
    department: v.department || 'General',
    organizationId: v.organization_id || v.organizationId,
    registrationStatus: v.registration_status || v.registrationStatus || 'REGISTERED',
    accessStatus: v.access_status || v.accessStatus || 'ACTIVE',
    category: v.category || 'VISITOR',
    classification: v.classification || 'WHITELIST',
    notes: v.notes || '',
    createdAt: v.created_at || v.createdAt || new Date().toISOString(),
    updatedAt: v.updated_at || v.updatedAt || new Date().toISOString(),
  };
};

// Comprehensive Seed Vehicle Intelligence Records (Fictional Development Data)
const DEFAULT_VEHICLES = [
  {
    id: 'veh_nx_01',
    plateNumber: 'TS 09 AB 4821',
    normalizedPlate: 'TS09AB4821',
    vehicleType: 'CAR',
    make: 'Toyota',
    model: 'Innova Crysta 2.4 ZX',
    color: 'Pearl White',
    manufacturingYear: 2023,
    ownerName: 'Vikram Malhotra',
    ownerPhone: '+91 98490 12345',
    department: 'Executive Board',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'EMPLOYEE',
    classification: 'WHITELIST',
    notes: 'Permanent executive RFID & ANPR access permit. VIP bay authorization.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-01T10:30:00Z',
  },
  {
    id: 'veh_nx_02',
    plateNumber: 'DL 01 CZ 9999',
    normalizedPlate: 'DL01CZ9999',
    vehicleType: 'SUV',
    make: 'Mahindra',
    model: 'Scorpio-N Z8L 4x4',
    color: 'Stealth Black',
    manufacturingYear: 2022,
    ownerName: 'Unknown Driver / Flagged',
    ownerPhone: 'N/A',
    department: 'External Watchlist',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'RESTRICTED',
    category: 'OTHER',
    classification: 'BLACKLIST',
    notes: 'Flagged suspicious vehicle bulletin from City Traffic Dept. Immediate security notification on gate entry.',
    createdAt: '2026-01-20T11:15:00Z',
    updatedAt: '2026-08-15T14:20:00Z',
  },
  {
    id: 'veh_nx_03',
    plateNumber: 'MH 12 PK 3456',
    normalizedPlate: 'MH12PK3456',
    vehicleType: 'SUV',
    make: 'Hyundai',
    model: 'Creta SX(O)',
    color: 'Typhoon Silver',
    manufacturingYear: 2024,
    ownerName: 'Sanjay Deshmukh',
    ownerPhone: '+91 98220 54321',
    department: 'Enterprise Client Partner',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'VISITOR',
    classification: 'VISITOR',
    notes: 'Regular client consultant pass. Permitted in Zone B Four-Wheeler bays.',
    createdAt: '2026-02-05T09:45:00Z',
    updatedAt: '2026-09-05T16:10:00Z',
  },
  {
    id: 'veh_nx_04',
    plateNumber: 'KA 05 EV 2024',
    normalizedPlate: 'KA05EV2024',
    vehicleType: 'EV',
    make: 'Tata',
    model: 'Nexon EV Empowered+',
    color: 'Intense Teal',
    manufacturingYear: 2024,
    ownerName: 'Pooja Hegde',
    ownerPhone: '+91 94480 98765',
    department: 'Engineering VP / R&D',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'VIP',
    classification: 'VIP',
    notes: 'Priority Zone C fast EV charging bay reservation active.',
    createdAt: '2026-02-12T14:00:00Z',
    updatedAt: '2026-09-06T09:00:00Z',
  },
  {
    id: 'veh_nx_05',
    plateNumber: 'AP 28 TX 1122',
    normalizedPlate: 'AP28TX1122',
    vehicleType: 'CAR',
    make: 'Mercedes-Benz',
    model: 'E-Class E 220d',
    color: 'Obsidian Black',
    manufacturingYear: 2023,
    ownerName: 'K. Someshwar Rao',
    ownerPhone: '+91 98480 33445',
    department: 'Managing Director Office',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'VIP',
    classification: 'VIP',
    notes: 'Reserved VIP Bay A-01 with autonomous gate clearance.',
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-08-30T17:45:00Z',
  },
  {
    id: 'veh_nx_06',
    plateNumber: 'TN 07 BQ 5544',
    normalizedPlate: 'TN07BQ5544',
    vehicleType: 'VAN',
    make: 'Tata',
    model: 'Ace EV Delivery Van',
    color: 'Arctic White',
    manufacturingYear: 2022,
    ownerName: 'Express Logistics (Murugan)',
    ownerPhone: '+91 94440 77889',
    department: 'Supply Chain & Material Logistics',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'DELIVERY',
    classification: 'VISITOR',
    notes: 'Loading dock express access. Standard 45-minute delivery window.',
    createdAt: '2026-02-20T08:30:00Z',
    updatedAt: '2026-09-04T11:20:00Z',
  },
  {
    id: 'veh_nx_07',
    plateNumber: 'TS 08 CD 2190',
    normalizedPlate: 'TS08CD2190',
    vehicleType: 'BIKE',
    make: 'Royal Enfield',
    model: 'Hunter 350',
    color: 'Dapper Ash',
    manufacturingYear: 2023,
    ownerName: 'Aditya Roy',
    ownerPhone: '+91 98765 43210',
    department: 'Data Engineering / Floor 3',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'EMPLOYEE',
    classification: 'WHITELIST',
    notes: 'Zone A Two-Wheeler parking allocated.',
    createdAt: '2026-03-01T12:00:00Z',
    updatedAt: '2026-08-28T09:15:00Z',
  },
  {
    id: 'veh_nx_08',
    plateNumber: 'MH 04 ER 8820',
    normalizedPlate: 'MH04ER8820',
    vehicleType: 'CAR',
    make: 'Maruti Suzuki',
    model: 'Swift ZXi+',
    color: 'Solid Fire Red',
    manufacturingYear: 2021,
    ownerName: 'Rohan Deshmukh',
    ownerPhone: '+91 98220 11990',
    department: 'Operations & Facilities',
    organizationId: 'org_nexus_01',
    registrationStatus: 'INACTIVE',
    accessStatus: 'SUSPENDED',
    category: 'SERVICE',
    classification: 'WHITELIST',
    notes: 'Contract expired on August 31. Record maintained for audit history.',
    createdAt: '2026-01-18T15:30:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'veh_nx_09',
    plateNumber: 'TS 08 EM 9111',
    normalizedPlate: 'TS08EM9111',
    vehicleType: 'TRUCK',
    make: 'Force Motors',
    model: 'Traveller Ambulance Response',
    color: 'Emergency Red & White',
    manufacturingYear: 2023,
    ownerName: 'Nexus Emergency Response Unit',
    ownerPhone: '+91 91100 00108',
    department: 'Campus Safety & Health',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'EMERGENCY',
    classification: 'VIP',
    notes: 'Emergency quick response vehicle. 24/7 priority gate access.',
    createdAt: '2026-01-05T00:00:00Z',
    updatedAt: '2026-09-01T00:00:00Z',
  },
  {
    id: 'veh_nx_10',
    plateNumber: 'HR 26 DK 1001',
    normalizedPlate: 'HR26DK1001',
    vehicleType: 'SUV',
    make: 'Kia',
    model: 'Seltos GTX+ Dark Edition',
    color: 'Matte Graphite',
    manufacturingYear: 2023,
    ownerName: 'Karan Kapoor',
    ownerPhone: '+91 98110 55667',
    department: 'Tower B - Suite 402',
    organizationId: 'org_nexus_01',
    registrationStatus: 'PENDING',
    accessStatus: 'ACTIVE',
    category: 'RESIDENT',
    classification: 'WHITELIST',
    notes: 'New resident vehicle application pending document verification.',
    createdAt: '2026-09-02T13:40:00Z',
    updatedAt: '2026-09-02T13:40:00Z',
  },

  // Organization B (Apollo Health City) - Demonstrating Multi-Tenant Isolation
  {
    id: 'veh_ap_01',
    plateNumber: 'KA 03 AB 1234',
    normalizedPlate: 'KA03AB1234',
    vehicleType: 'CAR',
    make: 'Honda',
    model: 'City ZX e:HEV',
    color: 'Meteoroid Grey',
    manufacturingYear: 2023,
    ownerName: 'Dr. Aarav Sharma',
    ownerPhone: '+91 99001 22334',
    department: 'Cardiology Dept',
    organizationId: 'org_apollo_02',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'EMPLOYEE',
    classification: 'WHITELIST',
    notes: 'Chief Cardiologist. Doctor reserved parking bay.',
    createdAt: '2026-02-01T09:00:00Z',
    updatedAt: '2026-08-25T11:00:00Z',
  },
  {
    id: 'veh_ap_02',
    plateNumber: 'TS 09 AB 4821', // Same plate string as in org_nexus_01 to prove multi-tenant isolation!
    normalizedPlate: 'TS09AB4821',
    vehicleType: 'SUV',
    make: 'Tata',
    model: 'Harrier Fearless+',
    color: 'Sunlit Yellow',
    manufacturingYear: 2024,
    ownerName: 'Dr. Priya Nambiar',
    ownerPhone: '+91 98499 99887',
    department: 'Neurology Department',
    organizationId: 'org_apollo_02',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    category: 'EMPLOYEE',
    classification: 'WHITELIST',
    notes: 'Apollo Health doctor registration. Isolated tenant record.',
    createdAt: '2026-02-10T10:00:00Z',
    updatedAt: '2026-09-01T12:00:00Z',
  },
];

/**
 * Storage Helper
 */
const getStoredVehicles = () => {
  const saved = localStorage.getItem('plateguard_vehicles');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // fallback
    }
  }
  localStorage.setItem('plateguard_vehicles', JSON.stringify(DEFAULT_VEHICLES));
  return DEFAULT_VEHICLES;
};

const saveVehiclesToStore = (vehicles) => {
  localStorage.setItem('plateguard_vehicles', JSON.stringify(vehicles));
};

/**
 * Plate Normalization Helper
 */
export const normalizePlateString = (plate) => {
  if (!plate) return '';
  return String(plate).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
};

export const vehiclesService = {
  /**
   * Plate Normalization
   */
  normalizePlate: normalizePlateString,

  /**
   * Fetch vehicles with multi-tenant filtering, search, and classification filters
   * @param {Object} params - { orgId, search, category, registrationStatus, accessStatus, vehicleType }
   */
  getVehicles: async (params = {}) => {
    const options = typeof params === 'string' ? { orgId: params } : (params || {});
    const {
      orgId,
      search = '',
      category = 'ALL',
      registrationStatus = 'ALL',
      accessStatus = 'ALL',
      vehicleType = 'ALL',
    } = options;

    try {
      const qParams = {};
      if (search) qParams.search = search;
      if (category && category !== 'ALL') qParams.category = category;
      if (registrationStatus && registrationStatus !== 'ALL') qParams.registration_status = registrationStatus;
      if (accessStatus && accessStatus !== 'ALL') qParams.access_status = accessStatus;
      if (vehicleType && vehicleType !== 'ALL') qParams.vehicle_type = vehicleType;

      const remote = await apiClient.get('/vehicles', { params: qParams });
      if (Array.isArray(remote)) {
        return remote.map(mapBackendVehicle);
      }
    } catch {
      // Offline fallback
    }

    const allVehicles = getStoredVehicles();
    return allVehicles.filter((v) => {
      if (orgId && v.organizationId && v.organizationId !== orgId) {
        return false;
      }
      if (search && search.trim()) {
        const query = search.trim().toLowerCase();
        const normQuery = normalizePlateString(query);
        const plateMatch = (v.plateNumber || '').toLowerCase().includes(query) ||
          (v.normalizedPlate || '').includes(normQuery);
        const ownerMatch = (v.ownerName || '').toLowerCase().includes(query);
        const makeMatch = (v.make || '').toLowerCase().includes(query);
        const modelMatch = (v.model || '').toLowerCase().includes(query);
        const deptMatch = (v.department || '').toLowerCase().includes(query);
        const phoneMatch = (v.ownerPhone || '').toLowerCase().includes(query);
        if (!plateMatch && !ownerMatch && !makeMatch && !modelMatch && !deptMatch && !phoneMatch) {
          return false;
        }
      }
      if (category && category !== 'ALL' && v.category !== category) return false;
      if (registrationStatus && registrationStatus !== 'ALL' && v.registrationStatus !== registrationStatus) return false;
      if (accessStatus && accessStatus !== 'ALL' && v.accessStatus !== accessStatus) return false;
      if (vehicleType && vehicleType !== 'ALL' && v.vehicleType !== vehicleType) return false;
      return true;
    });
  },

  /**
   * Look up vehicle by normalized license plate string with organization awareness
   */
  lookupByPlate: async (plate, orgId) => {
    if (!plate) return null;
    const cleanQuery = normalizePlateString(plate);
    if (!cleanQuery) return null;

    try {
      const remote = await apiClient.get(`/vehicles/lookup/${cleanQuery}`);
      if (remote?.id) {
        return mapBackendVehicle(remote);
      }
    } catch {
      // Offline fallback
    }

    const list = getStoredVehicles();
    if (orgId) {
      const matchInOrg = list.find(
        (v) => v.organizationId === orgId && normalizePlateString(v.normalizedPlate || v.plateNumber) === cleanQuery
      );
      if (matchInOrg) return matchInOrg;
    }
    return list.find((v) => normalizePlateString(v.normalizedPlate || v.plateNumber) === cleanQuery) || null;
  },

  /**
   * Get single vehicle details by ID with optional org scope
   */
  getVehicleById: async (id, orgId) => {
    try {
      const remote = await apiClient.get(`/vehicles/${id}`);
      if (remote?.id) {
        return mapBackendVehicle(remote);
      }
    } catch {
      // Offline fallback
    }
    const list = getStoredVehicles();
    return list.find((v) => v.id === id && (!orgId || v.organizationId === orgId)) || null;
  },

  /**
   * Register a new vehicle to the intelligence registry
   */
  createVehicle: async (vehicleData, orgId = 'org_nexus_01') => {
    const rawPlate = (vehicleData.plateNumber || '').trim().toUpperCase();
    const normalized = normalizePlateString(rawPlate);
    const targetOrgId = vehicleData.organizationId || orgId || 'org_nexus_01';

    if (!rawPlate || !normalized) {
      throw new Error('A valid license plate number is required.');
    }
    if (!vehicleData.ownerName || !vehicleData.ownerName.trim()) {
      throw new Error('Owner or driver name is required.');
    }

    try {
      const payload = {
        plate_number: rawPlate,
        vehicle_type: vehicleData.vehicleType || 'CAR',
        make: vehicleData.make || 'Unknown',
        model: vehicleData.model || 'Standard',
        color: vehicleData.color || 'Standard',
        manufacturing_year: vehicleData.manufacturingYear ? Number(vehicleData.manufacturingYear) : null,
        owner_name: vehicleData.ownerName.trim(),
        owner_phone: vehicleData.ownerPhone,
        department: vehicleData.department || 'General',
        category: vehicleData.category || 'EMPLOYEE',
        registration_status: vehicleData.registrationStatus || 'REGISTERED',
        access_status: vehicleData.accessStatus || 'ACTIVE',
        classification: vehicleData.classification || 'WHITELIST',
        notes: vehicleData.notes || '',
      };
      const remote = await apiClient.post('/vehicles', payload);
      if (remote?.id) {
        const mapped = mapBackendVehicle(remote);
        const list = getStoredVehicles();
        saveVehiclesToStore([mapped, ...list]);
        return mapped;
      }
    } catch (err) {
      if (err.status === 409) {
        throw new Error(`This license plate (${rawPlate}) is already registered in this organization.`);
      }
    }

    const list = getStoredVehicles();
    const duplicateInOrg = list.find(
      (v) => v.organizationId === targetOrgId && normalizePlateString(v.normalizedPlate || v.plateNumber) === normalized
    );
    if (duplicateInOrg) {
      throw new Error(`This license plate (${rawPlate}) is already registered in this organization.`);
    }

    const nowIso = new Date().toISOString();
    const newVehicle = {
      id: `veh_${Date.now()}`,
      plateNumber: rawPlate,
      normalizedPlate: normalized,
      vehicleType: vehicleData.vehicleType || 'CAR',
      make: (vehicleData.make || '').trim() || 'Generic',
      model: (vehicleData.model || '').trim() || 'Standard',
      color: (vehicleData.color || '').trim() || 'Metallic Grey',
      manufacturingYear: vehicleData.manufacturingYear ? Number(vehicleData.manufacturingYear) : new Date().getFullYear(),
      ownerName: vehicleData.ownerName.trim(),
      ownerPhone: (vehicleData.ownerPhone || '').trim() || 'N/A',
      department: (vehicleData.department || '').trim() || 'General Access',
      organizationId: targetOrgId,
      registrationStatus: vehicleData.registrationStatus || 'REGISTERED',
      accessStatus: vehicleData.accessStatus || 'ACTIVE',
      category: vehicleData.category || 'EMPLOYEE',
      classification: vehicleData.category === 'VIP' ? 'VIP' : vehicleData.accessStatus === 'RESTRICTED' ? 'BLACKLIST' : vehicleData.category === 'VISITOR' ? 'VISITOR' : 'WHITELIST',
      notes: (vehicleData.notes || '').trim() || '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const updated = [newVehicle, ...list];
    saveVehiclesToStore(updated);
    return newVehicle;
  },

  /**
   * Update existing vehicle details
   * @param {string} id
   * @param {Object} vehicleData
   * @param {string} [orgId]
   */
  updateVehicle: async (id, vehicleData, orgId) => {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const list = getStoredVehicles();
    const existing = list.find((v) => v.id === id);

    if (!existing) {
      throw new Error(`Vehicle with ID ${id} not found in intelligence registry.`);
    }

    const targetOrgId = vehicleData.organizationId || existing.organizationId || orgId;

    // If plate changed, check duplicate inside target org
    if (vehicleData.plateNumber) {
      const newNorm = normalizePlateString(vehicleData.plateNumber);
      const duplicate = list.find(
        (v) => v.id !== id && v.organizationId === targetOrgId && normalizePlateString(v.normalizedPlate || v.plateNumber) === newNorm
      );
      if (duplicate) {
        throw new Error(`This license plate (${vehicleData.plateNumber}) is already registered to another vehicle in this organization.`);
      }
    }

    const updatedList = list.map((v) => {
      if (v.id === id) {
        const rawPlate = vehicleData.plateNumber ? vehicleData.plateNumber.trim().toUpperCase() : v.plateNumber;
        const normalized = normalizePlateString(rawPlate);
        const accessStatus = vehicleData.accessStatus || v.accessStatus || 'ACTIVE';
        const category = vehicleData.category || v.category || 'EMPLOYEE';

        return {
          ...v,
          ...vehicleData,
          id: v.id,
          plateNumber: rawPlate,
          normalizedPlate: normalized,
          organizationId: targetOrgId,
          accessStatus,
          category,
          classification: category === 'VIP' ? 'VIP' : accessStatus === 'RESTRICTED' ? 'BLACKLIST' : category === 'VISITOR' ? 'VISITOR' : 'WHITELIST',
          updatedAt: new Date().toISOString(),
        };
      }
      return v;
    });

    saveVehiclesToStore(updatedList);
    return updatedList.find((v) => v.id === id);
  },

  /**
   * Change vehicle registration status (e.g. REGISTERED, PENDING, INACTIVE)
   */
  setRegistrationStatus: async (id, registrationStatus, orgId) => {
    return vehiclesService.updateVehicle(id, { registrationStatus }, orgId);
  },

  /**
   * Change vehicle access status (e.g. ACTIVE, SUSPENDED, RESTRICTED)
   */
  setAccessStatus: async (id, accessStatus, orgId) => {
    return vehiclesService.updateVehicle(id, { accessStatus }, orgId);
  },

  /**
   * Soft inactivate or delete vehicle from directory
   * By default switches registration to INACTIVE to preserve intelligence records.
   */
  deleteVehicle: async (id, orgId, permanent = false) => {
    const list = getStoredVehicles();
    if (permanent) {
      const filtered = list.filter((v) => v.id !== id);
      saveVehiclesToStore(filtered);
      return true;
    }

    // Soft delete: mark as INACTIVE & SUSPENDED
    const updated = list.map((v) => (v.id === id ? { ...v, registrationStatus: 'INACTIVE', accessStatus: 'SUSPENDED', updatedAt: new Date().toISOString() } : v));
    saveVehiclesToStore(updated);
    return true;
  },

  /**
   * Compute vehicle intelligence metrics & linked recognition history
   * @param {string} vehicleId
   * @param {string} [orgId]
   */
  getVehicleIntelligence: async (vehicleId, orgId) => {
    const vehicle = await vehiclesService.getVehicleById(vehicleId, orgId);
    if (!vehicle) return null;

    // Pull recognition history from localStorage
    let recognitionHistory = [];
    try {
      const savedHist = localStorage.getItem('plateguard_recognition_history');
      if (savedHist) {
        recognitionHistory = JSON.parse(savedHist);
      }
    } catch {
      recognitionHistory = [];
    }

    // Filter recognition events matching this vehicle's plate
    const matchedEvents = recognitionHistory.filter((rec) => {
      const normRec = normalizePlateString(rec.normalizedPlate || rec.plateNumber);
      return normRec === vehicle.normalizedPlate;
    });

    const totalRecognitions = matchedEvents.length;
    const latestEvent = matchedEvents[0] || null;

    return {
      vehicle,
      totalRecognitions,
      lastDetected: latestEvent ? latestEvent.timestamp : 'Not detected yet',
      lastSource: latestEvent ? latestEvent.source : 'N/A',
      latestConfidence: latestEvent ? latestEvent.confidence : null,
      recentEvents: matchedEvents.slice(0, 5),
    };
  },

  /**
   * Reset vehicles to default seed data (useful for testing)
   */
  resetToDefault: () => {
    saveVehiclesToStore(DEFAULT_VEHICLES);
    return DEFAULT_VEHICLES;
  },
};

export default vehiclesService;
