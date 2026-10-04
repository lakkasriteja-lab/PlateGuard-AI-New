import apiClient from './api.js';

/**
 * PlateGuard AI Authentication & Organization Onboarding Service
 * Connects directly to FastAPI backend /api/v1/auth endpoints with graceful offline fallback.
 */

// Initial Seed Organizations
const DEFAULT_ORGANIZATIONS = [
  {
    id: 'org_nexus_01',
    name: 'Nexus Tech City & Innovation Park',
    category: 'Corporate Campus',
    status: 'ACTIVE',
    slotsTotal: 680,
    slotsOccupied: 412,
    vehiclesRegistered: 1240,
    dailyScans: 3840,
    contactEmail: 'security@nexus.ai',
    plan: 'Campus Enterprise',
    createdAt: '2026-01-15T08:00:00Z',
  },
  {
    id: 'org_apollo_02',
    name: 'Apollo Multi-Specialty Hospital',
    category: 'Hospital',
    status: 'ACTIVE',
    slotsTotal: 450,
    slotsOccupied: 380,
    vehiclesRegistered: 890,
    dailyScans: 2190,
    contactEmail: 'dispatch@apollo.org',
    plan: 'Pro',
    createdAt: '2026-02-01T09:30:00Z',
  },
];

// Initial Seed Users (Password for all defaults: password123)
const DEFAULT_USERS = [
  {
    id: 'usr_sa_01',
    name: 'System Overseer',
    email: 'superadmin@plateguard.ai',
    role: 'super_admin',
    roleLabel: 'Super Administrator',
    orgId: 'org_nexus_01',
    organization: 'PlateGuard Global Platform',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    permissions: ['all', 'manage_orgs', 'global_telemetry', 'billing_admin', 'system_audit'],
  },
  {
    id: 'usr_oa_02',
    name: 'Vikramaditya Rao',
    email: 'admin@nexus.ai',
    role: 'org_admin',
    roleLabel: 'Organization Admin',
    orgId: 'org_nexus_01',
    organization: 'Nexus Tech City',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    permissions: ['manage_vehicles', 'configure_zones', 'view_reports', 'manage_staff', 'set_tariffs'],
  },
  {
    id: 'usr_sec_03',
    name: 'Rajesh Sharma',
    email: 'operator@nexus.ai',
    role: 'security_staff',
    roleLabel: 'Security Staff / Gate Operator',
    orgId: 'org_nexus_01',
    organization: 'Nexus Tech City',
    gateAssignment: 'Gate Alpha (North Terminal)',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    permissions: ['anpr_scanner', 'gate_entry_exit', 'manual_override', 'print_receipts'],
  },
];

const getStoredOrganizations = () => {
  const saved = localStorage.getItem('plateguard_registered_orgs');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem('plateguard_registered_orgs', JSON.stringify(DEFAULT_ORGANIZATIONS));
  return DEFAULT_ORGANIZATIONS;
};

const getStoredUsers = () => {
  const saved = localStorage.getItem('plateguard_registered_users');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem('plateguard_registered_users', JSON.stringify(DEFAULT_USERS));
  return DEFAULT_USERS;
};

export const authService = {
  /**
   * Register a new organization and its first administrator
   */
  register: async (onboardingData) => {
    try {
      const payload = {
        name: onboardingData.adminName.trim(),
        email: onboardingData.email.trim().toLowerCase(),
        password: onboardingData.password,
        organization_name: onboardingData.organizationName.trim(),
        category: onboardingData.organizationType || 'Campus',
        subscription_plan: 'Pro',
      };
      const data = await apiClient.post('/auth/register', payload);
      if (data?.token) {
        localStorage.setItem('plateguard_token', data.token);
        localStorage.setItem('plateguard_user', JSON.stringify(data.user));
        if (data.organization) {
          localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
        }
        return data;
      }
    } catch (err) {
      console.warn('Backend register unavailable, using resilient local auth:', err);
    }

    // Resilient Local Registration Fallback
    const { organizationName, organizationType, adminName, email, password } = onboardingData;
    const normalizedEmail = email.trim().toLowerCase();
    const existingUsers = getStoredUsers();

    if (existingUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email address is already registered. Please sign in.');
    }

    const newOrgId = `org_${Date.now()}`;
    const newOrganization = {
      id: newOrgId,
      name: organizationName.trim(),
      category: organizationType || 'Corporate Campus',
      status: 'ACTIVE',
      slotsTotal: 500,
      slotsOccupied: 0,
      vehiclesRegistered: 0,
      dailyScans: 0,
      contactEmail: normalizedEmail,
      plan: 'Commercial Pro',
      createdAt: new Date().toISOString(),
    };

    const newUserId = `usr_adm_${Date.now()}`;
    const newUser = {
      id: newUserId,
      name: adminName.trim(),
      email: normalizedEmail,
      role: 'org_admin',
      roleLabel: 'Organization Admin',
      orgId: newOrgId,
      organization: newOrganization.name,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      permissions: ['all', 'manage_vehicles', 'configure_zones', 'view_reports', 'manage_staff', 'set_tariffs'],
      createdAt: new Date().toISOString(),
    };

    const orgs = getStoredOrganizations();
    localStorage.setItem('plateguard_registered_orgs', JSON.stringify([newOrganization, ...orgs]));
    localStorage.setItem('plateguard_registered_users', JSON.stringify([...existingUsers, newUser]));

    const mockToken = `pg_dev_jwt_${btoa(JSON.stringify({ sub: newUserId, org: newOrgId, exp: Date.now() + 86400000 }))}`;
    localStorage.setItem('plateguard_token', mockToken);
    localStorage.setItem('plateguard_user', JSON.stringify(newUser));
    localStorage.setItem('plateguard_org', JSON.stringify(newOrganization));

    return {
      token: mockToken,
      user: newUser,
      organization: newOrganization,
    };
  },

  /**
   * Log in user with email and password
   */
  login: async ({ email, password }) => {
    try {
      const data = await apiClient.post('/auth/login', {
        email: (email || '').trim().toLowerCase(),
        password: password || '',
      });
      if (data?.token) {
        localStorage.setItem('plateguard_token', data.token);
        localStorage.setItem('plateguard_user', JSON.stringify(data.user));
        if (data.organization) {
          localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
        }
        return data;
      }
    } catch (err) {
      console.warn('Backend login error or server unavailable:', err);
      if (err.status === 401 || err.status === 403) {
        throw new Error(err.message || 'Invalid email or password.');
      }
    }

    // Local Fallback
    const normalizedEmail = (email || '').trim().toLowerCase();
    const users = getStoredUsers();
    const matchedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!matchedUser) {
      throw new Error('Invalid email or password. Please verify your credentials.');
    }

    const orgs = getStoredOrganizations();
    const org = orgs.find((o) => o.id === matchedUser.orgId) || orgs[0] || DEFAULT_ORGANIZATIONS[0];
    const sanitizedUser = { ...matchedUser };
    delete sanitizedUser.password;

    const mockToken = `pg_dev_jwt_${btoa(JSON.stringify({ sub: sanitizedUser.id, org: org.id, exp: Date.now() + 86400000 }))}`;
    localStorage.setItem('plateguard_token', mockToken);
    localStorage.setItem('plateguard_user', JSON.stringify(sanitizedUser));
    localStorage.setItem('plateguard_org', JSON.stringify(org));

    return {
      token: mockToken,
      user: sanitizedUser,
      organization: org,
    };
  },

  /**
   * Fast evaluation 1-click demo login
   */
  demoLogin: async (roleKey) => {
    const roleNormalized = roleKey === 'admin' ? 'admin' : roleKey === 'super_admin' ? 'super_admin' : 'operator';
    try {
      const data = await apiClient.post('/auth/demo-login', {
        role: roleNormalized,
        org_id: 'org_nexus_01',
      });
      if (data?.token) {
        localStorage.setItem('plateguard_token', data.token);
        localStorage.setItem('plateguard_user', JSON.stringify(data.user));
        if (data.organization) {
          localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
        }
        return data;
      }
    } catch (err) {
      console.warn('Backend demo-login unavailable, using local persona:', err);
    }

    // Local Fallback
    const users = getStoredUsers();
    let targetRole = 'org_admin';
    if (roleKey === 'super_admin') targetRole = 'super_admin';
    if (roleKey === 'operator') targetRole = 'security_staff';

    let matchedUser = users.find((u) => u.role === targetRole || u.role === roleKey);
    if (!matchedUser) {
      matchedUser = DEFAULT_USERS.find((u) => u.role === targetRole) || DEFAULT_USERS[1];
    }

    const orgs = getStoredOrganizations();
    const org = orgs.find((o) => o.id === matchedUser.orgId) || orgs[0] || DEFAULT_ORGANIZATIONS[0];
    const sanitizedUser = { ...matchedUser };
    delete sanitizedUser.password;

    const mockToken = `pg_dev_jwt_${btoa(JSON.stringify({ sub: sanitizedUser.id, org: org.id, exp: Date.now() + 86400000 }))}`;
    localStorage.setItem('plateguard_token', mockToken);
    localStorage.setItem('plateguard_user', JSON.stringify(sanitizedUser));
    localStorage.setItem('plateguard_org', JSON.stringify(org));

    return {
      token: mockToken,
      user: sanitizedUser,
      organization: org,
    };
  },

  /**
   * Retrieve current user profile and session verification
   */
  getProfile: async () => {
    const token = localStorage.getItem('plateguard_token');
    const userStr = localStorage.getItem('plateguard_user');
    const orgStr = localStorage.getItem('plateguard_org');

    if (!token || !userStr) {
      return null;
    }

    try {
      const remote = await apiClient.get('/auth/me');
      if (remote?.user) {
        localStorage.setItem('plateguard_user', JSON.stringify(remote.user));
        if (remote.organization) {
          localStorage.setItem('plateguard_org', JSON.stringify(remote.organization));
        }
        return remote;
      }
    } catch {
      // Offline fallback
    }

    try {
      const user = JSON.parse(userStr);
      const organization = orgStr ? JSON.parse(orgStr) : DEFAULT_ORGANIZATIONS[0];
      return { user, organization };
    } catch {
      return null;
    }
  },

  /**
   * Log out current user and clear sessions
   */
  logout: async () => {
    localStorage.removeItem('plateguard_token');
    localStorage.removeItem('plateguard_user');
    localStorage.removeItem('plateguard_org');
    return { success: true };
  },

  /**
   * Get all registered organizations for tenant switcher
   */
  getOrganizations: () => {
    return getStoredOrganizations();
  },

  fetchOrganizations: async () => {
    try {
      const orgs = await apiClient.get('/organizations');
      if (Array.isArray(orgs) && orgs.length > 0) {
        localStorage.setItem('plateguard_registered_orgs', JSON.stringify(orgs));
        return orgs;
      }
    } catch (err) {
      console.warn('Failed to fetch remote organizations:', err);
    }
    return getStoredOrganizations();
  },
};

export default authService;
