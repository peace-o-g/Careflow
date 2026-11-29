import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList,
  Users,
  Stethoscope,
  Building2,
  Utensils,
  Activity,
  Siren,
  Bell,
  Settings,
  LogOut,
  HeartPulse,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/handovers', label: 'Shift handover', icon: ClipboardList },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/facilities', label: 'Facilities', icon: Building2 },
  { to: '/diet-plans', label: 'Diet Plans', icon: Utensils },
  { to: '/progress', label: 'Patient Progress', icon: Activity },
  { to: '/emergency', label: 'Emergency Center', icon: Siren },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { currentUser, logout, notifications } = useApp();
  const unread = notifications.filter((n) => !n.read).length;

  const content = (
    <div className="flex h-full flex-col bg-brand-900 text-white">
      <div className="flex items-center justify-between gap-2 px-5 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/20 text-brand-100">
            <HeartPulse size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold leading-4 text-white">CareFlow AI</p>
            <p className="text-xs leading-4 text-brand-100/70">Healthcare Management</p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="rounded-md p-1 text-brand-100 hover:bg-brand-800 lg:hidden"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-500/20 text-white'
                  : 'text-brand-100/85 hover:bg-brand-800 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-2.5">
              <Icon size={18} />
              {label}
            </span>
            {label === 'Notifications' && unread > 0 && (
              <span className="rounded-full bg-critical px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                {unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-brand-800 px-3 py-4">
        <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500/25 text-sm font-semibold text-white">
            {currentUser?.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{currentUser?.name}</p>
            <p className="truncate text-xs text-brand-100/70">{currentUser?.role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-2 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-brand-100/85 hover:bg-brand-800 hover:text-white"
        >
          <LogOut size={17} />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="fixed h-screen w-64">{content}</div>
      </aside>

      {/* Mobile off-canvas sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/50" onClick={onCloseMobile} />
          <div className="absolute inset-y-0 left-0 w-64 shadow-pop">{content}</div>
        </div>
      )}
    </>
  );
}
