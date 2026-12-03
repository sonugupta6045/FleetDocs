import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  ChevronDown,
  IdCard,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { listNotifications } from '@/lib/alerts';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { OfflineBanner } from '@/components/system/OfflineBanner';
import { NotificationsPanel } from './NotificationsPanel';

const primaryNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/vehicles', label: 'Vehicles', icon: Truck },
  { to: '/drivers', label: 'Drivers', icon: IdCard },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/alerts', label: 'Alerts', icon: ShieldAlert },
];

function getInitials(name?: string): string {
  if (!name?.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!profileOpen && !notifOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (profileOpen && profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen, notifOpen]);

  const notifSummary = useQuery({
    queryKey: ['notifications'],
    queryFn: () => listNotifications(0, 20),
    enabled: Boolean(user),
    refetchInterval: 60_000,
  });
  const unreadCount = notifSummary.data?.unreadCount ?? 0;

  const isAdmin = user?.role === 'ADMIN';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 px-4 min-h-[44px] rounded-[8px] text-[15px] font-medium transition-colors',
      isActive
        ? 'bg-[#1F4E79] text-white font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    );

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full py-6">
      <div>
        <div className="px-6 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#1F4E79] text-white flex items-center justify-center font-bold text-sm">
              FD
            </div>
            <span className="text-lg font-semibold text-[#1F4E79]">FleetDocs</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex flex-col gap-1 px-4">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="px-4 pt-4 border-t border-slate-200 flex flex-col gap-1">
        {isAdmin && (
          <NavLink
            to="/settings"
            className={({ isActive }) => cn(navLinkClass({ isActive }), 'justify-between')}
            onClick={() => setMobileOpen(false)}
          >
            <span className="flex items-center gap-3">
              <Settings className="w-5 h-5 shrink-0" />
              <span>Settings</span>
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
              Admin
            </span>
          </NavLink>
        )}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            handleLogout();
          }}
          aria-label="Log out"
          className="flex items-center gap-3 px-4 min-h-[44px] w-full rounded-[8px] text-[15px] font-medium text-slate-600 hover:bg-red-50 hover:text-[#B91C1C] transition-colors"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#151C27]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 z-40 flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[85vw] bg-white h-full border-r border-slate-200 z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-lg font-semibold text-[#1F4E79]">FleetDocs</span>
          </div>

          <div className="hidden sm:block flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search vehicles, drivers, or docs..."
              aria-label="Search vehicles, drivers, or docs"
              className="w-full pl-9 pr-4 min-h-[44px] bg-[#F7F8FA] border border-slate-200 rounded-[8px] text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-expanded={notifOpen}
                aria-label="Notifications"
                className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-100"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B91C1C] text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
            </div>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setProfileOpen((prev) => !prev);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="User profile menu"
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 min-h-[44px] rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs"
              >
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1F4E79] to-[#0F766E] text-white text-xs font-semibold flex items-center justify-center tracking-wide">
                    {getInitials(user?.name)}
                  </div>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#15803D] ring-2 ring-white"
                    title="Online"
                  />
                </div>
                <div className="hidden sm:flex flex-col items-start text-left pr-0.5">
                  <span className="text-sm font-semibold text-slate-900 leading-tight max-w-[140px] truncate">
                    {user?.name ?? 'User'}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 leading-tight">
                    {isAdmin ? 'Administrator' : 'Fleet Owner'}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-slate-400 transition-transform duration-150 hidden sm:block',
                    profileOpen && 'rotate-180',
                  )}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="User details"
                  className="absolute right-0 mt-2 w-72 rounded-[12px] bg-white border border-slate-200 shadow-lg ring-1 ring-slate-900/5 overflow-hidden z-50"
                >
                  <div className="p-4 bg-gradient-to-br from-slate-50 to-white border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#1F4E79] to-[#0F766E] text-white text-sm font-semibold flex items-center justify-center shrink-0 shadow-sm">
                        {getInitials(user?.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {user?.name ?? 'User'}
                        </p>
                        <p className="text-xs text-slate-500 truncate flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">{user?.email ?? '—'}</span>
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1F4E79]/10 text-[#1F4E79]">
                        <ShieldCheck className="w-3 h-3" />
                        {user?.role ?? 'USER'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-[#15803D]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                        Active session
                      </span>
                    </div>
                  </div>

                  <div className="p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 min-h-[40px] rounded-[8px] text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-500" />
                      <span>My Profile</span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 min-h-[40px] rounded-[8px] text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>Workspace Settings</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 min-h-[40px] rounded-[8px] text-sm font-medium text-[#B91C1C] hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <OfflineBanner />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
