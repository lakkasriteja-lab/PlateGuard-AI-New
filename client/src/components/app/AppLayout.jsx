import React, { useState, useEffect, useCallback } from 'react';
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
  Menu,
  X,
  Lock,
  ShieldAlert,
  Settings as SettingsIcon,
  ArrowRightLeft,
  Video,
  CheckCheck,
  FlaskConical,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import notificationsService from '../../services/notifications';
import telemetryService from '../../services/telemetry';
import StatusBadge from '../ui/StatusBadge';

export const AppLayout = ({ children }) => {
  const {
    user,
    organization,
    organizations,
    isAdmin,
    isSuperAdmin,
    switchOrganization,
    logout,
  } = useAuth();

  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOrgDropdownOpen, setIsOrgDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [systemHealth, setSystemHealth] = useState({ status: 'CHECKING', engine: '' });

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const navGroups = [
    {
      label: 'Operations',
      items: [
        { name: 'Command Center', path: '/app/dashboard', icon: LayoutDashboard, adminOnly: false },
        { name: 'ANPR Workspace', path: '/app/scanner', icon: ScanLine, adminOnly: false },
        { name: 'Vehicle Registry', path: '/app/vehicles', icon: Car, adminOnly: false },
        { name: 'Entry & Exit', path: '/app/entry-exit', icon: ArrowRightLeft, adminOnly: false },
      ],
    },
    {
      label: 'Infrastructure',
      items: [
        { name: 'Smart Parking', path: '/app/parking', icon: ParkingSquare, adminOnly: false },
        { name: 'Camera Fleet', path: '/app/cameras', icon: Video, adminOnly: false },
        { name: 'Access Policies', path: '/app/access-control', icon: Lock, adminOnly: true },
        { name: 'Security Alerts', path: '/app/alerts', icon: ShieldAlert, adminOnly: false },
      ],
    },
    {
      label: 'Governance',
      items: [
        { name: 'Analytics', path: '/app/analytics', icon: BarChart3, adminOnly: true },
        { name: 'Audit & Reports', path: '/app/reports', icon: FileSpreadsheet, adminOnly: true },
        { name: 'Research Evaluation', path: '/app/evaluation', icon: FlaskConical },
        { name: 'Billing & Tariffs', path: '/app/billing', icon: Receipt, adminOnly: true },
        { name: 'Settings', path: '/app/settings', icon: SettingsIcon, adminOnly: true },
        { name: 'Organizations', path: '/app/organizations', icon: Building2, superOnly: true },
      ],
    },
  ];

  const loadHeaderStatus = useCallback(async () => {
    if (!organization?.id && !isSuperAdmin) return;
    try {
      const [notifs, count, health] = await Promise.all([
        notificationsService.getNotifications(15).catch(() => []),
        notificationsService.getUnreadCount().catch(() => 0),
        telemetryService.getSystemHealth().catch(() => ({ status: 'DEGRADED' })),
      ]);
      setLiveNotifications(Array.isArray(notifs) ? notifs : []);
      setUnreadCount(Number(count) || 0);
      setSystemHealth(health || { status: 'DEGRADED' });
    } catch {
      // ignore background poll errors
    }
  }, [organization?.id, isSuperAdmin]);

  useEffect(() => {
    loadHeaderStatus();
    const timer = setInterval(loadHeaderStatus, 20000);
    return () => clearInterval(timer);
  }, [loadHeaderStatus]);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.read) {
        await notificationsService.markAsRead(notif.id);
        loadHeaderStatus();
      }
    } catch {
      // ignore
    }
    setIsNotificationsOpen(false);
    navigate('/app/alerts');
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsService.markAllAsRead();
      await loadHeaderStatus();
      success('All notifications marked as read.');
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    success('Signed out.');
    navigate('/login', { replace: true });
  };

  const currentRouteLabel =
    navGroups
      .flatMap((g) => g.items)
      .find((item) => location.pathname.startsWith(item.path))?.name || 'Operations';

  const dbEngine = systemHealth?.components?.database?.engine || 'PostgreSQL';
  const healthState = systemHealth?.status || 'CHECKING';

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A] flex">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#0F172A]/40 lg:hidden"
        />
      )}

      {/* Left Graphite Navigation Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#14171D] text-[#E2E8F0] flex flex-col border-r border-[#232832] transition-transform duration-150 lg:translate-x-0 lg:static lg:shrink-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#232832]">
          <Link to="/app/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#0F766E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col leading-none min-w-0">
              <span className="text-sm font-semibold text-white tracking-tight truncate">
                PlateGuard AI
              </span>
              <span className="text-[10px] text-[#94A3B8] mt-0.5 truncate">
                Vehicle Intelligence
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-1 text-[#94A3B8] hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Organization Summary */}
        <div className="px-3 py-3 border-b border-[#232832]">
          <div className="px-2.5 py-2 rounded-md bg-[#1C212A] border border-[#2A313E]">
            <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold">
              Organization Scope
            </div>
            <div className="text-xs font-medium text-white truncate mt-0.5">
              {organization?.name || 'No Organization Selected'}
            </div>
            <div className="text-[11px] text-[#5EEAD4] mt-0.5 truncate">
              {user?.roleLabel || user?.role || 'Operator'}
            </div>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-5" aria-label="Primary">
          {navGroups.map((group) => {
            const visible = group.items.filter((item) => {
              if (item.superOnly) return isSuperAdmin;
              if (item.adminOnly) return isAdmin;
              return true;
            });
            if (visible.length === 0) return null;

            return (
              <div key={group.label} className="flex flex-col gap-1">
                <span className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {group.label}
                </span>
                {visible.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                          isActive
                            ? 'bg-[#0F766E]/20 text-white border-l-2 border-[#14B8A6]'
                            : 'text-[#94A3B8] hover:text-white hover:bg-[#1E232C] border-l-2 border-transparent'
                        }`
                      }
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile & Sign Out */}
        <div className="p-3 border-t border-[#232832] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">{user?.name || 'User'}</div>
            <div className="text-[11px] text-[#94A3B8] truncate">{user?.email || ''}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1E232C] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-14 bg-white border-b border-[#E2E6EC] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#64748B] truncate">
              <span className="hidden sm:inline">Console</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F172A] truncate">{currentRouteLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* System & DB Readiness Indicator */}
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md border border-[#E2E6EC] bg-[#F8FAFC] text-xs">
              <StatusBadge status={healthState} size="sm" />
              <span className="text-[#475569] font-mono-num text-[11px]">{dbEngine}</span>
            </div>

            {/* Super Admin Tenant Switcher */}
            {isSuperAdmin && organizations.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsOrgDropdownOpen((o) => !o)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span className="max-w-[140px] truncate">
                    {organization?.name || 'Select Tenant'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                </button>
                {isOrgDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 bg-white border border-[#E2E6EC] rounded-lg shadow-lg z-40 py-1">
                    <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#F1F5F9]">
                      Switch Tenant Organization
                    </div>
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          switchOrganization(org.id);
                          setIsOrgDropdownOpen(false);
                          success(`Switched active tenant to ${org.name}`);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-[#F8FAFC] flex items-center justify-between cursor-pointer ${
                          organization?.id === org.id ? 'font-semibold text-[#0F766E] bg-[#F0FDFA]' : 'text-[#0F172A]'
                        }`}
                      >
                        <span className="truncate">{org.name}</span>
                        <span className="text-[10px] text-[#64748B] ml-2">{org.subscription_plan}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotificationsOpen((o) => !o)}
                aria-label="Open notifications"
                className="relative p-2 rounded-md border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] text-[#334155] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-semibold flex items-center justify-center font-mono-num">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E2E6EC] rounded-lg shadow-lg z-40 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-[#E2E6EC] bg-[#F8FAFC] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3 h-3" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                    {liveNotifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                        No notifications for this organization.
                      </div>
                    ) : (
                      liveNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-[#F8FAFC] transition-colors cursor-pointer ${
                            !n.read ? 'bg-[#F0FDFA]/60' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F172A] truncate">
                              {n.title}
                            </span>
                            <StatusBadge status={n.status} size="sm" showDot={false} />
                          </div>
                          <p className="text-xs text-[#475569] mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};

export default AppLayout;
