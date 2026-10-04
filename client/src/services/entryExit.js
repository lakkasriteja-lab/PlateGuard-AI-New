/**
 * PlateGuard AI — Entry/Exit Intelligence & Unified Vehicle Timeline Service Layer
 *
 * NOTE: This service establishes the chronological vehicle journey and gate movement layer.
 * It synthesizes ANPR optical detections, zero-trust access decisions, physical gate movements,
 * smart parking sessions, and duration telemetry into a unified chronological timeline
 * while maintaining strict multi-tenant organization isolation.
 *
 * Prepared for future FastAPI + PostgreSQL endpoint binding:
 *   POST   /api/v1/entry-exit/entry
 *   POST   /api/v1/entry-exit/exit
 *   GET    /api/v1/entry-exit/events?organization_id={orgId}&gate_id={g}&direction={d}&search={q}&date_range={dr}
 *   GET    /api/v1/entry-exit/timeline/{identifier}?organization_id={orgId}&sort={s}&event_type={t}
 *   GET    /api/v1/entry-exit/presence?organization_id={orgId}
 *   GET    /api/v1/entry-exit/stats?organization_id={orgId}
 *   GET    /api/v1/entry-exit/gates?organization_id={orgId}
 */

import vehiclesService, { normalizePlateString } from './vehicles.js';
import accessService from './access.js';
import parkingService from './parking.js';
import anprService from './anpr.js';

// Configurable sliding window for optical duplicate scan protection (60 seconds)
export const DEDUPLICATION_WINDOW_MS = 60 * 1000;

// Standard Supported Facility Gates
export const DEFAULT_GATES = [
  {
    gateId: 'MAIN_GATE',
    name: 'Main Entrance Terminal (Gate Alpha)',
    type: 'PRIMARY_TERMINAL',
    organizationId: 'org_nexus_01',
    enabled: true,
    directionSupport: 'BOTH',
    lanes: ['Lane 1 Inbound', 'Lane 2 Outbound'],
  },
  {
    gateId: 'NORTH_GATE',
    name: 'North Staff Terminal (Gate Bravo)',
    type: 'STAFF_TERMINAL',
    organizationId: 'org_nexus_01',
    enabled: true,
    directionSupport: 'BOTH',
    lanes: ['Lane 3 Inbound', 'Lane 4 Outbound'],
  },
  {
    gateId: 'STAFF_GATE',
    name: 'Staff Express Lane (Gate Charlie)',
    type: 'STAFF_EXPRESS',
    organizationId: 'org_nexus_01',
    enabled: true,
    directionSupport: 'ENTRY',
    lanes: ['Express Lane 1'],
  },
  {
    gateId: 'SERVICE_GATE',
    name: 'Service & Logistics Gate (Gate Delta)',
    type: 'LOGISTICS_TERMINAL',
    organizationId: 'org_nexus_01',
    enabled: true,
    directionSupport: 'BOTH',
    lanes: ['Dock Lane 1', 'Dock Lane 2'],
  },
  {
    gateId: 'EMERGENCY_GATE',
    name: 'Emergency Rapid Response Corridor',
    type: 'EMERGENCY_CORRIDOR',
    organizationId: 'org_nexus_01',
    enabled: true,
    directionSupport: 'BOTH',
    lanes: ['Priority Rapid Lane'],
  },
  // Apollo Hospital Gates
  {
    gateId: 'APOLLO_MAIN_GATE',
    name: 'Apollo Hospital Main Gate',
    type: 'PRIMARY_TERMINAL',
    organizationId: 'org_apollo_02',
    enabled: true,
    directionSupport: 'BOTH',
    lanes: ['Inbound Lane A', 'Outbound Lane B'],
  },
  {
    gateId: 'APOLLO_EMERGENCY_GATE',
    name: 'Apollo Emergency Trauma Entrance',
    type: 'EMERGENCY_CORRIDOR',
    organizationId: 'org_apollo_02',
    enabled: true,
    directionSupport: 'ENTRY',
    lanes: ['Trauma Bay Fast Lane'],
  },
];

// Pre-seeded Entry/Exit Movement Events
const DEFAULT_ENTRY_EXIT_EVENTS = [
  // Event 1: Executive Sedan Entered at Main Gate (Inside)
  {
    eventId: 'EVT-EE-2026-101',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_01',
    normalizedPlate: 'TS09AB4821',
    eventType: 'ENTRY',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    recognitionId: 'REC-2026-901',
    accessDecisionId: 'DEC-2026-901',
    parkingEventId: 'EVT-PK-2026-001',
    timestamp: new Date(Date.now() - 145 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 98.7,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'Staff & Employee Access Policy', bayAllocated: 'A-01' },
  },
  // Event 2: VP EV Entered at North Gate (Inside)
  {
    eventId: 'EVT-EE-2026-102',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_04',
    normalizedPlate: 'KA05EV2024',
    eventType: 'ENTRY',
    gateId: 'NORTH_GATE',
    gateName: 'North Staff Terminal (Gate Bravo)',
    recognitionId: 'REC-2026-900',
    accessDecisionId: 'DEC-2026-900',
    parkingEventId: 'EVT-PK-2026-002',
    timestamp: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 94.2,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'VIP & Executive Corridor Policy', bayAllocated: 'EV-01' },
  },
  // Event 3: MD Mercedes Entered at Main Gate (Inside)
  {
    eventId: 'EVT-EE-2026-103',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_05',
    normalizedPlate: 'AP28TX1122',
    eventType: 'ENTRY',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    recognitionId: 'REC-2026-875',
    accessDecisionId: 'DEC-2026-875',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 210 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 97.4,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'VIP & Executive Corridor Policy', bayAllocated: 'B-01' },
  },
  // Event 4: Unknown Visitor Entered (Inside)
  {
    eventId: 'EVT-EE-2026-104',
    organizationId: 'org_nexus_01',
    vehicleId: null,
    normalizedPlate: 'KA03MX7788',
    eventType: 'ENTRY',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    recognitionId: 'REC-2026-899',
    accessDecisionId: 'DEC-2026-899',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 71.4,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'Visitor Access Protocol', bayAllocated: 'A-09' },
  },
  // Event 5 & 6: Client SUV Entered and subsequently Exited (Outside)
  {
    eventId: 'EVT-EE-2026-105',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_03',
    normalizedPlate: 'MH12PK3456',
    eventType: 'ENTRY',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    recognitionId: 'REC-2026-800',
    accessDecisionId: 'DEC-2026-800',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 340 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 94.5,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'Visitor Access Protocol' },
  },
  {
    eventId: 'EVT-EE-2026-106',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_03',
    normalizedPlate: 'MH12PK3456',
    eventType: 'EXIT',
    gateId: 'NORTH_GATE',
    gateName: 'North Staff Terminal (Gate Bravo)',
    recognitionId: 'REC-2026-810',
    accessDecisionId: 'DEC-2026-810',
    parkingEventId: 'EVT-PK-2026-003',
    timestamp: new Date(Date.now() - 250 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 95.8,
    direction: 'OUT',
    durationMinutes: 90,
    metadata: { policyName: 'Visitor Access Protocol', totalDurationFormatted: '1h 30m' },
  },
  // Event 7 & 8: Watchlist Vehicle Entered & Exited (Outside)
  {
    eventId: 'EVT-EE-2026-107',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_02',
    normalizedPlate: 'DL01CZ9999',
    eventType: 'ENTRY',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    recognitionId: 'REC-2026-750',
    accessDecisionId: 'DEC-2026-750',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 480 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 96.2,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'Restricted Watchlist Protocol' },
  },
  {
    eventId: 'EVT-EE-2026-108',
    organizationId: 'org_nexus_01',
    vehicleId: 'veh_nx_02',
    normalizedPlate: 'DL01CZ9999',
    eventType: 'EXIT',
    gateId: 'SERVICE_GATE',
    gateName: 'Service & Logistics Gate (Gate Delta)',
    recognitionId: 'REC-2026-760',
    accessDecisionId: 'DEC-2026-760',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 420 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 95.1,
    direction: 'OUT',
    durationMinutes: 60,
    metadata: { policyName: 'Restricted Watchlist Protocol', totalDurationFormatted: '1h 00m' },
  },
  // Event 9: Apollo Hospital Ambulance Entry (org_apollo_02 Isolation)
  {
    eventId: 'EVT-EE-AP-201',
    organizationId: 'org_apollo_02',
    vehicleId: 'veh_ap_01',
    normalizedPlate: 'TS07EM1000',
    eventType: 'ENTRY',
    gateId: 'APOLLO_EMERGENCY_GATE',
    gateName: 'Apollo Emergency Trauma Entrance',
    recognitionId: 'REC-AP-01',
    accessDecisionId: 'DEC-AP-01',
    parkingEventId: null,
    timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    source: 'AI_ANPR',
    confidence: 98.9,
    direction: 'IN',
    durationMinutes: null,
    metadata: { policyName: 'Emergency Priority Protocol' },
  },
];

// Storage Keys
const STORAGE_KEYS = {
  EVENTS: 'plateguard_entry_exit_events',
  GATES: 'plateguard_gates',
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
  localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEFAULT_ENTRY_EXIT_EVENTS));
  return DEFAULT_ENTRY_EXIT_EVENTS;
};

const getStoredGates = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.GATES);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.GATES, JSON.stringify(DEFAULT_GATES));
  return DEFAULT_GATES;
};

export const entryExitService = {
  /**
   * Get all supported gates for organization
   */
  getGates: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const gates = getStoredGates().filter((g) => g.organizationId === orgId && g.enabled);
    return gates;
  },

  /**
   * Deduplication check
   * Prevents duplicate scans at the same gate/direction within the 60s sliding window
   */
  deduplicateEvent: (plate, gateId, direction, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const normalized = normalizePlateString(plate);
    const now = Date.now();

    const events = getStoredEvents().filter((e) => e.organizationId === orgId);
    const recentDuplicate = events.find((e) => {
      if (
        e.normalizedPlate === normalized &&
        e.gateId === gateId &&
        e.direction === direction
      ) {
        const diff = Math.abs(now - new Date(e.timestamp).getTime());
        return diff < DEDUPLICATION_WINDOW_MS;
      }
      return false;
    });

    return !!recentDuplicate;
  },

  /**
   * Record a vehicle Entry movement
   * Validates access decision -> checks deduplication -> creates ENTRY event -> marks vehicle INSIDE
   */
  recordEntry: async (data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const normalized = normalizePlateString(data.plate || data.normalizedPlate);

    if (!normalized) {
      throw new Error('Valid license plate is required to record entry.');
    }

    const gateId = data.gateId || 'MAIN_GATE';
    const gate = (await entryExitService.getGates(orgId)).find((g) => g.gateId === gateId) || {
      gateId,
      name: 'Main Entrance Terminal (Gate Alpha)',
    };

    // 1. Check optical deduplication window
    if (entryExitService.deduplicateEvent(normalized, gateId, 'IN', orgId)) {
      console.log(`[EntryExit] Duplicate optical scan suppressed for ${normalized} at ${gateId}`);
      // Return latest existing event rather than failing
      const latest = getStoredEvents().find(
        (e) => e.organizationId === orgId && e.normalizedPlate === normalized && e.direction === 'IN'
      );
      if (latest) return latest;
    }

    // 2. Query Vehicle Intelligence
    const vehicle = await vehiclesService.lookupByPlate(normalized, orgId);

    // 3. Evaluate Access Control (Phase 5 Decision Engine)
    let accessDecision = data.accessDecision;
    if (!accessDecision) {
      accessDecision = await accessService.evaluateAccess({
        plate: data.plate || normalized,
        vehicle,
        organizationId: orgId,
        locationId: gateId,
        direction: 'INBOUND',
        source: data.source || 'AI_ANPR',
      });
    }

    // Access rule: Only ALLOW decisions proceed to automatic ENTRY
    if (accessDecision.decision !== 'ALLOW' && !data.forceAllow) {
      throw new Error(
        `Entry blocked: Security decision is ${accessDecision.decision} (${accessDecision.reason})`
      );
    }

    const timestamp = data.timestamp || new Date().toISOString();
    const eventId = `EVT-EE-${Date.now().toString().slice(-6)}`;

    const newEvent = {
      eventId,
      organizationId: orgId,
      vehicleId: vehicle ? vehicle.id : null,
      normalizedPlate: normalized,
      eventType: 'ENTRY',
      gateId: gate.gateId,
      gateName: gate.name,
      recognitionId: data.recognitionId || `REC-${Date.now().toString().slice(-4)}`,
      accessDecisionId: accessDecision.decisionId || `DEC-${Date.now().toString().slice(-4)}`,
      parkingEventId: data.parkingEventId || null,
      timestamp,
      source: data.source || 'AI_ANPR',
      confidence: data.confidence || 95.0,
      direction: 'IN',
      durationMinutes: null,
      metadata: {
        policyName: accessDecision.policyName || 'Standard Access Policy',
        bayAllocated: data.bayAllocated || null,
        notes: data.notes || 'Inbound gate barrier clearance recorded.',
      },
    };

    const events = getStoredEvents();
    const updated = [newEvent, ...events.slice(0, 199)];
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));

    return newEvent;
  },

  /**
   * Record a vehicle Exit movement
   * Finds active entry -> releases active parking session -> calculates total facility stay duration -> creates EXIT event -> marks vehicle OUTSIDE
   */
  recordExit: async (data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const normalized = normalizePlateString(data.plate || data.normalizedPlate);

    if (!normalized) {
      throw new Error('Valid license plate is required to record exit.');
    }

    const gateId = data.gateId || 'NORTH_GATE';
    const gate = (await entryExitService.getGates(orgId)).find((g) => g.gateId === gateId) || {
      gateId,
      name: 'North Staff Terminal (Gate Bravo)',
    };

    // 1. Check optical deduplication window
    if (entryExitService.deduplicateEvent(normalized, gateId, 'OUT', orgId)) {
      console.log(`[EntryExit] Duplicate exit scan suppressed for ${normalized} at ${gateId}`);
      const latest = getStoredEvents().find(
        (e) => e.organizationId === orgId && e.normalizedPlate === normalized && e.direction === 'OUT'
      );
      if (latest) return { event: latest, durationMinutes: latest.durationMinutes || 0 };
    }

    // 2. Query Vehicle Intelligence
    const vehicle = await vehiclesService.lookupByPlate(normalized, orgId);

    // 3. Locate Active Entry
    const activeEntry = await entryExitService.findActiveEntry(normalized, orgId);

    // 4. Check & Release Active Parking Session (Phase 6 Integration)
    let releasedParking = null;
    try {
      const activeSlots = await parkingService.getParkingSlots(orgId, { status: 'OCCUPIED' });
      const occupiedSlot = activeSlots.find((s) => s.normalizedPlate === normalized);
      if (occupiedSlot) {
        releasedParking = await parkingService.releaseSlot(
          occupiedSlot.slotId,
          { source: 'EXIT_GATE_AUTO' },
          orgId
        );
      }
    } catch (err) {
      console.warn('[EntryExit] Parking auto-release check notice:', err);
    }

    // 5. Calculate Total Facility Stay Duration
    const exitTimestamp = data.timestamp || new Date().toISOString();
    let durationMinutes = 0;
    if (activeEntry && activeEntry.timestamp) {
      const entryTime = new Date(activeEntry.timestamp).getTime();
      const exitTime = new Date(exitTimestamp).getTime();
      const diffMs = Math.max(0, exitTime - entryTime);
      durationMinutes = Math.max(1, Math.round(diffMs / (60 * 1000)));
    } else if (releasedParking && releasedParking.durationMinutes) {
      durationMinutes = releasedParking.durationMinutes;
    } else {
      durationMinutes = Math.floor(Math.random() * 45) + 30; // fallback development duration
    }

    const durationFormatted = parkingService.formatDuration(durationMinutes);
    const eventId = `EVT-EE-${Date.now().toString().slice(-6)}`;

    const newEvent = {
      eventId,
      organizationId: orgId,
      vehicleId: vehicle ? vehicle.id : null,
      normalizedPlate: normalized,
      eventType: 'EXIT',
      gateId: gate.gateId,
      gateName: gate.name,
      recognitionId: data.recognitionId || `REC-${Date.now().toString().slice(-4)}`,
      accessDecisionId: data.accessDecisionId || `DEC-EXIT-${Date.now().toString().slice(-4)}`,
      parkingEventId: releasedParking?.exitEvent?.parkingEventId || null,
      timestamp: exitTimestamp,
      source: data.source || 'AI_ANPR',
      confidence: data.confidence || 95.0,
      direction: 'OUT',
      durationMinutes,
      metadata: {
        totalDurationFormatted: durationFormatted,
        parkingSlotReleased: releasedParking?.slot?.slotNumber || null,
        notes: data.notes || `Outbound clearance recorded. Total stay: ${durationFormatted}`,
      },
    };

    const events = getStoredEvents();
    const updated = [newEvent, ...events.slice(0, 199)];
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));

    return {
      event: newEvent,
      durationMinutes,
      durationFormatted,
      releasedParking,
    };
  },

  /**
   * Find the active unclosed Entry event for a vehicle
   */
  findActiveEntry: async (normalizedPlate, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const normalized = normalizePlateString(normalizedPlate);
    const events = getStoredEvents().filter(
      (e) => e.organizationId === orgId && e.normalizedPlate === normalized
    );

    // Sort by timestamp descending
    const sorted = [...events].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const latestEvent = sorted[0];
    if (latestEvent && latestEvent.eventType === 'ENTRY') {
      return latestEvent;
    }
    return null;
  },

  /**
   * Get current presence state for a vehicle
   * Returns 'INSIDE' | 'OUTSIDE' | 'UNKNOWN'
   */
  getVehiclePresence: async (normalizedPlate, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const normalized = normalizePlateString(normalizedPlate);
    const events = getStoredEvents().filter(
      (e) => e.organizationId === orgId && e.normalizedPlate === normalized
    );

    if (events.length === 0) return 'UNKNOWN';

    // Latest event determines presence
    const sorted = [...events].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const latest = sorted[0];
    if (latest.eventType === 'ENTRY') return 'INSIDE';
    if (latest.eventType === 'EXIT') return 'OUTSIDE';
    return 'UNKNOWN';
  },

  /**
   * Get list of all vehicles with presence state
   */
  getVehiclesPresenceList: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const allVehicles = await vehiclesService.getVehicles(orgId);
    const events = getStoredEvents().filter((e) => e.organizationId === orgId);

    const presenceList = await Promise.all(
      allVehicles.map(async (veh) => {
        const vehEvents = events.filter((e) => e.normalizedPlate === veh.normalizedPlate);
        let presence = 'UNKNOWN';
        let lastEvent = null;

        if (vehEvents.length > 0) {
          const sorted = [...vehEvents].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          lastEvent = sorted[0];
          presence = lastEvent.eventType === 'ENTRY' ? 'INSIDE' : 'OUTSIDE';
        }

        return {
          ...veh,
          presence,
          lastEvent,
        };
      })
    );

    return presenceList;
  },

  /**
   * Get list of all vehicles currently INSIDE the facility
   */
  getVehiclesInside: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const presenceList = await entryExitService.getVehiclesPresenceList(orgId);
    return presenceList.filter((v) => v.presence === 'INSIDE');
  },

  /**
   * Get filterable Entry/Exit events
   */
  getEntryExitEvents: async (organizationId, filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let events = getStoredEvents().filter((e) => e.organizationId === orgId);

    if (filters.gateId && filters.gateId !== 'ALL') {
      events = events.filter((e) => e.gateId === filters.gateId);
    }
    if (filters.direction && filters.direction !== 'ALL') {
      events = events.filter((e) => e.direction === filters.direction);
    }
    if (filters.eventType && filters.eventType !== 'ALL') {
      events = events.filter((e) => e.eventType === filters.eventType);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toUpperCase();
      events = events.filter(
        (e) =>
          e.normalizedPlate.includes(q) ||
          e.gateName.toUpperCase().includes(q) ||
          e.eventId.toUpperCase().includes(q)
      );
    }
    if (filters.dateRange && filters.dateRange !== 'ALL') {
      const now = new Date();
      if (filters.dateRange === 'TODAY') {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        events = events.filter((e) => new Date(e.timestamp).getTime() >= startOfDay);
      } else if (filters.dateRange === 'YESTERDAY') {
        const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
        const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        events = events.filter((e) => {
          const t = new Date(e.timestamp).getTime();
          return t >= startOfYesterday && t < endOfYesterday;
        });
      } else if (filters.dateRange === 'LAST_7_DAYS') {
        const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
        events = events.filter((e) => new Date(e.timestamp).getTime() >= sevenDaysAgo);
      } else if (filters.dateRange === 'LAST_30_DAYS') {
        const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;
        events = events.filter((e) => new Date(e.timestamp).getTime() >= thirtyDaysAgo);
      }
    }

    // Sort by timestamp descending
    return [...events].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  /**
   * Synthesize Unified Chronological Vehicle Journey Timeline
   * Aggregates:
   * 1. ANPR Optical Detection Events
   * 2. Access Control Decisions (ALLOW / DENY / REVIEW)
   * 3. Entry & Exit Gate Movements
   * 4. Smart Parking Allocations & Releases
   *
   * @param {string} identifier - vehicleId or normalizedPlate
   * @param {string} organizationId
   * @param {Object} options - { sortOrder: 'NEWEST_FIRST' | 'OLDEST_FIRST', eventType: 'ALL' | '...', dateRange: '...' }
   */
  getVehicleTimeline: async (identifier, organizationId, options = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    const sortOrder = options.sortOrder || 'NEWEST_FIRST';
    const normalized = normalizePlateString(identifier);

    // 1. Resolve Vehicle
    let vehicle = null;
    if (identifier.startsWith('veh_')) {
      vehicle = await vehiclesService.getVehicleById(identifier, orgId);
    }
    if (!vehicle && normalized) {
      vehicle = await vehiclesService.lookupByPlate(normalized, orgId);
    }

    const plateToMatch = vehicle ? vehicle.normalizedPlate : normalized;
    const timelineEvents = [];

    // A. Ingest Entry/Exit Movement Events
    const eeEvents = getStoredEvents().filter(
      (e) => e.organizationId === orgId && e.normalizedPlate === plateToMatch
    );

    eeEvents.forEach((ee) => {
      timelineEvents.push({
        id: ee.eventId,
        type: ee.eventType === 'ENTRY' ? 'ENTRY' : 'EXIT',
        title: ee.eventType === 'ENTRY' ? `Inbound Entry (${ee.gateName})` : `Outbound Exit (${ee.gateName})`,
        timestamp: ee.timestamp,
        gateName: ee.gateName,
        gateId: ee.gateId,
        direction: ee.direction,
        source: ee.source,
        confidence: ee.confidence,
        durationMinutes: ee.durationMinutes,
        durationFormatted: ee.metadata?.totalDurationFormatted || null,
        notes: ee.metadata?.notes || (ee.eventType === 'ENTRY' ? 'Gate barrier cleared.' : 'Facility departure logged.'),
        badgeVariant: ee.eventType === 'ENTRY' ? 'success' : 'cyan',
        raw: ee,
      });
    });

    // B. Ingest Access Control Decision History
    try {
      const accessHistory = await accessService.getDecisionHistory(orgId, { plate: plateToMatch });
      accessHistory.forEach((dec) => {
        timelineEvents.push({
          id: dec.decisionId,
          type: 'ACCESS_DECISION',
          title: `Access ${dec.decision} (${dec.policyName})`,
          timestamp: dec.timestamp,
          gateName: dec.locationName,
          gateId: dec.locationId,
          decision: dec.decision,
          reason: dec.reason,
          policyName: dec.policyName,
          source: dec.source,
          badgeVariant: dec.decision === 'ALLOW' ? 'success' : dec.decision === 'DENY' ? 'danger' : 'warning',
          raw: dec,
        });
      });
    } catch {
      // ignore
    }

    // C. Ingest Parking Audit Events (Phase 6)
    try {
      const parkingEvents = await parkingService.getParkingEvents(orgId, { normalizedPlate: plateToMatch });
      parkingEvents.forEach((pe) => {
        timelineEvents.push({
          id: pe.parkingEventId,
          type: pe.eventType === 'ENTRY' ? 'PARKING_ENTRY' : 'PARKING_RELEASE',
          title: pe.eventType === 'ENTRY' ? `Parking Bay Allocated (${pe.slotId})` : `Parking Bay Released (${pe.slotId})`,
          timestamp: pe.timestamp,
          slotId: pe.slotId,
          durationMinutes: pe.durationMinutes,
          durationFormatted: pe.durationMinutes ? parkingService.formatDuration(pe.durationMinutes) : null,
          notes: pe.notes,
          source: pe.source,
          badgeVariant: pe.eventType === 'ENTRY' ? 'primary' : 'secondary',
          raw: pe,
        });
      });
    } catch {
      // ignore
    }

    // D. Ingest ANPR Optical Recognitions (Phase 3/5A)
    try {
      const anprHistory = anprService.getRecognitionHistory().filter(
        (rec) => (rec.organizationId === orgId || !rec.organizationId) && normalizePlateString(rec.plateNumber) === plateToMatch
      );
      anprHistory.forEach((rec) => {
        timelineEvents.push({
          id: rec.recognitionId,
          type: 'ANPR_DETECTION',
          title: `Optical ANPR Recognition (${rec.confidence}%)`,
          timestamp: rec.timestamp ? (rec.timestamp.includes('T') ? rec.timestamp : new Date().toISOString()) : new Date().toISOString(),
          confidence: rec.confidence,
          confidenceLevel: rec.confidenceLevel,
          plateNumber: rec.plateNumber,
          engineMode: rec.engineMode || 'REAL_AI',
          source: rec.source,
          badgeVariant: 'cyan',
          raw: rec,
        });
      });
    } catch {
      // ignore
    }

    // Filter by Event Type if specified
    let filtered = timelineEvents;
    if (options.eventType && options.eventType !== 'ALL') {
      filtered = filtered.filter((ev) => ev.type === options.eventType);
    }

    // Sort Chronologically
    filtered.sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'OLDEST_FIRST' ? timeA - timeB : timeB - timeA;
    });

    return {
      vehicle,
      normalizedPlate: plateToMatch,
      totalEvents: filtered.length,
      currentPresence: await entryExitService.getVehiclePresence(plateToMatch, orgId),
      events: filtered,
    };
  },

  /**
   * Get Entry/Exit Movement Metrics & Stats
   */
  getEntryExitStats: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredEvents().filter((e) => e.organizationId === orgId);
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const entriesToday = events.filter(
      (e) => e.eventType === 'ENTRY' && new Date(e.timestamp).getTime() >= startOfDay
    ).length;

    const exitsToday = events.filter(
      (e) => e.eventType === 'EXIT' && new Date(e.timestamp).getTime() >= startOfDay
    ).length;

    const vehiclesInside = (await entryExitService.getVehiclesInside(orgId)).length;

    const activeParkingSessions = (
      await parkingService.getParkingSlots(orgId, { status: 'OCCUPIED' })
    ).length;

    const sortedEvents = [...events].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const latestEntry = sortedEvents.find((e) => e.eventType === 'ENTRY') || null;
    const latestExit = sortedEvents.find((e) => e.eventType === 'EXIT') || null;

    return {
      vehiclesInside,
      entriesToday,
      exitsToday,
      activeParkingSessions,
      latestEntry,
      latestExit,
      totalEventsLogged: events.length,
    };
  },

  /**
   * Reset store to initial defaults (useful for tests)
   */
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEFAULT_ENTRY_EXIT_EVENTS));
    localStorage.setItem(STORAGE_KEYS.GATES, JSON.stringify(DEFAULT_GATES));
  },
};

export default entryExitService;
