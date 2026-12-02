import { Bell, FileText, History, ShieldCheck, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';

const settingsNav = [
  { to: '/settings/document-types', label: 'Document types', icon: FileText },
  { to: '/settings/alert-schedule', label: 'Alert schedule', icon: Bell },
  { to: '/settings/users', label: 'Users', icon: Users },
  { to: '/settings/audit-logs', label: 'Audit log', icon: History },
];

export function SettingsLayout() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1F4E79] border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin only</span>
            </span>
          </div>
          <p className="text-base text-slate-600 mt-1">
            Configure statutory document types, alert schedules, team access, and audit logs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <nav
          aria-label="Settings sections"
          className="bg-white rounded-[8px] border border-slate-200 p-2 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {settingsNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'min-h-[44px] px-3.5 rounded-[8px] text-sm font-medium flex items-center gap-2.5 whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-[#1F4E79] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100',
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="lg:col-span-3 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
