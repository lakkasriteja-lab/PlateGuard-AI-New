import { useState, useEffect, useCallback } from "react";
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  ScanLine,
  Car,
  ParkingSquare,
  Receipt,
  BarChart3,
  FileSpreadsheet,
  Building2,
  Bell,
  LogOut,
  ChevronDown,
  UserCheck,
  Sparkles,
  Clock,
  Menu,
  X,
  Radio,
  ExternalLink,
  Lock,
  ShieldAlert,
  Settings as SettingsIcon,
  ArrowRightLeft,
  Video,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useVehicleData } from '../../context/VehicleDataContext';
import Badge from '../ui/Badge';
import notificationsService from '../../services/notifications';

export const AppLayout = ({ children }) => {
  const {
    user,
    currentUser,
    organization,
    currentOrg,
    organizations,
    isAdmin,
    isOperator,
    isSuperAdmin,
    switchRole,
    switchOrganization,
    logout,
  } = useAuth();

  const { success, info } = useToast();
  const { accessLogs } = useVehicleData();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isOrgDropdownOpen, setIsOrgDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // Master navigation item list with role scopes
  const allNavItems = [
    { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, badge: null, roles: ['admin', 'operator', 'super_admin'] },
    { name: 'AI ANPR Scanner', path: '/app/scanner', icon: ScanLine, badge: 'Live', roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Vehicle Access', path: '/app/vehicles', icon: Car, badge: null, roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Smart Parking & Grid', path: '/app/parking', icon: ParkingSquare, badge: '2D', roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Access Control', path: '/app/access-control', icon: Lock, badge: null, roles: ['admin', 'super_admin'] },
    { name: 'Entry / Exit Intelligence', path: '/app/entry-exit', icon: ArrowRightLeft, badge: 'Phase 7', roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Edge Cameras & Streams', path: '/app/cameras', icon: Video, badge: 'Phase 8', roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Security Alerts', path: '/app/alerts', icon: ShieldAlert, badge: null, roles: ['admin', 'operator', 'super_admin'] },
    { name: 'Gate Billing & Checkout', path: '/app/billing', icon: Receipt, badge: null, roles: ['admin', 'super_admin'] },
    { name: 'Analytics & Telemetry', path: '/app/analytics', icon: BarChart3, badge: null, roles: ['admin', 'super_admin'] },
    { name: 'Reports & CSV Export', path: '/app/reports', icon: FileSpreadsheet, badge: null, roles: ['admin', 'super_admin'] },
    { name: 'System Settings', path: '/app/settings', icon: SettingsIcon, badge: null, roles: ['admin', 'super_admin'] },
    { name: 'Multi-Tenant Orgs', path: '/app/organizations', icon: Building2, badge: 'Super', roles: ['super_admin'] },
  ];

  // Filter navigation items based on active role
  const userRoleKey = isSuperAdmin ? 'super_admin' : isOperator ? 'operator' : 'admin';
  const visibleNavItems = allNavItems.filter((item) => item.roles.includes(userRoleKey));

  const handleRoleChange = async (roleKey) => {
    await switchRole(roleKey);
    setIsRoleDropdownOpen(false);
    info(`Switched active workspace to ${roleKey.replace('_', ' ').toUpperCase()}`);
  };

  const handleOrgChange = (orgId) => {
    switchOrganization(orgId);
    setIsOrgDropdownOpen(false);
    success('Switched organization context.');
  };

  const handleLogout = async () => {
    await logout();
    success('Signed out successfully.');
    navigate('/login', { replace: true });
  };

  const activeUser = user || currentUser || { name: 'User', role: 'ADMIN', roleLabel: 'Administrator' };
  const activeOrg = organization || currentOrg || { name: 'Workspace', plan: 'Commercial', id: 'org_nexus_01' };

  const [liveNotifications, setLiveNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load live notifications
  const loadNotifications = useCallback(async () => {
    try {
      const orgId = activeOrg.id || 'org_nexus_01';
      const [notifs, count] = await Promise.all([
        notificationsService.getNotifications(orgId),
        notificationsService.getUnreadCount(orgId),
      ]);
      setLiveNotifications(notifs);
      setUnreadCount(count);
    } catch {
      // Fallback
    }
  }, [activeOrg.id]);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 10000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleNotificationClick = async (notif) => {
    try {
      await notificationsService.markAsRead(notif.notificationId, activeOrg.id);
      loadNotifications();
      setIsNotificationsOpen(false);
      if (notif.securityEventId) {
        navigate(`/app/alerts?id=${notif.securityEventId}`);
      } else {
        navigate('/app/alerts');
      }
    } catch {
      navigate('/app/alerts');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsService.markAllAsRead(activeOrg.id);
      loadNotifications();
      success('Marked all notifications as read.');
    } catch {
      // Fallback
    }
  };

  return (
    <div className="min-h-screen bg-[#07152B] text-[#F8FAFC] flex flex-col font-sans selection:bg-[#146CFF] selection:text-white">
      {/* =========================================================
          TOP ENTERPRISE HEADER
      ========================================================== */}
      <header className="sticky top-0 z-40 bg-[#0D1D36]/95 border-b border-white/10 backdrop-blur-xl px-4 lg:px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          {/* Mobile Sidebar Toggle */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl text-[#94A3B8] hover:text-white hover:bg-white/5 focus:outline-none"
            aria-label="Toggle menu"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-md shadow-[#146CFF]/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="h-5 w-5 text-[#20D9FF]" />
              <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#20D9FF] animate-pulse" />
            </div>
            <div className="flex flex-col text-left">
              <span className="flex items-center gap-1 text-base font-extrabold tracking-tight text-[#F8FAFC]">
                PlateGuard <span className="text-[#20D9FF]">Console</span>
              </span>
              <span className="text-[8px] font-semibold uppercase tracking-widest text-[#94A3B8]">
                Enterprise Edition
              </span>
            </div>
          </Link>

          {/* Organization Switcher Dropdown */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setIsOrgDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#20D9FF]/30 text-xs font-semibold text-[#F8FAFC] transition-all"
            >
              <Building2 className="w-3.5 h-3.5 text-[#20D9FF]" />
              <span>{activeOrg.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            </button>

            {isOrgDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-[#0D1D36] border border-[#20D9FF]/30 shadow-2xl p-2 z-50 animate-in fade-in">
                <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] border-b border-white/10 mb-1 text-left">
                  Select Organization Context
                </div>
                {organizations.map((org) => (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => handleOrgChange(org.id)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold text-left transition-all ${
                      activeOrg.id === org.id
                        ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <div>
                      <div className="text-[#F8FAFC]">{org.name}</div>
                      <div className="text-[10px] text-[#94A3B8] font-normal">{org.category}</div>
                    </div>
                    {activeOrg.id === org.id && <span className="text-emerald-400 text-xs">●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Action & Impersonate Bar */}
        <div className="flex items-center gap-3">
          {/* Live System Clock & AI Status */}
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-[#94A3B8]">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold font-mono text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              ANPR 42ms
            </span>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-1 font-mono text-[11px] text-[#F8FAFC]">
              <Clock className="w-3.5 h-3.5 text-[#20D9FF]" />
              {currentTime}
            </div>
          </div>

          {/* Notifications Alert Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen((prev) => !prev);
                loadNotifications();
              }}
              className="relative p-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#20D9FF]/30 text-[#94A3B8] hover:text-white transition-all focus:outline-none"
              aria-label="Alerts"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow-lg animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-84 rounded-2xl bg-[#0D1D36] border border-[#20D9FF]/30 shadow-2xl p-4 z-50 animate-in fade-in text-left">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                      Security Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-bold text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded">
                        {unreadCount} Unread
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[10px] text-[#20D9FF] hover:underline font-medium"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                  {liveNotifications.length === 0 ? (
                    <div className="text-xs text-[#94A3B8] text-center py-6">
                      No security notifications recorded
                    </div>
                  ) : (
                    liveNotifications.slice(0, 8).map((notif) => (
                      <div
                        key={notif.notificationId}
                        onClick={() => handleNotificationClick(notif)}
                        className={`p-2.5 rounded-xl border text-xs flex flex-col gap-1 cursor-pointer transition-all ${
                          notif.status === 'UNREAD'
                            ? 'bg-[#2D0F16]/60 border-rose-500/30 hover:border-rose-500/60'
                            : 'bg-white/[0.02] border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-white text-xs truncate max-w-[180px]">
                            {notif.title}
                          </span>
                          <span className="text-[9px] text-[#94A3B8] font-mono">
                            {notif.timestamp ? new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'now'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#CBD5E1] line-clamp-2">{notif.message}</p>
                        {notif.metadata?.plate && (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-mono text-[10px] text-[#20D9FF] font-bold px-1.5 py-0.5 rounded bg-black/40 border border-white/10">
                              {notif.metadata.plate}
                            </span>
                            <span className="text-[9px] text-[#64748B]">
                              {notif.metadata.gateId || 'Main Gate'}
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2.5 border-t border-white/10 mt-3 flex items-center justify-between text-xs">
                  <Link
                    to="/app/alerts"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-[#20D9FF] hover:underline font-semibold text-xs flex items-center gap-1 w-full justify-center"
                  >
                    <span>Open Security Center →</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Role Switcher Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsRoleDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#146CFF]/20 to-[#20D9FF]/10 border border-[#20D9FF]/30 hover:border-[#20D9FF] text-xs font-semibold text-[#F8FAFC] transition-all"
            >
              <div className="w-6 h-6 rounded-full bg-[#146CFF] text-[#20D9FF] flex items-center justify-center font-bold text-[10px] border border-[#20D9FF]/40">
                {activeUser.name ? activeUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-[11px] font-bold text-[#F8FAFC] leading-none">
                  {activeUser.name}
                </span>
                <span className="text-[9px] text-[#20D9FF] font-medium leading-tight">
                  {activeUser.roleLabel || (isAdmin ? 'Admin' : 'Operator')}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            </button>

            {isRoleDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0D1D36] border border-[#20D9FF]/30 shadow-2xl p-2 z-50 animate-in fade-in text-left">
                <div className="px-3 py-2 border-b border-white/10 mb-1">
                  <div className="text-xs font-bold text-[#F8FAFC]">{activeUser.name}</div>
                  <div className="text-[10px] text-[#94A3B8]">{activeUser.email}</div>
                  <div className="mt-1 inline-block px-1.5 py-0.5 rounded bg-[#146CFF]/20 text-[#20D9FF] text-[9px] font-mono font-bold uppercase">
                    {activeUser.roleLabel || activeUser.role}
                  </div>
                </div>

                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#20D9FF]" />
                  Switch Demo Role
                </div>

                <button
                  type="button"
                  onClick={() => handleRoleChange('org_admin')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-left transition-all ${
                    activeUser.role === 'org_admin'
                      ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div>
                    <div className="text-[#F8FAFC]">Organization Admin</div>
                    <div className="text-[10px] text-[#94A3B8]">Full Organization Control</div>
                  </div>
                  {activeUser.role === 'org_admin' && <span className="text-emerald-400">●</span>}
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleChange('security_staff')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-left transition-all ${
                    activeUser.role === 'security_staff'
                      ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div>
                    <div className="text-[#F8FAFC]">Security / Gate Staff</div>
                    <div className="text-[10px] text-[#94A3B8]">Gate Scanner Operations</div>
                  </div>
                  {activeUser.role === 'security_staff' && <span className="text-emerald-400">●</span>}
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleChange('super_admin')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-left transition-all ${
                    activeUser.role === 'super_admin'
                      ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40'
                      : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div>
                    <div className="text-[#F8FAFC]">Super Administrator</div>
                    <div className="text-[10px] text-[#94A3B8]">Global Platform Director</div>
                  </div>
                  {activeUser.role === 'super_admin' && <span className="text-emerald-400">●</span>}
                </button>

                <div className="border-t border-white/10 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-all text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* =========================================================
          MAIN WORKSPACE LAYOUT (SIDEBAR + CONTENT)
      ========================================================== */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-30 w-64 bg-[#0D1D36] border-r border-white/10 pt-16 lg:pt-0 transform transition-transform duration-300 lg:static lg:translate-x-0 flex flex-col justify-between ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Navigation Links */}
          <div className="p-4 flex flex-col gap-1.5 overflow-y-auto">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#94A3B8] text-left">
              Operational Modules ({isAdmin ? 'ADMIN' : 'OPERATOR'})
            </div>

            {visibleNavItems.map((item) => {
              const IconComp = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#146CFF] to-[#0D1D36] text-white border border-[#20D9FF]/40 shadow-lg shadow-[#146CFF]/20 font-bold'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <IconComp className="w-4 h-4 text-[#20D9FF]" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#20D9FF]/20 text-[#20D9FF] border border-[#20D9FF]/30 font-mono">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          {/* Sidebar Footer Info */}
          <div className="p-4 border-t border-white/10 flex flex-col gap-3">
            <div className="p-3 rounded-xl bg-[#07152B] border border-white/5 text-[11px] text-[#94A3B8] flex flex-col gap-1 text-left">
              <div className="flex items-center justify-between">
                <span className="text-[#F8FAFC] font-semibold truncate">{activeOrg.name}</span>
                <span className="text-[10px] text-emerald-400 font-mono">ACTIVE</span>
              </div>
              <div className="text-[10px] text-[#64748B]">Plan: {activeOrg.plan || 'Commercial'}</div>
            </div>

            <div className="flex items-center justify-between px-1">
              <Link
                to="/"
                className="flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#20D9FF] transition-colors"
              >
                <span>Website</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Backdrop for mobile sidebar */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-sm"
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#07152B]">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
