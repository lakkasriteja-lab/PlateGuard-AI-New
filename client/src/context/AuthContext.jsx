import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Restore session from authService on initial mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const profile = await authService.getProfile();
        if (profile?.user) {
          setUser(profile.user);
          setOrganization(profile.organization);
        }
        setOrganizations(authService.getOrganizations());
      } catch (err) {
        console.error('Failed to restore auth session:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  /**
   * Log in with email & password
   */
  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      setUser(response.user);
      setOrganization(response.organization);
      setOrganizations(authService.getOrganizations());
      return response;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fast evaluation 1-click demo login
   */
  const demoLogin = async (roleKey) => {
    setLoading(true);
    try {
      const response = await authService.demoLogin(roleKey);
      setUser(response.user);
      setOrganization(response.organization);
      setOrganizations(authService.getOrganizations());
      return response;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Register a new organization & its first administrator
   */
  const register = async (onboardingData) => {
    setLoading(true);
    try {
      const response = await authService.register(onboardingData);
      setUser(response.user);
      setOrganization(response.organization);
      setOrganizations(authService.getOrganizations());
      return response;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Switch active role for demo impersonation
   */
  const switchRole = async (roleKey) => {
    await demoLogin(roleKey);
  };

  /**
   * Switch active organization context
   */
  const switchOrganization = (orgId) => {
    const allOrgs = authService.getOrganizations();
    const targetOrg = allOrgs.find((o) => o.id === orgId);
    if (targetOrg) {
      setOrganization(targetOrg);
      localStorage.setItem('plateguard_org', JSON.stringify(targetOrg));
      if (user && user.role !== 'super_admin') {
        const updatedUser = { ...user, orgId: targetOrg.id, organization: targetOrg.name };
        setUser(updatedUser);
        localStorage.setItem('plateguard_user', JSON.stringify(updatedUser));
      }
    }
  };

  /**
   * Sign out and clear active session
   */
  const logout = async () => {
    await authService.logout();
    setUser(null);
    setOrganization(null);
  };

  // Helper flags
  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === 'org_admin' || user?.role === 'super_admin' || user?.role === 'ADMIN';
  const isOperator = user?.role === 'security_staff' || user?.role === 'OPERATOR';
  const isSuperAdmin = user?.role === 'super_admin';

  const value = {
    user,
    currentUser: user, // Alias for backward compatibility
    organization: organization || { name: 'PlateGuard AI', plan: 'Enterprise' },
    currentOrg: organization || { name: 'PlateGuard AI', plan: 'Enterprise' }, // Alias for backward compatibility
    organizations,
    isAuthenticated,
    loading,
    isAdmin,
    isOperator,
    isSuperAdmin,
    login,
    demoLogin,
    register,
    logout,
    switchRole,
    switchOrganization,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
