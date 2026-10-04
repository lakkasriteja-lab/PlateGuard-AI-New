/**
 * PlateGuard AI — Smart Parking & Vehicle-Aware Occupancy Service Layer
 *
 * NOTE: This service establishes the intelligent parking management layer of PlateGuard AI.
 * It connects parking slots, vehicle intelligence entities, license plates, entry/exit timestamps,
 * duration tracking, and immutable parking events while enforcing strict multi-tenant organization isolation.
 *
 * Prepared for future FastAPI + PostgreSQL endpoint binding:
 *   GET    /api/v1/parking/areas?organization_id={orgId}
 *   POST   /api/v1/parking/areas
 *   GET    /api/v1/parking/slots?organization_id={orgId}&area_id={area}&zone={z}&floor={f}&status={s}&type={t}
 *   POST   /api/v1/parking/slots
 *   POST   /api/v1/parking/slots/{id}/assign
 *   POST   /api/v1/parking/slots/{id}/release
 *   POST   /api/v1/parking/recommend
 *   GET    /api/v1/parking/stats?organization_id={orgId}&area_id={area}
 *   GET    /api/v1/parking/events?organization_id={orgId}&slot_id={slot}&plate={plate}
 */

import vehiclesService from './vehicles.js';

// Valid Slot Types & Statuses
export const SLOT_TYPES = [
  { id: 'STANDARD', label: 'Standard Four-Wheeler', badgeVariant: 'primary' },
  { id: 'VIP', label: 'VIP Executive Bay', badgeVariant: 'cyan' },
  { id: 'STAFF', label: 'Authorized Staff Bay', badgeVariant: 'secondary' },
  { id: 'EV', label: 'EV Charging Station', badgeVariant: 'success' },
  { id: 'ACCESSIBLE', label: 'Accessible / Disabled', badgeVariant: 'warning' },
  { id: 'RESERVED', label: 'Dedicated Reserved', badgeVariant: 'outline' },
  { id: 'EMERGENCY', label: 'Emergency Rapid Bay', badgeVariant: 'danger' },
];

export const SLOT_STATUSES = [
  { id: 'AVAILABLE', label: 'Available (Open)', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  { id: 'OCCUPIED', label: 'Occupied', color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/30' },
  { id: 'RESERVED', label: 'Reserved', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
  { id: 'OUT_OF_SERVICE', label: 'Out of Service', color: 'text-slate-400', bg: 'bg-slate-500/10 border-slate-500/30' },
];

// Pre-seeded Parking Areas per Organization
const DEFAULT_PARKING_AREAS = [
  {
    parkingAreaId: 'area_nx_ground',
    organizationId: 'org_nexus_01',
    name: 'Ground Tech Bay (Campus Alpha)',
    location: 'North Perimeter, Gate 1 & 2',
    totalSlots: 36,
    availableSlots: 26,
    occupiedSlots: 7,
    reservedSlots: 2,
    disabledSlots: 1,
    enabled: true,
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T12:00:00Z',
  },
  {
    parkingAreaId: 'area_nx_tower',
    organizationId: 'org_nexus_01',
    name: 'North Multi-Level Tower Deck',
    location: 'Tower B Multi-Tier Facility',
    totalSlots: 48,
    availableSlots: 37,
    occupiedSlots: 8,
    reservedSlots: 2,
    disabledSlots: 1,
    enabled: true,
    createdAt: '2026-01-20T08:00:00Z',
    updatedAt: '2026-09-06T12:00:00Z',
  },
  {
    parkingAreaId: 'area_apollo_deck',
    organizationId: 'org_apollo_02',
    name: 'Apollo Hospital Emergency & Staff Deck',
    location: 'Emergency Wing, Deck Level 1',
    totalSlots: 24,
    availableSlots: 18,
    occupiedSlots: 4,
    reservedSlots: 2,
    disabledSlots: 0,
    enabled: true,
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-09-06T12:00:00Z',
  },
];

// Pre-seeded Parking Slots
const DEFAULT_SLOTS = [
  // --- Area 1: Nexus Ground Tech Bay (36 Slots) ---
  // Zone A: Standard & Staff (Slots A-01 to A-12)
  {
    slotId: 'slot_nx_a01',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-01',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STAFF',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_01',
    normalizedPlate: 'TS09AB4821',
    entryRecognitionId: 'REC-2026-901',
    occupiedAt: new Date(Date.now() - 145 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Executive staff priority bay.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a02',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-02',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STAFF',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a03',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-03',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_03',
    normalizedPlate: 'MH12PK3456',
    entryRecognitionId: 'REC-2026-880',
    occupiedAt: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Client visitor parking allocation.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a04',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-04',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a05',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-05',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a06',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-06',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'ACCESSIBLE',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Wide bay ramp access.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a07',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-07',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a08',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-08',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'OUT_OF_SERVICE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Pavement resurfacing and sensor calibration in progress.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // Zone B: VIP & Executive (Slots B-01 to B-06)
  {
    slotId: 'slot_nx_b01',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'B-01',
    floor: 'Ground',
    zone: 'Zone B (VIP)',
    type: 'VIP',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_05',
    normalizedPlate: 'AP28TX1122',
    entryRecognitionId: 'REC-2026-875',
    occupiedAt: new Date(Date.now() - 210 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Managing Director dedicated bay.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_b02',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'B-02',
    floor: 'Ground',
    zone: 'Zone B (VIP)',
    type: 'VIP',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Executive board visitor bay.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_b03',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'B-03',
    floor: 'Ground',
    zone: 'Zone B (VIP)',
    type: 'RESERVED',
    status: 'RESERVED',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Reserved for Global Audit Delegation (Sept 6-8).',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_b04',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'B-04',
    floor: 'Ground',
    zone: 'Zone B (VIP)',
    type: 'VIP',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // Zone EV: EV Charging Stations (Slots EV-01 to EV-06)
  {
    slotId: 'slot_nx_ev01',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EV-01',
    floor: 'Ground',
    zone: 'Zone EV',
    type: 'EV',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_04',
    normalizedPlate: 'KA05EV2024',
    entryRecognitionId: 'REC-2026-900',
    occupiedAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: '50kW DC Fast Charging actively connected.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_ev02',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EV-02',
    floor: 'Ground',
    zone: 'Zone EV',
    type: 'EV',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '22kW AC Type-2 Charger.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_ev03',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EV-03',
    floor: 'Ground',
    zone: 'Zone EV',
    type: 'EV',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '22kW AC Type-2 Charger.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_ev04',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EV-04',
    floor: 'Ground',
    zone: 'Zone EV',
    type: 'EV',
    status: 'RESERVED',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Reserved for Fleet Shuttle EV.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // Zone E: Emergency Bay (Slots EMG-01 to EMG-02)
  {
    slotId: 'slot_nx_emg01',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EMG-01',
    floor: 'Ground',
    zone: 'Zone Emergency',
    type: 'EMERGENCY',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_06',
    normalizedPlate: 'TS10EM0108',
    entryRecognitionId: 'REC-2026-860',
    occupiedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Paramedic ambulance response staging.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_emg02',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'EMG-02',
    floor: 'Ground',
    zone: 'Zone Emergency',
    type: 'EMERGENCY',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Keep clear at all times for emergency first responders.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // Occupied slot with Unknown Vehicle (to test unknown vehicle handling)
  {
    slotId: 'slot_nx_a09',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-09',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'OCCUPIED',
    vehicleId: null,
    normalizedPlate: 'KA03MX7788',
    entryRecognitionId: 'REC-2026-899',
    occupiedAt: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Visitor vehicle without registered profile.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_a10',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotNumber: 'A-10',
    floor: 'Ground',
    zone: 'Zone A',
    type: 'STANDARD',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_08',
    normalizedPlate: 'HR26DK1001',
    entryRecognitionId: 'REC-2026-850',
    occupiedAt: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Operations logistics sedan.',
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // --- Area 2: Nexus North Multi-Level Tower Deck (Tower B) ---
  {
    slotId: 'slot_nx_t101',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_tower',
    slotNumber: 'L1-01',
    floor: 'Level 1',
    zone: 'Tower Deck L1',
    type: 'STAFF',
    status: 'OCCUPIED',
    vehicleId: 'veh_nx_07',
    normalizedPlate: 'DL08CK4321',
    entryRecognitionId: 'REC-2026-840',
    occupiedAt: new Date(Date.now() - 190 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Facilities management team.',
    createdAt: '2026-01-20T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_t102',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_tower',
    slotNumber: 'L1-02',
    floor: 'Level 1',
    zone: 'Tower Deck L1',
    type: 'STAFF',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-20T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_t201',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_tower',
    slotNumber: 'L2-01',
    floor: 'Level 2',
    zone: 'Tower Deck L2',
    type: 'STANDARD',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: '',
    createdAt: '2026-01-20T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_nx_t202',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_tower',
    slotNumber: 'L2-02',
    floor: 'Level 2',
    zone: 'Tower Deck L2',
    type: 'STANDARD',
    status: 'RESERVED',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Reserved for IT Infrastructure Vendor.',
    createdAt: '2026-01-20T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },

  // --- Area 3: Apollo Hospital Emergency & Staff Deck (org_apollo_02 Isolation) ---
  {
    slotId: 'slot_ap_01',
    organizationId: 'org_apollo_02',
    parkingAreaId: 'area_apollo_deck',
    slotNumber: 'MED-01',
    floor: 'Level 1',
    zone: 'Emergency Wing',
    type: 'EMERGENCY',
    status: 'OCCUPIED',
    vehicleId: 'veh_ap_01',
    normalizedPlate: 'TS07EM1000',
    entryRecognitionId: 'REC-AP-01',
    occupiedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    expectedExitAt: null,
    notes: 'Cardiac Emergency Unit Ambulance.',
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_ap_02',
    organizationId: 'org_apollo_02',
    parkingAreaId: 'area_apollo_deck',
    slotNumber: 'MED-02',
    floor: 'Level 1',
    zone: 'Emergency Wing',
    type: 'EMERGENCY',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Reserved for incoming trauma team.',
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
  {
    slotId: 'slot_ap_03',
    organizationId: 'org_apollo_02',
    parkingAreaId: 'area_apollo_deck',
    slotNumber: 'DOC-01',
    floor: 'Level 1',
    zone: 'Physicians Bay',
    type: 'STAFF',
    status: 'AVAILABLE',
    vehicleId: null,
    normalizedPlate: null,
    entryRecognitionId: null,
    occupiedAt: null,
    expectedExitAt: null,
    notes: 'Chief Medical Officer bay.',
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-09-06T08:00:00Z',
  },
];

// Pre-seeded Parking Events History
const DEFAULT_EVENTS = [
  {
    parkingEventId: 'EVT-PK-2026-001',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotId: 'slot_nx_a01',
    vehicleId: 'veh_nx_01',
    normalizedPlate: 'TS09AB4821',
    eventType: 'ENTRY',
    timestamp: new Date(Date.now() - 145 * 60 * 1000).toISOString(),
    durationMinutes: null,
    recognitionId: 'REC-2026-901',
    source: 'ANPR_AUTO',
    notes: 'Automated entry assignment after gate barrier clearance.',
  },
  {
    parkingEventId: 'EVT-PK-2026-002',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotId: 'slot_nx_ev01',
    vehicleId: 'veh_nx_04',
    normalizedPlate: 'KA05EV2024',
    eventType: 'ENTRY',
    timestamp: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    durationMinutes: null,
    recognitionId: 'REC-2026-900',
    source: 'ANPR_AUTO',
    notes: 'EV charging slot recommended and allocated.',
  },
  {
    parkingEventId: 'EVT-PK-2026-003',
    organizationId: 'org_nexus_01',
    parkingAreaId: 'area_nx_ground',
    slotId: 'slot_nx_a04',
    vehicleId: 'veh_nx_03',
    normalizedPlate: 'MH12PK3456',
    eventType: 'EXIT',
    timestamp: new Date(Date.now() - 250 * 60 * 1000).toISOString(),
    durationMinutes: 94,
    recognitionId: 'REC-2026-810',
    source: 'OPERATOR_MANUAL',
    notes: 'Previous parking session completed and slot released.',
  },
];

// Local Storage Helper Functions
const STORAGE_KEYS = {
  AREAS: 'plateguard_parking_areas',
  SLOTS: 'plateguard_parking_slots',
  EVENTS: 'plateguard_parking_events',
};

const getStoredAreas = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.AREAS);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.AREAS, JSON.stringify(DEFAULT_PARKING_AREAS));
  return DEFAULT_PARKING_AREAS;
};

const getStoredSlots = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.SLOTS);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(DEFAULT_SLOTS));
  return DEFAULT_SLOTS;
};

const getStoredEvents = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.EVENTS);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEFAULT_EVENTS));
  return DEFAULT_EVENTS;
};

export const parkingService = {
  /**
   * Recalculate area capacity metrics dynamically
   */
  _recalculateAreaMetrics: (parkingAreaId, organizationId) => {
    const slots = getStoredSlots().filter(
      (s) => s.organizationId === organizationId && s.parkingAreaId === parkingAreaId
    );
    const totalSlots = slots.length;
    const occupiedSlots = slots.filter((s) => s.status === 'OCCUPIED').length;
    const reservedSlots = slots.filter((s) => s.status === 'RESERVED').length;
    const disabledSlots = slots.filter((s) => s.status === 'OUT_OF_SERVICE').length;
    const availableSlots = slots.filter((s) => s.status === 'AVAILABLE').length;

    const areas = getStoredAreas();
    const updatedAreas = areas.map((a) => {
      if (a.parkingAreaId === parkingAreaId && a.organizationId === organizationId) {
        return {
          ...a,
          totalSlots,
          occupiedSlots,
          reservedSlots,
          disabledSlots,
          availableSlots,
          updatedAt: new Date().toISOString(),
        };
      }
      return a;
    });
    localStorage.setItem(STORAGE_KEYS.AREAS, JSON.stringify(updatedAreas));
  },

  /**
   * Get all parking areas for organization
   */
  getParkingAreas: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const areas = getStoredAreas().filter((a) => a.organizationId === orgId);
    return areas;
  },

  /**
   * Get single parking area
   */
  getParkingArea: async (parkingAreaId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const area = getStoredAreas().find(
      (a) => a.parkingAreaId === parkingAreaId && a.organizationId === orgId
    );
    return area || null;
  },

  /**
   * Create new parking area (Admin only)
   */
  createParkingArea: async (data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    if (!data.name || !data.name.trim()) {
      throw new Error('Parking area name is required.');
    }

    const newArea = {
      parkingAreaId: `area_${Date.now()}`,
      organizationId: orgId,
      name: data.name.trim(),
      location: data.location || 'General Campus Facility',
      totalSlots: 0,
      availableSlots: 0,
      occupiedSlots: 0,
      reservedSlots: 0,
      disabledSlots: 0,
      enabled: data.enabled !== undefined ? data.enabled : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const areas = getStoredAreas();
    const updated = [...areas, newArea];
    localStorage.setItem(STORAGE_KEYS.AREAS, JSON.stringify(updated));
    return newArea;
  },

  /**
   * Update existing parking area (Admin only)
   */
  updateParkingArea: async (parkingAreaId, updates, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const areas = getStoredAreas();
    const index = areas.findIndex(
      (a) => a.parkingAreaId === parkingAreaId && a.organizationId === orgId
    );
    if (index === -1) {
      throw new Error('Parking area not found.');
    }

    const updatedArea = {
      ...areas[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    areas[index] = updatedArea;
    localStorage.setItem(STORAGE_KEYS.AREAS, JSON.stringify(areas));
    return updatedArea;
  },

  /**
   * Get all parking slots for organization with optional filters
   */
  getParkingSlots: async (organizationId, filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let slots = getStoredSlots().filter((s) => s.organizationId === orgId);

    if (filters.parkingAreaId) {
      slots = slots.filter((s) => s.parkingAreaId === filters.parkingAreaId);
    }
    if (filters.zone && filters.zone !== 'ALL') {
      slots = slots.filter((s) => s.zone === filters.zone);
    }
    if (filters.floor && filters.floor !== 'ALL') {
      slots = slots.filter((s) => s.floor === filters.floor);
    }
    if (filters.status && filters.status !== 'ALL') {
      slots = slots.filter((s) => s.status === filters.status);
    }
    if (filters.type && filters.type !== 'ALL') {
      slots = slots.filter((s) => s.type === filters.type);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toUpperCase();
      slots = slots.filter(
        (s) =>
          s.slotNumber.toUpperCase().includes(q) ||
          (s.normalizedPlate && s.normalizedPlate.includes(q)) ||
          s.zone.toUpperCase().includes(q)
      );
    }

    // Populate vehicle intelligence details for occupied slots
    const populatedSlots = await Promise.all(
      slots.map(async (slot) => {
        let vehicleDetails = null;
        if (slot.normalizedPlate) {
          vehicleDetails = await vehiclesService.lookupByPlate(slot.normalizedPlate, orgId);
        }
        return {
          ...slot,
          vehicleData: vehicleDetails,
          displayOwner: vehicleDetails ? vehicleDetails.ownerName : slot.normalizedPlate ? 'UNKNOWN VEHICLE' : null,
          displayMakeModel: vehicleDetails ? `${vehicleDetails.make} ${vehicleDetails.model}` : null,
          displayCategory: vehicleDetails ? vehicleDetails.category : null,
        };
      })
    );

    return populatedSlots;
  },

  /**
   * Get single slot by ID
   */
  getSlot: async (slotId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slot = getStoredSlots().find((s) => s.slotId === slotId && s.organizationId === orgId);
    if (!slot) return null;

    let vehicleDetails = null;
    if (slot.normalizedPlate) {
      vehicleDetails = await vehiclesService.lookupByPlate(slot.normalizedPlate, orgId);
    }

    return {
      ...slot,
      vehicleData: vehicleDetails,
      displayOwner: vehicleDetails ? vehicleDetails.ownerName : slot.normalizedPlate ? 'UNKNOWN VEHICLE' : null,
      displayMakeModel: vehicleDetails ? `${vehicleDetails.make} ${vehicleDetails.model}` : null,
      displayCategory: vehicleDetails ? vehicleDetails.category : null,
    };
  },

  /**
   * Create new parking slot (Admin only)
   */
  createSlot: async (data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    if (!data.slotNumber || !data.slotNumber.trim()) {
      throw new Error('Slot number is required (e.g. A-01, B-04).');
    }
    if (!data.parkingAreaId) {
      throw new Error('Parking area ID is required.');
    }

    const cleanSlotNumber = data.slotNumber.trim().toUpperCase();

    // Check duplicate slot number within the same parking area
    const existing = getStoredSlots().find(
      (s) =>
        s.organizationId === orgId &&
        s.parkingAreaId === data.parkingAreaId &&
        s.slotNumber.toUpperCase() === cleanSlotNumber
    );
    if (existing) {
      throw new Error(`Slot '${cleanSlotNumber}' already exists in this parking area.`);
    }

    const newSlot = {
      slotId: `slot_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      parkingAreaId: data.parkingAreaId,
      slotNumber: cleanSlotNumber,
      floor: data.floor || 'Ground',
      zone: data.zone || 'Zone A',
      type: data.type || 'STANDARD',
      status: data.status || 'AVAILABLE',
      vehicleId: null,
      normalizedPlate: null,
      entryRecognitionId: null,
      occupiedAt: null,
      expectedExitAt: null,
      notes: data.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const slots = getStoredSlots();
    const updatedSlots = [...slots, newSlot];
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(updatedSlots));

    parkingService._recalculateAreaMetrics(data.parkingAreaId, orgId);
    return newSlot;
  },

  /**
   * Update existing slot details (Admin only)
   */
  updateSlot: async (slotId, updates, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);
    if (index === -1) {
      throw new Error('Slot not found.');
    }

    const updatedSlot = {
      ...slots[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    slots[index] = updatedSlot;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));

    parkingService._recalculateAreaMetrics(updatedSlot.parkingAreaId, orgId);
    return updatedSlot;
  },

  /**
   * Assign a vehicle to a parking slot
   * @param {string} slotId
   * @param {Object} vehicleData - { plate, normalizedPlate, vehicleId, recognitionId }
   * @param {Object} options - { source, notes }
   * @param {string} organizationId
   */
  assignVehicleToSlot: async (slotId, vehicleData, options = {}, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);

    if (index === -1) {
      throw new Error('Target parking slot not found.');
    }

    const slot = slots[index];

    // Check if slot is already occupied
    if (slot.status === 'OCCUPIED') {
      throw new Error(`Slot ${slot.slotNumber} is already occupied by plate ${slot.normalizedPlate}.`);
    }

    // Check if slot is out of service
    if (slot.status === 'OUT_OF_SERVICE') {
      throw new Error(`Slot ${slot.slotNumber} is currently out of service.`);
    }

    // Check if vehicle is already parked in another active slot
    const normalizedPlate = (vehicleData.normalizedPlate || vehicleData.plate || '')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase();

    if (normalizedPlate) {
      const alreadyParked = slots.find(
        (s) =>
          s.organizationId === orgId &&
          s.status === 'OCCUPIED' &&
          s.normalizedPlate === normalizedPlate &&
          s.slotId !== slotId
      );
      if (alreadyParked) {
        throw new Error(
          `Vehicle ${normalizedPlate} is already parked in slot ${alreadyParked.slotNumber}. Release it first before reassigning.`
        );
      }
    }

    const occupiedAt = new Date().toISOString();

    const updatedSlot = {
      ...slot,
      status: 'OCCUPIED',
      vehicleId: vehicleData.vehicleId || vehicleData.id || null,
      normalizedPlate: normalizedPlate || null,
      entryRecognitionId: vehicleData.recognitionId || null,
      occupiedAt: occupiedAt,
      notes: options.notes || slot.notes,
      updatedAt: occupiedAt,
    };

    slots[index] = updatedSlot;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));

    // Record ENTRY Parking Event
    const event = {
      parkingEventId: `EVT-PK-${Date.now().toString().slice(-6)}`,
      organizationId: orgId,
      parkingAreaId: slot.parkingAreaId,
      slotId: slot.slotId,
      vehicleId: vehicleData.vehicleId || null,
      normalizedPlate: normalizedPlate || null,
      eventType: 'ENTRY',
      timestamp: occupiedAt,
      durationMinutes: null,
      recognitionId: vehicleData.recognitionId || null,
      source: options.source || 'MANUAL_OPERATOR',
      notes: options.notes || `Vehicle assigned to slot ${slot.slotNumber}`,
    };

    const events = getStoredEvents();
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([event, ...events.slice(0, 99)]));

    parkingService._recalculateAreaMetrics(slot.parkingAreaId, orgId);
    return updatedSlot;
  },

  /**
   * Release a vehicle from a slot (Parking Exit)
   * Calculates parking duration and records EXIT event.
   */
  releaseSlot: async (slotId, options = {}, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);

    if (index === -1) {
      throw new Error('Target parking slot not found.');
    }

    const slot = slots[index];

    if (slot.status !== 'OCCUPIED') {
      throw new Error(`Slot ${slot.slotNumber} is not currently occupied.`);
    }

    const exitTime = new Date();
    const entryTime = slot.occupiedAt ? new Date(slot.occupiedAt) : new Date(Date.now() - 60000);
    const durationMs = Math.max(0, exitTime.getTime() - entryTime.getTime());
    const durationMinutes = Math.max(1, Math.round(durationMs / (1000 * 60)));

    const previousPlate = slot.normalizedPlate;
    const previousVehicleId = slot.vehicleId;

    const updatedSlot = {
      ...slot,
      status: 'AVAILABLE',
      vehicleId: null,
      normalizedPlate: null,
      entryRecognitionId: null,
      occupiedAt: null,
      expectedExitAt: null,
      updatedAt: exitTime.toISOString(),
    };

    slots[index] = updatedSlot;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));

    // Record EXIT Parking Event
    const event = {
      parkingEventId: `EVT-PK-${Date.now().toString().slice(-6)}`,
      organizationId: orgId,
      parkingAreaId: slot.parkingAreaId,
      slotId: slot.slotId,
      vehicleId: previousVehicleId,
      normalizedPlate: previousPlate,
      eventType: 'EXIT',
      timestamp: exitTime.toISOString(),
      durationMinutes: durationMinutes,
      recognitionId: options.recognitionId || null,
      source: options.source || 'MANUAL_OPERATOR',
      notes: `Vehicle departed from ${slot.slotNumber} (Duration: ${durationMinutes} min)`,
    };

    const events = getStoredEvents();
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([event, ...events.slice(0, 99)]));

    parkingService._recalculateAreaMetrics(slot.parkingAreaId, orgId);

    return {
      slot: updatedSlot,
      exitEvent: event,
      durationMinutes,
      durationFormatted: parkingService.formatDuration(durationMinutes),
    };
  },

  /**
   * Format duration minutes into human-readable string (e.g. "1h 45m")
   */
  formatDuration: (minutes) => {
    if (!minutes || minutes <= 0) return '0 min';
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}m`;
  },

  /**
   * Reserve a slot (Admin only)
   */
  reserveSlot: async (slotId, notes = '', organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);
    if (index === -1) throw new Error('Slot not found.');

    if (slots[index].status === 'OCCUPIED') {
      throw new Error(`Cannot reserve slot ${slots[index].slotNumber} while it is occupied.`);
    }

    const updated = {
      ...slots[index],
      status: 'RESERVED',
      notes: notes || 'Dedicated reservation active.',
      updatedAt: new Date().toISOString(),
    };
    slots[index] = updated;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));
    parkingService._recalculateAreaMetrics(updated.parkingAreaId, orgId);
    return updated;
  },

  /**
   * Mark slot as OUT_OF_SERVICE (Admin only)
   */
  markOutOfService: async (slotId, reason = '', organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);
    if (index === -1) throw new Error('Slot not found.');

    const updated = {
      ...slots[index],
      status: 'OUT_OF_SERVICE',
      notes: reason || 'Bay closed for maintenance.',
      updatedAt: new Date().toISOString(),
    };
    slots[index] = updated;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));
    parkingService._recalculateAreaMetrics(updated.parkingAreaId, orgId);
    return updated;
  },

  /**
   * Reset slot back to AVAILABLE
   */
  makeSlotAvailable: async (slotId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const slots = getStoredSlots();
    const index = slots.findIndex((s) => s.slotId === slotId && s.organizationId === orgId);
    if (index === -1) throw new Error('Slot not found.');

    const updated = {
      ...slots[index],
      status: 'AVAILABLE',
      vehicleId: null,
      normalizedPlate: null,
      entryRecognitionId: null,
      occupiedAt: null,
      updatedAt: new Date().toISOString(),
    };
    slots[index] = updated;
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));
    parkingService._recalculateAreaMetrics(updated.parkingAreaId, orgId);
    return updated;
  },

  /**
   * Deterministic Parking Recommendation Engine
   * Inputs: vehicle intelligence / classification, parkingAreaId, organizationId
   * Priority Rules:
   * 1. Emergency vehicles -> EMERGENCY slot (fallback to STANDARD)
   * 2. Accessible / Disabled vehicles -> ACCESSIBLE slot (fallback to STANDARD)
   * 3. EV vehicles -> EV charging slot (fallback to STANDARD)
   * 4. VIP vehicles -> VIP slot (fallback to STANDARD)
   * 5. Staff / Employee -> STAFF slot (fallback to STANDARD)
   * 6. Standard / Visitor -> STANDARD slot
   * Never assigns RESERVED or OUT_OF_SERVICE slots.
   */
  findRecommendedSlot: async (vehicle, parkingAreaId = null, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    let candidateSlots = getStoredSlots().filter(
      (s) => s.organizationId === orgId && s.status === 'AVAILABLE'
    );

    if (parkingAreaId) {
      candidateSlots = candidateSlots.filter((s) => s.parkingAreaId === parkingAreaId);
    }

    if (candidateSlots.length === 0) {
      return {
        recommendedSlot: null,
        error: 'NO SUITABLE SLOT AVAILABLE',
        reason: 'All parking bays in the target facility are currently occupied or unavailable.',
      };
    }

    const vCategory = (vehicle?.category || '').toUpperCase();
    const vType = (vehicle?.vehicleType || '').toUpperCase();

    // 1. Emergency Category
    if (vCategory === 'EMERGENCY') {
      const emgSlot = candidateSlots.find((s) => s.type === 'EMERGENCY');
      if (emgSlot) {
        return {
          recommendedSlot: emgSlot,
          matchingCriteria: 'Priority Emergency Rapid Response Bay',
          fallbackApplied: false,
        };
      }
    }

    // 2. Accessible / Special Needs Category
    if (vCategory === 'ACCESSIBLE' || vehicle?.isAccessible) {
      const accSlot = candidateSlots.find((s) => s.type === 'ACCESSIBLE');
      if (accSlot) {
        return {
          recommendedSlot: accSlot,
          matchingCriteria: 'Dedicated Accessible Ramp Bay',
          fallbackApplied: false,
        };
      }
    }

    // 3. Electric Vehicles (EV)
    if (vType === 'EV' || vCategory === 'EV') {
      const evSlot = candidateSlots.find((s) => s.type === 'EV');
      if (evSlot) {
        return {
          recommendedSlot: evSlot,
          matchingCriteria: 'Fast EV Charging Station Bay',
          fallbackApplied: false,
        };
      }
    }

    // 4. VIP & Executive Category
    if (vCategory === 'VIP') {
      const vipSlot = candidateSlots.find((s) => s.type === 'VIP');
      if (vipSlot) {
        return {
          recommendedSlot: vipSlot,
          matchingCriteria: 'Executive VIP Dedicated Corridor',
          fallbackApplied: false,
        };
      }
    }

    // 5. Staff & Employees
    if (vCategory === 'EMPLOYEE' || vCategory === 'STAFF') {
      const staffSlot = candidateSlots.find((s) => s.type === 'STAFF');
      if (staffSlot) {
        return {
          recommendedSlot: staffSlot,
          matchingCriteria: 'Authorized Staff Parking Bay',
          fallbackApplied: false,
        };
      }
    }

    // 6. Standard Visitor / Resident Slots
    const standardSlot = candidateSlots.find((s) => s.type === 'STANDARD');
    if (standardSlot) {
      return {
        recommendedSlot: standardSlot,
        matchingCriteria: 'Standard Four-Wheeler Bay',
        fallbackApplied: false,
      };
    }

    // 7. General Available Fallback (Any open non-emergency/non-reserved slot)
    const fallbackSlot = candidateSlots.find((s) => s.type !== 'EMERGENCY');
    if (fallbackSlot) {
      return {
        recommendedSlot: fallbackSlot,
        matchingCriteria: `General Facility Bay (${fallbackSlot.type})`,
        fallbackApplied: true,
      };
    }

    return {
      recommendedSlot: null,
      error: 'NO SUITABLE SLOT AVAILABLE',
      reason: 'No open parking bay matched the vehicle profile requirements.',
    };
  },

  /**
   * Automatic ANPR 1-Click Parking Dispatch
   * Takes recognition result -> finds recommended slot -> assigns vehicle -> records entry event.
   */
  autoParkFromANPR: async (recognitionResult, organizationId, parkingAreaId = null) => {
    const orgId = organizationId || 'org_nexus_01';
    const plate = recognitionResult.normalizedPlate || recognitionResult.plateNumber;
    const vehicle = recognitionResult.vehicleData || (await vehiclesService.lookupByPlate(plate, orgId));

    const recResult = await parkingService.findRecommendedSlot(
      vehicle || { category: 'VISITOR', vehicleType: recognitionResult.vehicleType || 'CAR' },
      parkingAreaId,
      orgId
    );

    if (!recResult.recommendedSlot) {
      throw new Error(recResult.error || 'No suitable parking slot available.');
    }

    const assigned = await parkingService.assignVehicleToSlot(
      recResult.recommendedSlot.slotId,
      {
        plate: recognitionResult.plateNumber,
        normalizedPlate: recognitionResult.normalizedPlate,
        vehicleId: vehicle ? vehicle.id : null,
        recognitionId: recognitionResult.recognitionId,
      },
      {
        source: 'ANPR_AUTO',
        notes: `Auto-allocated via AI ANPR (${recResult.matchingCriteria})`,
      },
      orgId
    );

    return {
      slot: assigned,
      matchingCriteria: recResult.matchingCriteria,
      fallbackApplied: recResult.fallbackApplied,
    };
  },

  /**
   * Get dynamic parking metrics and statistics
   */
  getParkingStats: async (organizationId, parkingAreaId = null) => {
    const orgId = organizationId || 'org_nexus_01';
    let slots = getStoredSlots().filter((s) => s.organizationId === orgId);

    if (parkingAreaId) {
      slots = slots.filter((s) => s.parkingAreaId === parkingAreaId);
    }

    const totalSlots = slots.length;
    const occupiedSlots = slots.filter((s) => s.status === 'OCCUPIED').length;
    const availableSlots = slots.filter((s) => s.status === 'AVAILABLE').length;
    const reservedSlots = slots.filter((s) => s.status === 'RESERVED').length;
    const outOfServiceSlots = slots.filter((s) => s.status === 'OUT_OF_SERVICE').length;

    const occupancyRate = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

    return {
      totalSlots,
      availableSlots,
      occupiedSlots,
      reservedSlots,
      outOfServiceSlots,
      occupancyRate,
      byType: {
        STANDARD: slots.filter((s) => s.type === 'STANDARD').length,
        VIP: slots.filter((s) => s.type === 'VIP').length,
        STAFF: slots.filter((s) => s.type === 'STAFF').length,
        EV: slots.filter((s) => s.type === 'EV').length,
        ACCESSIBLE: slots.filter((s) => s.type === 'ACCESSIBLE').length,
        EMERGENCY: slots.filter((s) => s.type === 'EMERGENCY').length,
      },
    };
  },

  /**
   * Get parking audit events
   */
  getParkingEvents: async (organizationId, filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let events = getStoredEvents().filter((e) => e.organizationId === orgId);

    if (filters.slotId) {
      events = events.filter((e) => e.slotId === filters.slotId);
    }
    if (filters.normalizedPlate) {
      events = events.filter((e) => e.normalizedPlate === filters.normalizedPlate);
    }
    if (filters.eventType && filters.eventType !== 'ALL') {
      events = events.filter((e) => e.eventType === filters.eventType);
    }

    return events;
  },

  /**
   * Reset store to initial defaults (useful for testing)
   */
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEYS.AREAS, JSON.stringify(DEFAULT_PARKING_AREAS));
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(DEFAULT_SLOTS));
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEFAULT_EVENTS));
  },
};

export default parkingService;
