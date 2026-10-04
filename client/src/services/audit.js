/**
 * PLATEGUARD AI — OPERATOR AUDIT TRAIL & AUTOMATED REPORTING ENGINE
 * Phase 10: Security Audit Logging, Report Aggregation & CSV Export
 *
 * Capabilities:
 * 1. Operator Action Auditing (Acknowledge, Investigate, Resolve, Dismiss, Escalate, Manual Event).
 * 2. Multi-Domain Security Audit Report Synthesis (Security Events, Access Denials, Movements).
 * 3. RFC-4180 Compliant Client-Side CSV Export with genuine system fields.
 */

const STORAGE_KEYS = {
  AUDIT_LOGS: 'plateguard_audit_logs',
};

// Seed initial audit events
export const DEFAULT_AUDIT_LOGS = [
  {
    auditId: 'AUD-001',
    organizationId: 'org_nexus_01',
    userId: 'usr_admin_01',
    userName: 'Admin User',
    userRole: 'ADMIN',
    action: 'SECURITY_EVENT_ACKNOWLEDGED',
    targetEventId: 'SEC-EVT-SEED-01',
    details: 'Acknowledged watchlist vehicle alert. Physical security dispatched to Gate Alpha.',
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    ipAddress: '192.168.1.100',
  },
  {
    auditId: 'AUD-002',
    organizationId: 'org_nexus_01',
    userId: 'usr_admin_01',
    userName: 'Admin User',
    userRole: 'ADMIN',
    action: 'SECURITY_CONFIG_UPDATED',
    targetEventId: 'CONFIG',
    details: 'Updated unknown vehicle observation threshold to 3 within 30 minutes.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    ipAddress: '192.168.1.100',
  },
  {
    auditId: 'AUD-003',
    organizationId: 'org_apollo_02',
    userId: 'usr_apollo_admin',
    userName: 'Apollo Security Lead',
    userRole: 'ADMIN',
    action: 'ALERT_RESOLVED',
    targetEventId: 'SEC-EVT-SEED-03',
    details: 'Visitor verified at front desk and temporary badge issued.',
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    ipAddress: '10.0.0.15',
  },
];

const getStoredAuditLogs = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(DEFAULT_AUDIT_LOGS));
      return DEFAULT_AUDIT_LOGS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_AUDIT_LOGS;
  }
};

const saveStoredAuditLogs = (logs) => {
  try {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
  } catch (err) {
    console.error('[AuditService] Error saving audit logs:', err);
  }
};

export const auditService = {
  /**
   * 1. Log an immutable human operator or system action
   */
  logAction: async (data, organizationId = 'org_nexus_01') => {
    const orgId = organizationId || 'org_nexus_01';
    const auditId = data.auditId || `AUD-${Date.now().toString().slice(-6)}`;
    const timestamp = data.timestamp || new Date().toISOString();

    const newLog = {
      auditId,
      organizationId: orgId,
      userId: data.userId || 'system',
      userName: data.userName || 'System Engine',
      userRole: data.userRole || 'SYSTEM',
      action: data.action || 'SECURITY_ACTION',
      targetEventId: data.targetEventId || null,
      details: data.details || data.notes || '',
      timestamp,
      ipAddress: data.ipAddress || '127.0.0.1 (Console)',
      metadata: data.metadata || {},
    };

    const current = getStoredAuditLogs();
    const updated = [newLog, ...current.slice(0, 199)];
    saveStoredAuditLogs(updated);

    return newLog;
  },

  /**
   * 2. Query filterable audit events
   */
  getAuditEvents: async (organizationId = 'org_nexus_01', filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let logs = getStoredAuditLogs().filter((l) => l.organizationId === orgId);

    if (filters.action && filters.action !== 'ALL') {
      logs = logs.filter((l) => l.action === filters.action);
    }
    if (filters.userId && filters.userId !== 'ALL') {
      logs = logs.filter((l) => l.userId === filters.userId);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          l.auditId.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.userName.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          (l.targetEventId && l.targetEventId.toLowerCase().includes(q))
      );
    }

    // Time filter
    if (filters.timeRange && filters.timeRange !== 'ALL') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
      const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

      logs = logs.filter((l) => {
        const t = new Date(l.timestamp).getTime();
        switch (filters.timeRange) {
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

    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  /**
   * 3. Compile Full System Audit Report
   */
  generateAuditReport: async (organizationId = 'org_nexus_01', timeRange = 'TODAY') => {
    const orgId = organizationId || 'org_nexus_01';
    const auditLogs = await auditService.getAuditEvents(orgId, { timeRange });

    const totalActions = auditLogs.length;
    const acknowledgments = auditLogs.filter((l) => l.action === 'SECURITY_EVENT_ACKNOWLEDGED').length;
    const resolutions = auditLogs.filter((l) => l.action === 'ALERT_RESOLVED').length;
    const investigations = auditLogs.filter((l) => l.action === 'ALERT_INVESTIGATED').length;
    const manualFlags = auditLogs.filter((l) => l.action === 'MANUAL_SECURITY_EVENT_CREATED').length;

    return {
      organizationId: orgId,
      timeRange,
      generatedAt: new Date().toISOString(),
      summary: {
        totalActions,
        acknowledgments,
        resolutions,
        investigations,
        manualFlags,
      },
      auditLogs,
    };
  },

  /**
   * 4. Export Audit Data to RFC-4180 CSV
   */
  exportAuditData: async (records = [], organizationName = 'PlateGuard') => {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error('No records available to export.');
    }

    const headers = [
      'Audit ID',
      'Timestamp (ISO)',
      'Action Taken',
      'Operator / User',
      'Role',
      'Target Event ID',
      'Details / Notes',
      'IP Address',
    ];

    const escapeCsvField = (field) => {
      if (field === null || field === undefined) return '""';
      const str = String(field).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = records.map((r) => [
      escapeCsvField(r.auditId || r.id),
      escapeCsvField(r.timestamp),
      escapeCsvField(r.action || r.eventType || r.event),
      escapeCsvField(r.userName || r.operator || 'System'),
      escapeCsvField(r.userRole || 'OPERATOR'),
      escapeCsvField(r.targetEventId || r.targetId || 'N/A'),
      escapeCsvField(r.details || r.description || r.reason || ''),
      escapeCsvField(r.ipAddress || 'Console'),
    ]);

    const csvContent = [headers.map(escapeCsvField).join(','), ...rows.map((row) => row.join(','))].join('\r\n');
    return csvContent;
  },

  /**
   * 5. Reset store to defaults (Testing utility)
   */
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(DEFAULT_AUDIT_LOGS));
  },
};

export default auditService;
