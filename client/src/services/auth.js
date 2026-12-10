import apiClient from './api.js';

const normalizeUser = (user, org) => {
  if (!user) return null;
  const role = (user.role || 'operator').toLowerCase();
  const roleLabel =
    role === 'super_admin'
      ? 'Platform Super Admin'
      : role === 'admin' || role === 'org_admin'
      ? 'Organization Admin'
      : 'Security Operator';

  return {
    ...user,
    orgId: user.organization_id || org?.id || null,
    organization: org?.name || null,
    roleLabel,
  };
};

export const authService = {
  register: async (onboardingData) => {
    const payload = {
      name: onboardingData.adminName.trim(),
      email: onboardingData.email.trim().toLowerCase(),
      password: onboardingData.password,
      organization_name: onboardingData.organizationName.trim(),
      category: onboardingData.organizationType || 'Campus',
      subscription_plan: onboardingData.subscriptionPlan || 'Pro',
    };
    const data = await apiClient.post('/auth/register', payload);
    const normalizedUser = normalizeUser(data.user, data.organization);
    localStorage.setItem('plateguard_token', data.token);
    localStorage.setItem('plateguard_user', JSON.stringify(normalizedUser));
    if (data.organization) {
      localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
    }
    return { token: data.token, user: normalizedUser, organization: data.organization };
  },

  login: async ({ email, password }) => {
    const data = await apiClient.post('/auth/login', {
      email: (email || '').trim().toLowerCase(),
      password: password || '',
    });
    const normalizedUser = normalizeUser(data.user, data.organization);
    localStorage.setItem('plateguard_token', data.token);
    localStorage.setItem('plateguard_user', JSON.stringify(normalizedUser));
    if (data.organization) {
      localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
    } else {
      localStorage.removeItem('plateguard_org');
    }
    return { token: data.token, user: normalizedUser, organization: data.organization };
  },

  getProfile: async () => {
    const token = localStorage.getItem('plateguard_token');
    if (!token) return null;
    try {
      const data = await apiClient.get('/auth/me');
      const normalizedUser = normalizeUser(data.user, data.organization);
      localStorage.setItem('plateguard_user', JSON.stringify(normalizedUser));
      if (data.organization) {
        localStorage.setItem('plateguard_org', JSON.stringify(data.organization));
      }
      return { user: normalizedUser, organization: data.organization };
    } catch {
      localStorage.removeItem('plateguard_token');
      localStorage.removeItem('plateguard_user');
      localStorage.removeItem('plateguard_org');
      return null;
    }
  },

  fetchOrganizations: async () => {
    return await apiClient.get('/organizations');
  },

  createOrganization: async (payload) => {
    return await apiClient.post('/organizations', payload);
  },

  toggleOrganizationStatus: async (orgId, nextStatus) => {
    return await apiClient.patch(`/organizations/${orgId}/status`, null, {
      params: { status_str: nextStatus },
    });
  },

  getCurrentOrganization: async () => {
    return await apiClient.get('/organizations/current');
  },

  updateCurrentOrganization: async (payload) => {
    return await apiClient.put('/organizations/current', payload);
  },

  listUsers: async () => {
    return await apiClient.get('/users');
  },

  createUser: async (payload) => {
    return await apiClient.post('/users', payload);
  },

  logout: async () => {
    localStorage.removeItem('plateguard_token');
    localStorage.removeItem('plateguard_user');
    localStorage.removeItem('plateguard_org');
  },
};

export default authService;
