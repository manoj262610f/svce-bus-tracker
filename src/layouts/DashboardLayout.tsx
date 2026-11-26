import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertOctagon,
  Bell,
  Building2,
  Bus,
  ClipboardList,
  Compass,
  FileBarChart,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Navigation,
  Route as RouteIcon,
  Settings,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS, UserRole } from '@shared/index';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavForRole(role: UserRole): NavItem[] {
  switch (role) {
    case UserRole.STUDENT:
      return [
        { label: 'Home', to: '/student', icon: LayoutDashboard },
        { label: 'Explore Buses', to: '/student/buses', icon: Bus },
        { label: 'Live Tracking', to: '/student/live', icon: Compass },
        { label: 'Routes', to: '/student/routes', icon: RouteIcon },
        { label: 'Stops', to: '/student/stops', icon: MapPin },
        { label: 'Notifications', to: '/student/notifications', icon: Bell },
        { label: 'My Profile', to: '/student/profile', icon: UserIcon },
      ];
    case UserRole.DRIVER:
      return [
        { label: 'Dashboard', to: '/driver', icon: LayoutDashboard },
        { label: 'My Bus', to: '/driver/bus', icon: Bus },
        { label: 'My Route', to: '/driver/route', icon: RouteIcon },
        { label: 'Active Trip', to: '/driver/trip', icon: Navigation },
        { label: 'Trip History', to: '/driver/history', icon: History },
        { label: 'Emergency', to: '/driver/emergency', icon: AlertOctagon },
      ];
    case UserRole.COLLEGE_ADMIN:
      return [
        { label: 'Overview', to: '/admin', icon: LayoutDashboard },
        { label: 'Live Fleet', to: '/admin/live', icon: Compass },
        { label: 'Buses', to: '/admin/buses', icon: Bus },
        { label: 'Drivers', to: '/admin/drivers', icon: Users },
        { label: 'Routes', to: '/admin/routes', icon: RouteIcon },
        { label: 'Stops', to: '/admin/stops', icon: MapPin },
        { label: 'Students', to: '/admin/students', icon: ClipboardList },
        { label: 'Trips', to: '/admin/trips', icon: Navigation },
        { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
        { label: 'Reports', to: '/admin/reports', icon: FileBarChart },
        { label: 'Settings', to: '/admin/settings', icon: Settings },
      ];
    case UserRole.SUPER_ADMIN:
      return [
        { label: 'Platform Overview', to: '/super-admin', icon: LayoutDashboard },
        { label: 'Colleges', to: '/super-admin/colleges', icon: Building2 },
        { label: 'Administrators', to: '/super-admin/admins', icon: ShieldCheck },
        { label: 'Fleet Overview', to: '/super-admin/fleet', icon: Bus },
        { label: 'Platform Settings', to: '/super-admin/settings', icon: Settings },
      ];
  }
}

interface DashboardLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function DashboardLayout({ title, children }: DashboardLayoutProps) {
  const { profile, college, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!profile) return null;

  const navItems = getNavForRole(profile.role);
  const collegeLabel = college?.name || profile.collegeId.toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Deep Navy Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0B192C] text-slate-100 border-r border-slate-800">
        <div className="px-5 py-5 border-b border-slate-800/80">
          <BrandLogo variant="light" />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-slate-400 truncate">{ROLE_LABELS[profile.role]}</p>
            <p className="text-sm font-semibold text-white truncate">{profile.fullName}</p>
            <p className="text-xs text-slate-400 truncate">{collegeLabel}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0B192C] text-slate-100 flex flex-col h-full">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <BrandLogo variant="light" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white bg-slate-800 hover:bg-slate-700"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 truncate hidden sm:inline">{collegeLabel}</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600">
              <span>{profile.fullName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-900">{ROLE_LABELS[profile.role]}</span>
            </div>
            {profile.role === UserRole.STUDENT ? (
              <Link
                to="/student/notifications"
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
              </Link>
            ) : null}
            <Link
              to={profile.role === UserRole.STUDENT ? '/student/profile' : ROLE_HOME_PATHS_FALLBACK(profile.role)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {profile.role === UserRole.STUDENT ? 'My Profile' : 'Workspace'}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

function ROLE_HOME_PATHS_FALLBACK(role: UserRole): string {
  switch (role) {
    case UserRole.DRIVER:
      return '/driver';
    case UserRole.COLLEGE_ADMIN:
      return '/admin';
    case UserRole.SUPER_ADMIN:
      return '/super-admin';
    default:
      return '/student';
  }
}
