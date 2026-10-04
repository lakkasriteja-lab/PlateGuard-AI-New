/**
 * PlateGuard AI — Intelligent Access Control Service Layer
 *
 * NOTE: This service establishes the security decision layer of PlateGuard AI.
 * It transforms raw ANPR optical detections, normalized plate strings, and
 * vehicle intelligence context into deterministic access decisions (ALLOW, DENY, REVIEW)
 * accompanied by human-readable explanations, policy citations, location awareness,
 * and immutable event logging.
 *
 * Prepared for future FastAPI + PostgreSQL endpoint binding:
 *   POST /api/v1/access/evaluate
 *   GET  /api/v1/access/policies?organization_id={orgId}
 *   POST /api/v1/access/policies
 *   PUT  /api/v1/access/policies/{id}
 *   PATCH/api/v1/access/policies/{id}/toggle
 *   GET  /api/v1/access/events?organization_id={orgId}&decision={d}&location_id={loc}&search={q}
 */

// Available Development / Demo Gate Locations
export const ACCESS_LOCATIONS = [
  { id: 'MAIN_GATE', name: 'Main Entrance Terminal (Gate Alpha)', type: 'PRIMARY_INBOUND', lanes: ['Lane 1', 'Lane 2'] },
  { id: 'NORTH_GATE', name: 'North Staff Terminal (Gate Bravo)', type: 'STAFF_INBOUND', lanes: ['Lane 3'] },
  { id: 'STAFF_GATE', name: 'Staff Express Lane (Gate Charlie)', type: 'STAFF_INBOUND', lanes: ['Lane 4'] },
  { id: 'SERVICE_GATE', name: 'Service & Loading Dock Gate (Gate Delta)', type: 'LOGISTICS', lanes: ['Dock 1', 'Dock 2'] },
  { id: 'EMERGENCY_GATE', name: 'Emergency Rapid Response Corridor', type: 'EMERGENCY', lanes: ['Priority 1'] },
];

// Pre-seeded Access Policies per Organization
const DEFAULT_POLICIES = [
  {
    policyId: 'pol_staff_01',
    organizationId: 'org_nexus_01',
    policyName: 'Staff & Employee Access Policy',
    description: 'Autonomous barrier clearance for registered staff, employees, and authorized tenant residents.',
    enabled: true,
    allowedCategories: ['EMPLOYEE', 'RESIDENT'],
    deniedCategories: [],
    allowedVehicleTypes: ['CAR', 'SUV', 'BIKE', 'EV', 'VAN'],
    restrictedVehicleTypes: [],
    allowedLocations: ['ALL'],
    priority: 10,
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-01T10:00:00Z',
  },
  {
    policyId: 'pol_vip_02',
    organizationId: 'org_nexus_01',
    policyName: 'VIP & Executive Corridor Policy',
    description: 'Priority express clearance for executive board members and VIP dignitaries across all entrance lanes.',
    enabled: true,
    allowedCategories: ['VIP'],
    deniedCategories: [],
    allowedVehicleTypes: ['ALL'],
    restrictedVehicleTypes: [],
    allowedLocations: ['ALL'],
    priority: 1,
    createdAt: '2026-01-15T08:00:00Z',
    updatedAt: '2026-09-01T10:00:00Z',
  },
  {
    policyId: 'pol_emerg_03',
    organizationId: 'org_nexus_01',
    policyName: 'Emergency Vehicle Priority Protocol',
    description: 'Immediate 24/7 unhindered gate clearance for ambulances, fire engines, and police emergency responders.',
    enabled: true,
    allowedCategories: ['EMERGENCY'],
    deniedCategories: [],
    allowedVehicleTypes: ['ALL'],
    restrictedVehicleTypes: [],
    allowedLocations: ['ALL'],
    priority: 0,
    createdAt: '2026-01-10T00:00:00Z',
    updatedAt: '2026-09-01T00:00:00Z',
  },
  {
    policyId: 'pol_visitor_04',
    organizationId: 'org_nexus_01',
    policyName: 'Visitor & Guest Pass Protocol',
    description: 'Permits authorized visitor vehicles entry through Main and North Gates with temporary digital session pass.',
    enabled: true,
    allowedCategories: ['VISITOR'],
    deniedCategories: [],
    allowedVehicleTypes: ['CAR', 'SUV', 'EV', 'BIKE'],
    restrictedVehicleTypes: ['TRUCK'],
    allowedLocations: ['MAIN_GATE', 'NORTH_GATE'],
    priority: 20,
    createdAt: '2026-02-01T09:00:00Z',
    updatedAt: '2026-09-05T14:00:00Z',
  },
  {
    policyId: 'pol_service_05',
    organizationId: 'org_nexus_01',
    policyName: 'Service & Logistics Gateway Policy',
    description: 'Routes commercial courier, delivery, and service vehicles through designated Service Gate and North Dock.',
    enabled: true,
    allowedCategories: ['DELIVERY', 'SERVICE'],
    deniedCategories: [],
    allowedVehicleTypes: ['VAN', 'TRUCK', 'CAR'],
    restrictedVehicleTypes: [],
    allowedLocations: ['SERVICE_GATE', 'NORTH_GATE'],
    priority: 15,
    createdAt: '2026-02-15T11:30:00Z',
    updatedAt: '2026-09-03T16:20:00Z',
  },
  {
    policyId: 'pol_restrict_06',
    organizationId: 'org_nexus_01',
    policyName: 'Restricted & Watchlist Security Protocol',
    description: 'Intercepts flagged and restricted security records for mandatory on-site physical operator inspection.',
    enabled: true,
    allowedCategories: [],
    deniedCategories: ['OTHER'],
    allowedVehicleTypes: ['ALL'],
    restrictedVehicleTypes: [],
    allowedLocations: ['ALL'],
    priority: 5,
    createdAt: '2026-01-20T10:00:00Z',
    updatedAt: '2026-08-20T12:00:00Z',
  },

  // Apollo Health City Policies (Demonstrating Multi-Tenancy)
  {
    policyId: 'pol_ap_01',
    organizationId: 'org_apollo_02',
    policyName: 'Doctor & Hospital Staff Access Policy',
    description: 'Dedicated doctor and clinical staff priority bay access clearance.',
    enabled: true,
    allowedCategories: ['EMPLOYEE'],
    deniedCategories: [],
    allowedVehicleTypes: ['CAR', 'SUV', 'EV'],
    restrictedVehicleTypes: [],
    allowedLocations: ['ALL'],
    priority: 1,
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z',
  },
];

// Pre-seeded Access Decision History Events
const DEFAULT_ACCESS_EVENTS = [
  {
    decisionId: 'ACC-2026-801',
    organizationId: 'org_nexus_01',
    plateNumber: 'TS 09 AB 4821',
    normalizedPlate: 'TS09AB4821',
    vehicleId: 'veh_nx_01',
    vehicleName: 'Vikram Malhotra',
    vehicleSpecs: 'Toyota Innova Crysta (Pearl White)',
    category: 'EMPLOYEE',
    vehicleType: 'CAR',
    locationId: 'MAIN_GATE',
    locationName: 'Main Entrance Terminal',
    decision: 'ALLOW',
    reason: "Registered active vehicle matched the organization's Staff & Employee Access Policy.",
    policyId: 'pol_staff_01',
    policyName: 'Staff & Employee Access Policy',
    timestamp: '19:02:14 Today',
    source: 'AI_ANPR',
    operatorId: 'SYSTEM_AUTONOMOUS',
    recognitionId: 'REC-2026-901',
  },
  {
    decisionId: 'ACC-2026-800',
    organizationId: 'org_nexus_01',
    plateNumber: 'KA 05 EV 2024',
    normalizedPlate: 'KA05EV2024',
    vehicleId: 'veh_nx_04',
    vehicleName: 'Pooja Hegde',
    vehicleSpecs: 'Tata Nexon EV (Intense Teal)',
    category: 'VIP',
    vehicleType: 'EV',
    locationId: 'MAIN_GATE',
    locationName: 'Main Entrance Terminal',
    decision: 'ALLOW',
    reason: "VIP executive clearance verified under VIP & Executive Corridor Policy.",
    policyId: 'pol_vip_02',
    policyName: 'VIP & Executive Corridor Policy',
    timestamp: '18:55:02 Today',
    source: 'AI_ANPR',
    operatorId: 'SYSTEM_AUTONOMOUS',
    recognitionId: 'REC-2026-900',
  },
  {
    decisionId: 'ACC-2026-799',
    organizationId: 'org_nexus_01',
    plateNumber: 'DL 01 CZ 9999',
    normalizedPlate: 'DL01CZ9999',
    vehicleId: 'veh_nx_02',
    vehicleName: 'Unknown Driver / Flagged',
    vehicleSpecs: 'Mahindra Scorpio-N (Stealth Black)',
    category: 'OTHER',
    vehicleType: 'SUV',
    locationId: 'MAIN_GATE',
    locationName: 'Main Entrance Terminal',
    decision: 'REVIEW',
    reason: "Vehicle is registered under RESTRICTED / Watchlist security status. Physical operator review required.",
    policyId: 'pol_restrict_06',
    policyName: 'Restricted & Watchlist Security Protocol',
    timestamp: '18:48:30 Today',
    source: 'AI_ANPR',
    operatorId: 'SYSTEM_AUTONOMOUS',
    recognitionId: 'REC-2026-898',
  },
  {
    decisionId: 'ACC-2026-798',
    organizationId: 'org_nexus_01',
    plateNumber: 'MH 04 ER 8820',
    normalizedPlate: 'MH04ER8820',
    vehicleId: 'veh_nx_08',
    vehicleName: 'Rohan Deshmukh',
    vehicleSpecs: 'Maruti Swift (Fire Red)',
    category: 'SERVICE',
    vehicleType: 'CAR',
    locationId: 'NORTH_GATE',
    locationName: 'North Staff Terminal',
    decision: 'DENY',
    reason: "Vehicle access privileges are SUSPENDED (Registration status: INACTIVE). Access prohibited.",
    policyId: 'pol_sys_suspend',
    policyName: 'Suspended Privileges Enforcement Policy',
    timestamp: '18:35:10 Today',
    source: 'ACCESS_SIMULATOR',
    operatorId: 'usr_sec_03',
    recognitionId: null,
  },
  {
    decisionId: 'ACC-2026-797',
    organizationId: 'org_nexus_01',
    plateNumber: 'KA 03 MX 7788',
    normalizedPlate: 'KA03MX7788',
    vehicleId: null,
    vehicleName: 'Unregistered Vehicle',
    vehicleSpecs: 'Generic Car',
    category: 'UNKNOWN',
    vehicleType: 'CAR',
    locationId: 'MAIN_GATE',
    locationName: 'Main Entrance Terminal',
    decision: 'REVIEW',
    reason: "Vehicle was not found in the organization registry. Operator verification and guest registration required.",
    policyId: 'pol_sys_unknown',
    policyName: 'Unregistered Vehicle Verification Protocol',
    timestamp: '18:27:43 Today',
    source: 'AI_ANPR',
    operatorId: 'SYSTEM_AUTONOMOUS',
    recognitionId: 'REC-2026-899',
  },
];

// Local Storage Helpers
const getStoredPolicies = () => {
  const saved = localStorage.getItem('plateguard_access_policies');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fallback
    }
  }
  localStorage.setItem('plateguard_access_policies', JSON.stringify(DEFAULT_POLICIES));
  return DEFAULT_POLICIES;
};

const savePoliciesToStore = (policies) => {
  localStorage.setItem('plateguard_access_policies', JSON.stringify(policies));
};

const getStoredAccessEvents = () => {
  const saved = localStorage.getItem('plateguard_access_events');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fallback
    }
  }
  localStorage.setItem('plateguard_access_events', JSON.stringify(DEFAULT_ACCESS_EVENTS));
  return DEFAULT_ACCESS_EVENTS;
};

const saveAccessEventsToStore = (events) => {
  localStorage.setItem('plateguard_access_events', JSON.stringify(events));
};

export const accessService = {
  /**
   * Get all registered gate / entrance locations
   */
  getLocations: () => {
    return ACCESS_LOCATIONS;
  },

  /**
   * Get Location by ID
   */
  getLocationById: (locationId) => {
    return ACCESS_LOCATIONS.find((l) => l.id === locationId) || ACCESS_LOCATIONS[0];
  },

  /**
   * Get Access Policies scoped by organization
   * @param {string} orgId
   */
  getPolicies: async (orgId = 'org_nexus_01') => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    const all = getStoredPolicies();
    return all.filter((p) => !orgId || p.organizationId === orgId);
  },

  /**
   * Create a new access policy rule (Admin only)
   */
  createPolicy: async (policyData, orgId = 'org_nexus_01') => {
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (!policyData.policyName || !policyData.policyName.trim()) {
      throw new Error('Policy name is required.');
    }

    const all = getStoredPolicies();
    const newPolicy = {
      policyId: `pol_${Date.now()}`,
      organizationId: policyData.organizationId || orgId,
      policyName: policyData.policyName.trim(),
      description: (policyData.description || '').trim() || 'Custom access verification policy',
      enabled: policyData.enabled !== undefined ? policyData.enabled : true,
      allowedCategories: Array.isArray(policyData.allowedCategories) ? policyData.allowedCategories : ['EMPLOYEE'],
      deniedCategories: Array.isArray(policyData.deniedCategories) ? policyData.deniedCategories : [],
      allowedVehicleTypes: Array.isArray(policyData.allowedVehicleTypes) ? policyData.allowedVehicleTypes : ['ALL'],
      restrictedVehicleTypes: Array.isArray(policyData.restrictedVehicleTypes) ? policyData.restrictedVehicleTypes : [],
      allowedLocations: Array.isArray(policyData.allowedLocations) ? policyData.allowedLocations : ['ALL'],
      priority: Number(policyData.priority) || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [newPolicy, ...all];
    savePoliciesToStore(updated);
    return newPolicy;
  },

  /**
   * Update an existing policy rule (Admin only)
   */
  updatePolicy: async (policyId, policyData, orgId) => {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const all = getStoredPolicies();
    const existing = all.find((p) => p.policyId === policyId);
    if (!existing) {
      throw new Error(`Policy ${policyId} not found.`);
    }

    const updatedList = all.map((p) => {
      if (p.policyId === policyId) {
        return {
          ...p,
          ...policyData,
          policyId: p.policyId,
          organizationId: p.organizationId,
          updatedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    savePoliciesToStore(updatedList);
    return updatedList.find((p) => p.policyId === policyId);
  },

  /**
   * 1-Click Toggle Policy Enabled State (Admin only)
   */
  togglePolicy: async (policyId) => {
    const all = getStoredPolicies();
    const updatedList = all.map((p) => {
      if (p.policyId === policyId) {
        return {
          ...p,
          enabled: !p.enabled,
          updatedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    savePoliciesToStore(updatedList);
    return updatedList.find((p) => p.policyId === policyId);
  },

  /**
   * Delete an access policy rule (Admin only)
   */
  deletePolicy: async (policyId) => {
    const all = getStoredPolicies();
    const filtered = all.filter((p) => p.policyId !== policyId);
    savePoliciesToStore(filtered);
    return true;
  },

  /**
   * CORE INTELLIGENT ACCESS DECISION EVALUATION ENGINE
   *
   * Executes deterministic security rules in strict priority order:
   * 1. Cross-Tenant Organization Mismatch -> DENY
   * 2. Unregistered / Unknown Vehicle -> REVIEW (NOT automatically blocked)
   * 3. Registration Status INACTIVE -> DENY
   * 4. Access Status SUSPENDED -> DENY
   * 5. Access Status RESTRICTED -> REVIEW
   * 6. Emergency Priority Override -> ALLOW
   * 7. VIP Executive Priority -> ALLOW
   * 8. Active Organization Policy Rule Match -> ALLOW / DENY / REVIEW
   * 9. Standard Active Vehicle Clearance -> ALLOW
   *
   * @param {Object} context - { plate, vehicle, organizationId, locationId, direction, source, operatorId, recognitionId }
   * @returns {Promise<Object>} Access Decision Event
   */
  evaluateAccess: async (context) => {
    // Simulated micro-evaluation latency (15-30ms)
    await new Promise((resolve) => setTimeout(resolve, 75));

    const {
      plate,
      vehicle = null,
      organizationId = 'org_nexus_01',
      locationId = 'MAIN_GATE',
      direction = 'INBOUND',
      source = 'ACCESS_SIMULATOR',
      operatorId = 'SYSTEM_AUTONOMOUS',
      recognitionId = null,
    } = context;

    const locMeta = accessService.getLocationById(locationId);
    const rawPlate = plate || (vehicle ? vehicle.plateNumber : 'UNKNOWN');
    const normalized = (vehicle?.normalizedPlate || rawPlate).replace(/[^A-Za-z0-9]/g, '').toUpperCase();

    let decision = 'ALLOW';
    let reason = '';
    let policyId = 'pol_standard_01';
    let policyName = 'Standard Facility Access Rule';

    // 1. Cross-Tenant Organization Mismatch
    if (vehicle && vehicle.organizationId && organizationId && vehicle.organizationId !== organizationId) {
      decision = 'DENY';
      reason = `Cross-tenant access violation: Vehicle is registered under organization '${vehicle.organizationId}'. Access denied at '${locMeta.name}'.`;
      policyId = 'pol_cross_tenant_block';
      policyName = 'Multi-Tenant Cross-Access Barrier';
    }
    // 2. Unknown / Unregistered Vehicle
    else if (!vehicle) {
      decision = 'REVIEW';
      reason = 'Vehicle was not found in the organization registry. Operator verification and guest registration required.';
      policyId = 'pol_sys_unknown';
      policyName = 'Unregistered Vehicle Verification Protocol';
    }
    // 3. Registration Status is INACTIVE
    else if (vehicle.registrationStatus === 'INACTIVE') {
      decision = 'DENY';
      reason = 'Vehicle registration is marked INACTIVE. Entry prohibited until registration is reactivated by facility administrator.';
      policyId = 'pol_sys_inactive';
      policyName = 'Inactive Registration Enforcement Policy';
    }
    // 4. Access Status is SUSPENDED
    else if (vehicle.accessStatus === 'SUSPENDED') {
      decision = 'DENY';
      reason = 'Vehicle access privileges are SUSPENDED by facility administration.';
      policyId = 'pol_sys_suspended';
      policyName = 'Suspended Privileges Enforcement Policy';
    }
    // 5. Access Status is RESTRICTED (Watchlist)
    else if (vehicle.accessStatus === 'RESTRICTED') {
      decision = 'REVIEW';
      reason = 'Vehicle is registered under RESTRICTED / Watchlist security status. Physical operator inspection required before clearance.';
      policyId = 'pol_restrict_06';
      policyName = 'Restricted Vehicle Inspection Protocol';
    }
    // 6. Emergency Priority Vehicle
    else if (vehicle.category === 'EMERGENCY') {
      decision = 'ALLOW';
      reason = 'Emergency response vehicle granted autonomous priority clearance across all facility access lanes.';
      policyId = 'pol_emerg_03';
      policyName = 'Emergency Rapid Response Priority';
    }
    // 7. VIP Executive Category
    else if (vehicle.category === 'VIP' && vehicle.accessStatus === 'ACTIVE') {
      decision = 'ALLOW';
      reason = 'VIP executive clearance verified under VIP & Executive Corridor Policy.';
      policyId = 'pol_vip_02';
      policyName = 'VIP & Executive Corridor Policy';
    }
    // 8. Policy Matching against Enabled Tenant Policies
    else {
      const tenantPolicies = getStoredPolicies().filter(
        (p) => p.organizationId === organizationId && p.enabled
      ).sort((a, b) => (a.priority || 10) - (b.priority || 10));

      let matchedPolicy = null;

      for (const pol of tenantPolicies) {
        // Check Category Match
        const categoryMatch = pol.allowedCategories?.includes('ALL') || pol.allowedCategories?.includes(vehicle.category);
        const categoryDenied = pol.deniedCategories?.includes(vehicle.category);

        // Check Type Match
        const typeMatch = pol.allowedVehicleTypes?.includes('ALL') || pol.allowedVehicleTypes?.includes(vehicle.vehicleType);
        const typeRestricted = pol.restrictedVehicleTypes?.includes(vehicle.vehicleType);

        // Check Location Match
        const locationMatch = pol.allowedLocations?.includes('ALL') || pol.allowedLocations?.includes(locationId);

        if (categoryDenied || typeRestricted) {
          matchedPolicy = { ...pol, action: 'DENY' };
          break;
        }

        if (categoryMatch && typeMatch && !locationMatch) {
          matchedPolicy = { ...pol, action: 'REVIEW', locationMismatch: true };
          break;
        }

        if (categoryMatch && typeMatch && locationMatch) {
          matchedPolicy = { ...pol, action: 'ALLOW' };
          break;
        }
      }

      if (matchedPolicy) {
        policyId = matchedPolicy.policyId;
        policyName = matchedPolicy.policyName;

        if (matchedPolicy.action === 'DENY') {
          decision = 'DENY';
          reason = `Vehicle denied entry under ${matchedPolicy.policyName} due to vehicle category/type restrictions.`;
        } else if (matchedPolicy.action === 'REVIEW') {
          decision = 'REVIEW';
          reason = `Vehicle category '${vehicle.category}' is routed to designated gates. Operator verification advised at ${locMeta.name}.`;
        } else {
          decision = 'ALLOW';
          reason = `Registered active vehicle matched the organization's ${matchedPolicy.policyName}.`;
        }
      } else {
        // Standard Fallback
        decision = 'ALLOW';
        reason = `Registered active vehicle (${vehicle.category}) cleared for entry under standard facility policy.`;
        policyId = 'pol_staff_01';
        policyName = 'Standard Facility Access Rule';
      }
    }

    const decisionEvent = {
      decisionId: `ACC-${Date.now().toString().slice(-6)}`,
      organizationId,
      plateNumber: rawPlate,
      normalizedPlate: normalized,
      vehicleId: vehicle ? vehicle.id : null,
      vehicleName: vehicle ? vehicle.ownerName : 'Unregistered Vehicle',
      vehicleSpecs: vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.color})` : 'Generic Vehicle',
      category: vehicle ? vehicle.category : 'UNKNOWN',
      vehicleType: vehicle ? vehicle.vehicleType : 'CAR',
      vehicleData: vehicle,
      locationId: locMeta.id,
      locationName: locMeta.name,
      direction,
      decision,
      reason,
      policyId,
      policyName,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      isoTimestamp: new Date().toISOString(),
      source,
      operatorId,
      recognitionId,
    };

    // Log decision event to local development store
    accessService.recordAccessEvent(decisionEvent);

    return decisionEvent;
  },

  /**
   * Persist an access decision event into history
   */
  recordAccessEvent: (event) => {
    const history = getStoredAccessEvents();
    const updated = [event, ...history.slice(0, 49)];
    saveAccessEventsToStore(updated);
    return event;
  },

  /**
   * Query Access Decision History with search & filters
   * @param {Object} params - { orgId, search, decision, locationId }
   */
  getAccessEvents: async (params = {}) => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    const all = getStoredAccessEvents();
    const { orgId, search = '', decision = 'ALL', locationId = 'ALL' } = params;

    return all.filter((ev) => {
      // 1. Org Filter
      if (orgId && ev.organizationId && ev.organizationId !== orgId) {
        return false;
      }

      // 2. Decision Filter (ALLOW, DENY, REVIEW)
      if (decision && decision !== 'ALL' && ev.decision !== decision) {
        return false;
      }

      // 3. Location Filter
      if (locationId && locationId !== 'ALL' && ev.locationId !== locationId) {
        return false;
      }

      // 4. Search Filter (Plate, DecisionId, Owner, Policy)
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        const normQ = q.replace(/[^A-Za-z0-9]/g, '').toUpperCase();

        const matchPlate = (ev.plateNumber || '').toLowerCase().includes(q) || (ev.normalizedPlate || '').includes(normQ);
        const matchId = (ev.decisionId || '').toLowerCase().includes(q);
        const matchName = (ev.vehicleName || '').toLowerCase().includes(q);
        const matchPolicy = (ev.policyName || '').toLowerCase().includes(q);
        const matchReason = (ev.reason || '').toLowerCase().includes(q);

        if (!matchPlate && !matchId && !matchName && !matchPolicy && !matchReason) {
          return false;
        }
      }

      return true;
    });
  },

  /**
   * Clear access event history
   */
  clearHistory: () => {
    localStorage.removeItem('plateguard_access_events');
    return [];
  },

  /**
   * Reset policies and history to defaults
   */
  resetToDefault: () => {
    savePoliciesToStore(DEFAULT_POLICIES);
    saveAccessEventsToStore(DEFAULT_ACCESS_EVENTS);
    return { policies: DEFAULT_POLICIES, events: DEFAULT_ACCESS_EVENTS };
  },
};

export default accessService;
