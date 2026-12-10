import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrganizations = useCallback(async () => {
    try {
      const orgs = await authService.fetchOrganizations();
      if (Array.isArray(orgs)) {
        setOrganizations(orgs);
        return orgs;
      }
    } catch {
      // ignore if unauthenticated
    }
    return [];
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const profile = await authService.getProfile();
        if (profile?.user) {
          setUser(profile.user);
          const orgList = await loadOrganizations();
          const savedOrgStr = localStorage.getItem('plateguard_org');
          let activeOrg = profile.organization;
          if (profile.user.role === 'super_admin' && savedOrgStr) {
            try {
              const parsed = JSON.parse(savedOrgStr);
              const matched = orgList.find((o) => o.id === parsed.id);
              if (matched) activeOrg = matched;
            } catch {
              // ignore
            }
          }
          if (!activeOrg && orgList.length > 0) {
            activeOrg = orgList[0];
            localStorage.setItem('plateguard_org', JSON.stringify(activeOrg));
          }
          setOrganization(activeOrg || null);
        }
      } catch (err) {
        console.error('Failed to restore auth session:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, [loadOrganizations]);

  useEffect(() => {
    const handleUnauthorized = () => {
      authService.logout();
      setUser(null);
      setOrganization(null);
      setOrganizations([]);
    };
    window.addEventListener('plateguard:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('plateguard:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      setUser(response.user);
      const orgList = await loadOrganizations();
      let activeOrg = response.organization;
      if (!activeOrg && orgList.length > 0) {
        activeOrg = orgList[0];
        localStorage.setItem('plateguard_org', JSON.stringify(activeOrg));
      }
      setOrganization(activeOrg || null);
      return response;
    } finally {
      setLoading(false);
    }
  };

  const register = async (onboardingData) => {
    setLoading(true);
    try {
      const response = await authService.register(onboardingData);
      setUser(response.user);
      setOrganization(response.organization);
      await loadOrganizations();
      return response;
    } finally {
      setLoading(false);
    }
  };

  const switchOrganization = (orgId) => {
    if ((user?.role || '').toLowerCase() !== 'super_admin') return;
    const targetOrg = organizations.find((o) => o.id === orgId);
    if (targetOrg) {
      setOrganization(targetOrg);
      localStorage.setItem('plateguard_org', JSON.stringify(targetOrg));
    }
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setOrganization(null);
    setOrganizations([]);
  };

  const roleLower = (user?.role || '').toLowerCase();
  const isAuthenticated = Boolean(user);
  const isSuperAdmin = roleLower === 'super_admin';
  const isAdmin = roleLower === 'admin' || roleLower === 'org_admin' || isSuperAdmin;
  const isOperator = roleLower === 'operator' || roleLower === 'security_staff';

  const value = {
    user,
    currentUser: user,
    organization,
    currentOrg: organization,
    organizations,
    loading,
    isAuthenticated,
    isAdmin,
    isOperator,
    isSuperAdmin,
    login,
    register,
    logout,
    switchOrganization,
    refreshOrganizations: loadOrganizations,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export default AuthContext;
