/**
 * PLATEGUARD AI — SECURITY INTELLIGENCE & RULE ENGINE
 * Phase 10: Security Alerts, Threat Evaluation, Alert Lifecycle & Audit Engine
 *
 * Core Principles:
 * 1. UNKNOWN VEHICLE DOES NOT AUTOMATICALLY MEAN THREAT.
 *    - Unknown = Uncatalogued vehicle.
 *    - 1 unknown scan = Informational / No Alert.
 *    - 3+ repeated unknown scans in 30 mins = UNKNOWN_VEHICLE_PATTERN alert.
 * 2. Deterministic Security Rules & Severity Mapping.
 * 3. Alert Deduplication with 5-minute Cooldown per (plate, eventType, gate).
 * 4. Full Alert Lifecycle Management (OPEN -> ACKNOWLEDGED -> INVESTIGATING -> RESOLVED / DISMISSED / ESCALATED).
 * 5. Strict Multi-Tenant Scoping by organizationId.
 */

import notificationsService from './notifications.js';
import auditService from './audit.js';
import vehiclesService from './vehicles.js';
import accessService from './access.js';
import entryExitService from './entryExit.js';
import anprService from './anpr.js';
import camerasService from './cameras.js';

const STORAGE_KEYS = {
  SECURITY_EVENTS: 'plateguard_security_events',
  SECURITY_CONFIGS: 'plateguard_security_configs',
};

/**
 * Supported Security Event Types
 */
export const SECURITY_EVENT_TYPES = {
  ACCESS_DENIED: 'ACCESS_DENIED',
  RESTRICTED_VEHICLE: 'RESTRICTED_VEHICLE',
  SUSPENDED_VEHICLE: 'SUSPENDED_VEHICLE',
  WATCHLIST_VEHICLE: 'WATCHLIST_VEHICLE',
  REPEATED_ACCESS_DENIAL: 'REPEATED_ACCESS_DENIAL',
  AFTER_HOURS_ACCESS: 'AFTER_HOURS_ACCESS',
  UNKNOWN_VEHICLE_PATTERN: 'UNKNOWN_VEHICLE_PATTERN',
  CAMERA_SECURITY_ANOMALY: 'CAMERA_SECURITY_ANOMALY',
  MANUAL_SECURITY_EVENT: 'MANUAL_SECURITY_EVENT',
};

/**
 * Supported Alert Severities
 */
export const ALERT_SEVERITIES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

/**
 * Alert Lifecycle Statuses
 */
export const ALERT_STATUSES = {
  OPEN: 'OPEN',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
};

/**
 * Default Organization Security Configuration
 */
export const DEFAULT_SECURITY_CONFIG = {
  repeatedDenialThreshold: 3, // 3 denied attempts
  repeatedDenialWindowMinutes: 30, // within 30 minutes
  unknownPatternThreshold: 3, // 3 uncatalogued observations
  unknownPatternWindowMinutes: 30, // within 30 minutes
  alertCooldownMinutes: 5, // 5 minutes deduplication cooldown
  afterHoursStartHour: 22, // 10:00 PM
  afterHoursEndHour: 6, // 06:00 AM
  rulesEnabled: {
    ACCESS_DENIED: true,
    RESTRICTED_VEHICLE: true,
    SUSPENDED_VEHICLE: true,
    WATCHLIST_VEHICLE: true,
    REPEATED_ACCESS_DENIAL: true,
    AFTER_HOURS_ACCESS: true,
    UNKNOWN_VEHICLE_PATTERN: true,
    CAMERA_SECURITY_ANOMALY: true,
  },
};

/**
 * Default Seeded Security Events for Development
 */
export const DEFAULT_SECURITY_EVENTS = [
  {
    securityEventId: 'SEC-EVT-SEED-01',
    organizationId: 'org_nexus_01',
    eventType: SECURITY_EVENT_TYPES.WATCHLIST_VEHICLE,
    severity: ALERT_SEVERITIES.CRITICAL,
    status: ALERT_STATUSES.ACKNOWLEDGED,
    vehicleId: 'veh_006',
    normalizedPlate: 'TS09AB4821',
    plateNumber: 'TS 09 AB 4821',
    vehicleName: 'Watchlist Target (Black BMW)',
    cameraId: 'CAM-NX-01',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    accessDecisionId: 'DEC-SEED-01',
    recognitionId: 'REC-SEED-01',
    entryExitEventId: null,
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    description: 'Vehicle matched active high-priority security watchlist target database.',
    reason: 'Vehicle is flagged on organizational security watchlist for suspicious perimeter activity.',
    evidence: {
      plateNumber: 'TS 09 AB 4821',
      normalizedPlate: 'TS09AB4821',
      classification: 'BLACKLIST',
      category: 'RESTRICTED',
      cameraName: 'Gate Alpha Main Entrance Optical HD',
      confidence: 96.8,
      decision: 'DENY',
    },
    assignedTo: 'usr_admin_01',
    acknowledgedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    resolvedAt: null,
    resolutionNotes: null,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
  },
  {
    securityEventId: 'SEC-EVT-SEED-02',
    organizationId: 'org_nexus_01',
    eventType: SECURITY_EVENT_TYPES.RESTRICTED_VEHICLE,
    severity: ALERT_SEVERITIES.HIGH,
    status: ALERT_STATUSES.OPEN,
    vehicleId: 'veh_004',
    normalizedPlate: 'DL01CZ9999',
    plateNumber: 'DL 01 CZ 9999',
    vehicleName: 'Vikram Singhania (Restricted)',
    cameraId: 'CAM-NX-01',
    gateId: 'MAIN_GATE',
    gateName: 'Main Entrance Terminal (Gate Alpha)',
    accessDecisionId: 'DEC-SEED-02',
    recognitionId: 'REC-SEED-02',
    entryExitEventId: null,
    timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    description: 'Restricted classification vehicle attempted inbound barrier clearance.',
    reason: 'Access denied under policy rule pol_deny_blacklisted.',
    evidence: {
      plateNumber: 'DL 01 CZ 9999',
      normalizedPlate: 'DL01CZ9999',
      classification: 'BLACKLIST',
      category: 'RESTRICTED',
      cameraName: 'Gate Alpha Main Entrance Optical HD',
      confidence: 95.2,
      decision: 'DENY',
    },
    assignedTo: null,
    acknowledgedAt: null,
    resolvedAt: null,
    resolutionNotes: null,
    createdAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
  },
  {
    securityEventId: 'SEC-EVT-SEED-03',
    organizationId: 'org_apollo_02',
    eventType: SECURITY_EVENT_TYPES.ACCESS_DENIED,
    severity: ALERT_SEVERITIES.MEDIUM,
    status: ALERT_STATUSES.RESOLVED,
    vehicleId: null,
    normalizedPlate: 'KA04Z1111',
    plateNumber: 'KA 04 Z 1111',
    vehicleName: 'Unregistered Visitor Vehicle',
    cameraId: 'CAM-AP-01',
    gateId: 'APOLLO_EMERGENCY_GATE',
    gateName: 'Apollo Hospital Emergency Bay',
    accessDecisionId: 'DEC-SEED-03',
    recognitionId: 'REC-SEED-03',
    entryExitEventId: null,
    timestamp: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    description: 'Unregistered vehicle denied entry at Emergency Bay.',
    reason: 'Emergency bay restricted to verified medical response vehicles only.',
    evidence: {
      plateNumber: 'KA 04 Z 1111',
      normalizedPlate: 'KA04Z1111',
      classification: 'VISITOR',
      category: 'UNKNOWN',
      cameraName: 'Apollo Emergency Bay Camera 1',
      confidence: 91.0,
      decision: 'DENY',
    },
    assignedTo: 'usr_apollo_admin',
    acknowledgedAt: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    resolutionNotes: 'Visitor redirected to Public Parking Area P-2.',
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
];

const getStoredSecurityEvents = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SECURITY_EVENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SECURITY_EVENTS, JSON.stringify(DEFAULT_SECURITY_EVENTS));
      return DEFAULT_SECURITY_EVENTS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_SECURITY_EVENTS;
  }
};

const saveStoredSecurityEvents = (events) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SECURITY_EVENTS, JSON.stringify(events));
  } catch (err) {
    console.error('[SecurityService] Error saving security events:', err);
  }
};

const getStoredConfigs = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SECURITY_CONFIGS);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const saveStoredConfigs = (configs) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SECURITY_CONFIGS, JSON.stringify(configs));
  } catch (err) {
    console.error('[SecurityService] Error saving security configs:', err);
  }
};

export const securityService = {
  /**
   * 1. Get Security Configuration for Organization
   */
  getSecurityConfig: async (organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const allConfigs = getStoredConfigs();
    return {
      ...DEFAULT_SECURITY_CONFIG,
      ...(allConfigs[orgId] || {}),
    };
  },

  /**
   * 2. Update Security Configuration for Organization (Admin Only)
   */
  updateSecurityConfig: async (updates, organizationId = 'org_nexus_01', userId = 'admin') => {
    const orgId = organizationId || 'org_nexus_01';
    const allConfigs = getStoredConfigs();
    const current = { ...DEFAULT_SECURITY_CONFIG, ...(allConfigs[orgId] || {}) };
    const updated = { ...current, ...updates };

    allConfigs[orgId] = updated;
    saveStoredConfigs(allConfigs);

    // Audit configuration change
    await auditService.logAction(
      {
        userId,
        action: 'SECURITY_CONFIG_UPDATED',
        targetEventId: 'CONFIG',
        details: `Updated security rules config for ${orgId}: cooldown=${updated.alertCooldownMinutes}m, repeatedDenialThreshold=${updated.repeatedDenialThreshold}, unknownThreshold=${updated.unknownPatternThreshold}`,
      },
      orgId
    );

    return updated;
  },

  /**
   * 3. Alert Deduplication & Cooldown Check
   * Checks if an identical alert (same normalizedPlate + same eventType + same gateId)
   * was created within the configured cooldown window (default 5 minutes).
   */
  isAlertSuppressed: (normalizedPlate, eventType, gateId, organizationId = 'org_nexus_01', cooldownMinutes = 5) => {
    if (!normalizedPlate || !eventType) return false;
    const events = getStoredSecurityEvents().filter((e) => e.organizationId === organizationId);
    const now = Date.now();
    const cooldownMs = cooldownMinutes * 60 * 1000;

    const recentDuplicate = events.find((e) => {
      if (
        e.normalizedPlate === normalizedPlate &&
        e.eventType === eventType &&
        (!gateId || e.gateId === gateId)
      ) {
        const diff = Math.abs(now - new Date(e.timestamp).getTime());
        return diff < cooldownMs;
      }
      return false;
    });

    return !!recentDuplicate;
  },

  /**
   * 4. Security Rule Engine — Core Evaluation Method
   * Consumes domain events (ANPR, Access, Movements, Parking, Camera) and evaluates security rules.
   *
   * @param {Object} input - { plate, normalizedPlate, vehicle, accessDecision, gateId, cameraId, timestamp, source }
   * @param {string} organizationId
   */
  evaluateSecurityEvent: async (input, organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const config = await securityService.getSecurityConfig(orgId);
    const rawPlate = input.plate || input.plateNumber || input.normalizedPlate || '';
    const normalized = vehiclesService.normalizePlate(rawPlate);
    const vehicle = input.vehicle || (normalized ? await vehiclesService.lookupByPlate(normalized, orgId) : null);
    const accessDecision = input.accessDecision || null;
    const gateId = input.gateId || 'MAIN_GATE';
    const cameraId = input.cameraId || 'CAM-NX-01';
    const timestamp = input.timestamp || new Date().toISOString();

    const evaluatedAlerts = [];

    // Helper to evaluate and create an alert if rule is enabled and not in cooldown
    const triggerRule = async (eventType, severity, description, reason, evidence) => {
      if (!config.rulesEnabled[eventType]) return null;

      // Check alert deduplication cooldown
      if (securityService.isAlertSuppressed(normalized, eventType, gateId, orgId, config.alertCooldownMinutes)) {
        console.log(`[SecurityEngine] Suppressed duplicate alert: ${eventType} for ${normalized} at ${gateId}`);
        return null;
      }

      const created = await securityService.createSecurityEvent(
        {
          eventType,
          severity,
          normalizedPlate: normalized,
          plateNumber: rawPlate,
          vehicleId: vehicle ? vehicle.id : null,
          vehicleName: vehicle ? `${vehicle.ownerName} (${vehicle.make} ${vehicle.model})` : 'Unregistered Vehicle',
          cameraId,
          gateId,
          accessDecisionId: accessDecision?.decisionId || null,
          recognitionId: input.recognitionId || null,
          entryExitEventId: input.entryExitEventId || null,
          timestamp,
          description,
          reason,
          evidence: {
            plateNumber: rawPlate,
            normalizedPlate: normalized,
            vehicleData: vehicle,
            camera: cameraId,
            gate: gateId,
            decision: accessDecision?.decision || null,
            ...evidence,
          },
        },
        orgId
      );

      evaluatedAlerts.push(created);
      return created;
    };

    // -------------------------------------------------------------
    // RULE 4: WATCHLIST VEHICLE (CRITICAL)
    // -------------------------------------------------------------
    if (vehicle && (vehicle.accessStatus === 'WATCHLIST' || vehicle.classification === 'WATCHLIST' || vehicle.isWatchlist)) {
      await triggerRule(
        SECURITY_EVENT_TYPES.WATCHLIST_VEHICLE,
        ALERT_SEVERITIES.CRITICAL,
        `Watchlist target detected: ${rawPlate}`,
        `Vehicle ${rawPlate} is registered on active organizational high-priority watchlist.`,
        { vehicleClassification: vehicle.classification, accessStatus: vehicle.accessStatus }
      );
    }

    // -------------------------------------------------------------
    // RULE 2: RESTRICTED VEHICLE (HIGH)
    // -------------------------------------------------------------
    else if (vehicle && (vehicle.category === 'RESTRICTED' || vehicle.accessStatus === 'RESTRICTED' || vehicle.classification === 'BLACKLIST' || vehicle.classification === 'RESTRICTED')) {
      await triggerRule(
        SECURITY_EVENT_TYPES.RESTRICTED_VEHICLE,
        ALERT_SEVERITIES.HIGH,
        `Restricted vehicle clearance attempt: ${rawPlate}`,
        `Vehicle ${rawPlate} is under restricted classification and requires physical security escort.`,
        { category: vehicle.category, accessStatus: vehicle.accessStatus }
      );
    }

    // -------------------------------------------------------------
    // RULE 3: SUSPENDED VEHICLE (HIGH)
    // -------------------------------------------------------------
    else if (vehicle && (vehicle.registrationStatus === 'SUSPENDED' || vehicle.accessStatus === 'SUSPENDED')) {
      await triggerRule(
        SECURITY_EVENT_TYPES.SUSPENDED_VEHICLE,
        ALERT_SEVERITIES.HIGH,
        `Suspended vehicle access attempt: ${rawPlate}`,
        `Vehicle registration is currently suspended due to organizational compliance hold.`,
        { registrationStatus: vehicle.registrationStatus, accessStatus: vehicle.accessStatus }
      );
    }

    // -------------------------------------------------------------
    // RULE 1: ACCESS DENIED (MEDIUM)
    // -------------------------------------------------------------
    if (accessDecision && accessDecision.decision === 'DENY') {
      await triggerRule(
        SECURITY_EVENT_TYPES.ACCESS_DENIED,
        ALERT_SEVERITIES.MEDIUM,
        `Access barrier denied: ${rawPlate}`,
        accessDecision.reason || `Access denied by policy ${accessDecision.policyName || 'Standard Security Policy'}`,
        { policyName: accessDecision.policyName, policyReason: accessDecision.reason }
      );

      // -------------------------------------------------------------
      // RULE 5: REPEATED ACCESS DENIAL (HIGH)
      // Checks if same plate has >= threshold denials in window
      // -------------------------------------------------------------
      const allEvents = getStoredSecurityEvents().filter((e) => e.organizationId === orgId);
      const windowMs = config.repeatedDenialWindowMinutes * 60 * 1000;
      const recentDenials = allEvents.filter((e) => {
        if (e.normalizedPlate === normalized && e.eventType === SECURITY_EVENT_TYPES.ACCESS_DENIED) {
          const diff = Math.abs(Date.now() - new Date(e.timestamp).getTime());
          return diff < windowMs;
        }
        return false;
      });

      if (recentDenials.length + 1 >= config.repeatedDenialThreshold) {
        await triggerRule(
          SECURITY_EVENT_TYPES.REPEATED_ACCESS_DENIAL,
          ALERT_SEVERITIES.HIGH,
          `Repeated access denial pattern: ${rawPlate}`,
          `Vehicle ${rawPlate} has accumulated ${recentDenials.length + 1} denied attempts within ${config.repeatedDenialWindowMinutes} minutes.`,
          { denialCount: recentDenials.length + 1, threshold: config.repeatedDenialThreshold }
        );
      }
    }

    // -------------------------------------------------------------
    // RULE 6: AFTER-HOURS ACCESS (MEDIUM)
    // -------------------------------------------------------------
    const eventHour = new Date(timestamp).getHours();
    const isAfterHours = eventHour >= config.afterHoursStartHour || eventHour < config.afterHoursEndHour;
    if (isAfterHours && (!vehicle || vehicle.category !== 'EMERGENCY')) {
      await triggerRule(
        SECURITY_EVENT_TYPES.AFTER_HOURS_ACCESS,
        ALERT_SEVERITIES.MEDIUM,
        `After-hours movement detected: ${rawPlate}`,
        `Vehicle entered gate terminal outside operational hours (${config.afterHoursStartHour}:00 - 0${config.afterHoursEndHour}:00).`,
        { eventHour, schedule: `${config.afterHoursStartHour}:00 - 0${config.afterHoursEndHour}:00` }
      );
    }

    // -------------------------------------------------------------
    // RULE 7: UNKNOWN VEHICLE PATTERN (HIGH)
    // IMPORTANT: 1 unknown scan = NO ALERT.
    // >= threshold (e.g. 3) within window (e.g. 30m) = ALERT.
    // -------------------------------------------------------------
    if (!vehicle && normalized && normalized !== 'NOPLATEDETECTED') {
      const recognitionHistory = anprService.getRecognitionHistory().filter(
        (rec) => (!rec.organizationId || rec.organizationId === orgId) && rec.normalizedPlate === normalized
      );
      const windowMs = config.unknownPatternWindowMinutes * 60 * 1000;
      const recentUnknownScans = recognitionHistory.filter((rec) => {
        const recTime = new Date(rec.timestamp).getTime();
        return !isNaN(recTime) && Math.abs(Date.now() - recTime) < windowMs;
      });

      if (recentUnknownScans.length >= config.unknownPatternThreshold) {
        await triggerRule(
          SECURITY_EVENT_TYPES.UNKNOWN_VEHICLE_PATTERN,
          ALERT_SEVERITIES.HIGH,
          `Frequent unregistered vehicle pattern: ${rawPlate}`,
          `Uncatalogued plate ${rawPlate} detected ${recentUnknownScans.length} times within ${config.unknownPatternWindowMinutes} minutes without registration.`,
          { scanCount: recentUnknownScans.length, threshold: config.unknownPatternThreshold }
        );
      }
    }

    return evaluatedAlerts;
  },

  /**
   * 5. Create Security Event & Trigger Multi-Channel Dispatch
   */
  createSecurityEvent: async (data, organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const eventId = data.securityEventId || `SEC-EVT-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 9000 + 1000)}`;
    const timestamp = data.timestamp || new Date().toISOString();

    const newSecurityEvent = {
      securityEventId: eventId,
      organizationId: orgId,
      eventType: data.eventType || SECURITY_EVENT_TYPES.MANUAL_SECURITY_EVENT,
      severity: data.severity || ALERT_SEVERITIES.MEDIUM,
      status: ALERT_STATUSES.OPEN,
      vehicleId: data.vehicleId || null,
      normalizedPlate: data.normalizedPlate || vehiclesService.normalizePlate(data.plateNumber),
      plateNumber: data.plateNumber || data.normalizedPlate || 'N/A',
      vehicleName: data.vehicleName || 'Unregistered Vehicle',
      cameraId: data.cameraId || 'CAM-NX-01',
      gateId: data.gateId || 'MAIN_GATE',
      gateName: data.gateName || 'Main Entrance Terminal (Gate Alpha)',
      accessDecisionId: data.accessDecisionId || null,
      recognitionId: data.recognitionId || null,
      entryExitEventId: data.entryExitEventId || null,
      timestamp,
      description: data.description || 'Security anomaly detected',
      reason: data.reason || 'Triggered by security rule evaluation engine.',
      evidence: data.evidence || {},
      assignedTo: data.assignedTo || null,
      acknowledgedAt: null,
      resolvedAt: null,
      resolutionNotes: null,
      escalatedAt: null,
      escalationLevel: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const currentEvents = getStoredSecurityEvents();
    const updated = [newSecurityEvent, ...currentEvents.slice(0, 199)];
    saveStoredSecurityEvents(updated);

    // Dispatch in-app, email, and webhook notifications
    await notificationsService.dispatchNotification(newSecurityEvent, orgId);

    // Log action to audit trail
    await auditService.logAction(
      {
        userId: 'system',
        action: 'SECURITY_EVENT_CREATED',
        targetEventId: eventId,
        details: `Created ${newSecurityEvent.severity} alert [${newSecurityEvent.eventType}] for plate ${newSecurityEvent.normalizedPlate}`,
      },
      orgId
    );

    return newSecurityEvent;
  },

  /**
   * 6. Query Security Events with Multi-Dimensional Filters
   */
  getSecurityEvents: async (organizationId = 'org_nexus_01', filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let events = getStoredSecurityEvents().filter((e) => e.organizationId === orgId);

    if (filters.severity && filters.severity !== 'ALL') {
      events = events.filter((e) => e.severity === filters.severity);
    }
    if (filters.status && filters.status !== 'ALL') {
      events = events.filter((e) => e.status === filters.status);
    }
    if (filters.eventType && filters.eventType !== 'ALL') {
      events = events.filter((e) => e.eventType === filters.eventType);
    }
    if (filters.gateId && filters.gateId !== 'ALL') {
      events = events.filter((e) => e.gateId === filters.gateId);
    }
    if (filters.cameraId && filters.cameraId !== 'ALL') {
      events = events.filter((e) => e.cameraId === filters.cameraId);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      events = events.filter(
        (e) =>
          e.securityEventId.toLowerCase().includes(q) ||
          e.normalizedPlate.toLowerCase().includes(q) ||
          e.plateNumber.toLowerCase().includes(q) ||
          e.vehicleName.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.reason.toLowerCase().includes(q)
      );
    }

    // Date Range Filter
    if (filters.dateRange && filters.dateRange !== 'ALL') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
      const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

      events = events.filter((e) => {
        const t = new Date(e.timestamp).getTime();
        switch (filters.dateRange) {
          case 'TODAY':
            return t >= startOfToday;
          case 'YESTERDAY':
            return t >= startOfYesterday && t < startOfToday;
          case 'LAST_7_DAYS':
            return t >= sevenDaysAgo;
          case 'LAST_30_DAYS':
            return t >= thirtyDaysAgo;
          default:
            return true;
        }
      });
    }

    return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  /**
   * 7. Get Single Security Event by ID (with Evidence Dossier)
   */
  getSecurityEvent: async (securityEventId, organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const event = getStoredSecurityEvents().find(
      (e) => e.securityEventId === securityEventId && e.organizationId === orgId
    );
    if (!event) return null;

    // Enhance with Phase 7 Unified Timeline if available
    let relatedTimeline = null;
    if (event.normalizedPlate) {
      try {
        relatedTimeline = await entryExitService.getVehicleTimeline(event.normalizedPlate, orgId);
      } catch {
        // Fallback
      }
    }

    return {
      ...event,
      relatedTimeline,
    };
  },

  /**
   * 8. Alert Lifecycle State Transitions
   */

  // A. Acknowledge Alert (OPEN -> ACKNOWLEDGED)
  acknowledgeSecurityEvent: async (securityEventId, notes = '', userId = 'operator_01', organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredSecurityEvents();
    const index = events.findIndex((e) => e.securityEventId === securityEventId && e.organizationId === orgId);

    if (index === -1) throw new Error('Security event not found.');

    const now = new Date().toISOString();
    events[index] = {
      ...events[index],
      status: ALERT_STATUSES.ACKNOWLEDGED,
      assignedTo: userId,
      acknowledgedAt: now,
      updatedAt: now,
    };
    saveStoredSecurityEvents(events);

    await auditService.logAction(
      {
        userId,
        action: 'SECURITY_EVENT_ACKNOWLEDGED',
        targetEventId: securityEventId,
        details: notes || `Alert ${securityEventId} acknowledged by operator ${userId}`,
      },
      orgId
    );

    return events[index];
  },

  // B. Investigate Alert (ACKNOWLEDGED / OPEN -> INVESTIGATING)
  investigateSecurityEvent: async (securityEventId, notes = '', userId = 'operator_01', organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredSecurityEvents();
    const index = events.findIndex((e) => e.securityEventId === securityEventId && e.organizationId === orgId);

    if (index === -1) throw new Error('Security event not found.');

    const now = new Date().toISOString();
    events[index] = {
      ...events[index],
      status: ALERT_STATUSES.INVESTIGATING,
      assignedTo: userId,
      updatedAt: now,
    };
    saveStoredSecurityEvents(events);

    await auditService.logAction(
      {
        userId,
        action: 'ALERT_INVESTIGATED',
        targetEventId: securityEventId,
        details: notes || `Investigation active for alert ${securityEventId}`,
      },
      orgId
    );

    return events[index];
  },

  // C. Resolve Alert (INVESTIGATING / OPEN / ACKNOWLEDGED -> RESOLVED)
  resolveSecurityEvent: async (securityEventId, resolutionNotes = '', userId = 'operator_01', organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredSecurityEvents();
    const index = events.findIndex((e) => e.securityEventId === securityEventId && e.organizationId === orgId);

    if (index === -1) throw new Error('Security event not found.');

    const now = new Date().toISOString();
    events[index] = {
      ...events[index],
      status: ALERT_STATUSES.RESOLVED,
      resolvedAt: now,
      resolutionNotes: resolutionNotes || 'Resolved by security team.',
      updatedAt: now,
    };
    saveStoredSecurityEvents(events);

    await auditService.logAction(
      {
        userId,
        action: 'ALERT_RESOLVED',
        targetEventId: securityEventId,
        details: resolutionNotes || `Security incident ${securityEventId} resolved.`,
      },
      orgId
    );

    return events[index];
  },

  // D. Dismiss Alert (OPEN / ACKNOWLEDGED -> DISMISSED)
  dismissSecurityEvent: async (securityEventId, dismissReason = '', userId = 'operator_01', organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredSecurityEvents();
    const index = events.findIndex((e) => e.securityEventId === securityEventId && e.organizationId === orgId);

    if (index === -1) throw new Error('Security event not found.');

    const now = new Date().toISOString();
    events[index] = {
      ...events[index],
      status: ALERT_STATUSES.DISMISSED,
      resolutionNotes: `Dismissed: ${dismissReason || 'False positive / Authorized manual override'}`,
      updatedAt: now,
    };
    saveStoredSecurityEvents(events);

    await auditService.logAction(
      {
        userId,
        action: 'ALERT_DISMISSED',
        targetEventId: securityEventId,
        details: dismissReason || `Alert ${securityEventId} dismissed as false positive.`,
      },
      orgId
    );

    return events[index];
  },

  // E. Escalate Alert (Escalates severity to CRITICAL & logs incident)
  escalateSecurityEvent: async (securityEventId, notes = '', userId = 'operator_01', organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const events = getStoredSecurityEvents();
    const index = events.findIndex((e) => e.securityEventId === securityEventId && e.organizationId === orgId);

    if (index === -1) throw new Error('Security event not found.');

    const now = new Date().toISOString();
    events[index] = {
      ...events[index],
      severity: ALERT_SEVERITIES.CRITICAL,
      status: ALERT_STATUSES.INVESTIGATING,
      escalatedAt: now,
      escalationLevel: 'SOC_TIER_2_ESCALATION',
      updatedAt: now,
    };
    saveStoredSecurityEvents(events);

    await auditService.logAction(
      {
        userId,
        action: 'ALERT_ESCALATED',
        targetEventId: securityEventId,
        details: notes || `Alert ${securityEventId} escalated to CRITICAL priority.`,
      },
      orgId
    );

    return events[index];
  },

  /**
   * 9. Security Operational Metrics & Analytics Rollup
   */
  getSecurityMetrics: async (organizationId = 'org_nexus_01', timeRange = 'TODAY') => {
    const orgId = organizationId || 'org_nexus_01';
    const allEvents = await securityService.getSecurityEvents(orgId, { dateRange: 'ALL' });
    const periodEvents = await securityService.getSecurityEvents(orgId, { dateRange: timeRange });

    const openAlerts = allEvents.filter((e) => e.status === ALERT_STATUSES.OPEN).length;
    const criticalAlerts = allEvents.filter((e) => e.severity === ALERT_SEVERITIES.CRITICAL && e.status !== ALERT_STATUSES.RESOLVED && e.status !== ALERT_STATUSES.DISMISSED).length;
    const highAlerts = allEvents.filter((e) => e.severity === ALERT_SEVERITIES.HIGH && e.status !== ALERT_STATUSES.RESOLVED && e.status !== ALERT_STATUSES.DISMISSED).length;
    const mediumAlerts = allEvents.filter((e) => e.severity === ALERT_SEVERITIES.MEDIUM && e.status !== ALERT_STATUSES.RESOLVED && e.status !== ALERT_STATUSES.DISMISSED).length;
    const lowAlerts = allEvents.filter((e) => e.severity === ALERT_SEVERITIES.LOW && e.status !== ALERT_STATUSES.RESOLVED && e.status !== ALERT_STATUSES.DISMISSED).length;

    const unresolved = openAlerts + allEvents.filter((e) => e.status === ALERT_STATUSES.ACKNOWLEDGED || e.status === ALERT_STATUSES.INVESTIGATING).length;
    const alertsToday = periodEvents.length;
    const resolvedToday = periodEvents.filter((e) => e.status === ALERT_STATUSES.RESOLVED).length;

    // Specific threat types
    const accessDeniedEvents = periodEvents.filter((e) => e.eventType === SECURITY_EVENT_TYPES.ACCESS_DENIED).length;
    const restrictedVehicleEvents = periodEvents.filter((e) => e.eventType === SECURITY_EVENT_TYPES.RESTRICTED_VEHICLE).length;
    const watchlistEvents = periodEvents.filter((e) => e.eventType === SECURITY_EVENT_TYPES.WATCHLIST_VEHICLE).length;
    const repeatedDenialEvents = periodEvents.filter((e) => e.eventType === SECURITY_EVENT_TYPES.REPEATED_ACCESS_DENIAL).length;

    // Average resolution time for resolved alerts
    let totalResolutionMinutes = 0;
    let resolvedCount = 0;
    allEvents.forEach((e) => {
      if (e.resolvedAt && e.createdAt) {
        const diffMs = Math.max(0, new Date(e.resolvedAt).getTime() - new Date(e.createdAt).getTime());
        totalResolutionMinutes += Math.round(diffMs / (60 * 1000));
        resolvedCount++;
      }
    });

    const averageResolutionMinutes = resolvedCount > 0 ? Math.round(totalResolutionMinutes / resolvedCount) : 0;

    return {
      openAlerts,
      criticalAlerts,
      highAlerts,
      mediumAlerts,
      lowAlerts,
      unresolved,
      alertsToday,
      resolvedToday,
      accessDeniedEvents,
      restrictedVehicleEvents,
      watchlistEvents,
      repeatedDenialEvents,
      averageResolutionMinutes,
    };
  },

  /**
   * 10. Reset store to default state (Testing utility)
   */
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEYS.SECURITY_EVENTS, JSON.stringify(DEFAULT_SECURITY_EVENTS));
    localStorage.setItem(STORAGE_KEYS.SECURITY_CONFIGS, JSON.stringify({}));
  },
};

export default securityService;
