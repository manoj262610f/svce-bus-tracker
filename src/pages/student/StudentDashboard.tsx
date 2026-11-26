import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Bus as BusIcon,
  Compass,
  MapPin,
  Megaphone,
  Route as RouteIcon,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { Announcement, Bus, RoleRequest, Route } from '@shared/index';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  subscribeCollegeAnnouncements,
  subscribeCollegeBuses,
  subscribeCollegeRoutes,
  subscribeUserRoleRequests,
} from '../../services/firestoreService';

export function StudentDashboard() {
  const { profile, college } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [roleRequests, setRoleRequests] = useState<(RoleRequest & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.collegeId) return;
    setLoading(true);
    const unsubBuses = subscribeCollegeBuses(profile.collegeId, (items) => {
      setBuses(items);
      setLoading(false);
    });
    const unsubRoutes = subscribeCollegeRoutes(profile.collegeId, setRoutes);
    const unsubAnnouncements = subscribeCollegeAnnouncements(profile.collegeId, setAnnouncements);
    const unsubReqs = subscribeUserRoleRequests(profile.uid, setRoleRequests);

    return () => {
      unsubBuses();
      unsubRoutes();
      unsubAnnouncements();
      unsubReqs();
    };
  }, [profile?.collegeId, profile?.uid]);

  const filteredBuses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return buses.slice(0, 6);
    return buses.filter(
      (b) =>
        b.busNumber.toLowerCase().includes(q) ||
        (b.vehicleModel || '').toLowerCase().includes(q) ||
        (b.status || '').toLowerCase().includes(q),
    );
  }, [buses, searchQuery]);

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return routes.slice(0, 4);
    return routes.filter(
      (r) =>
        r.routeName.toLowerCase().includes(q) ||
        r.startLocation.toLowerCase().includes(q) ||
        r.endLocation.toLowerCase().includes(q),
    );
  }, [routes, searchQuery]);

  if (!profile) return null;

  const assignedBus = buses.find((b) => b.id === profile.assignedBusId || b.busNumber === profile.assignedBusId);
  const pendingReq = roleRequests.find((r) => r.status === 'pending');

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* Welcome & Search Header */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-blue-700 tracking-wide">
                {college?.name || profile.collegeId.toUpperCase()}
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                Welcome back, {profile.fullName}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Search registered buses, routes, and campus pickup locations for your institution.
              </p>
            </div>

            <div className="w-full lg:max-w-md">
              <label htmlFor="student-search" className="sr-only">
                Search bus number, route, stop or destination
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="student-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search bus number, route, stop or destination..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {pendingReq ? (
            <div className="mt-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Pending verification: You requested <span className="font-semibold">{pendingReq.requestedRole}</span>{' '}
              access (ID: <span className="font-mono">{pendingReq.employeeOrLicenseId}</span>). Your
              account remains in Student mode until approved by an administrator.
            </div>
          ) : null}
        </section>

        {/* KPI & Assigned Bus Row */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">My Assigned Bus</p>
            <p className="font-mono text-xl font-bold text-slate-900 mt-2 tabular-nums">
              {assignedBus ? assignedBus.busNumber : profile.assignedBusId || 'Unassigned'}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {assignedBus
                ? `Status: ${assignedBus.status}`
                : 'Assigned by your transport office'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Registered College Buses</p>
            <p className="font-mono text-xl font-bold text-slate-900 mt-2 tabular-nums">
              {buses.length}
            </p>
            <p className="text-xs text-slate-600 mt-1">Tenant: {profile.collegeId.toUpperCase()}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Configured Routes</p>
            <p className="font-mono text-xl font-bold text-slate-900 mt-2 tabular-nums">
              {routes.length}
            </p>
            <p className="text-xs text-slate-600 mt-1">Active campus corridors</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Transport Notices</p>
            <p className="font-mono text-xl font-bold text-slate-900 mt-2 tabular-nums">
              {announcements.length}
            </p>
            <p className="text-xs text-slate-600 mt-1">Published by transport admin</p>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Track My Bus', to: '/student/live', icon: Compass },
              { label: 'Explore Buses', to: '/student/buses', icon: BusIcon },
              { label: 'View Routes', to: '/student/routes', icon: RouteIcon },
              { label: 'Find Stops', to: '/student/stops', icon: MapPin },
              { label: 'Notifications', to: '/student/notifications', icon: Bell },
              { label: 'My Profile', to: '/student/profile', icon: UserIcon },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex flex-col items-start gap-2.5 p-4 rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
                >
                  <Icon className="w-5 h-5 text-blue-700" />
                  <span className="text-sm font-medium text-slate-900">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Fleet Search Results + Transport Announcements */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {searchQuery ? 'Matching Buses & Routes' : 'College Fleet Directory'}
              </h3>
              <Link
                to="/student/buses"
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Open Directory
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : filteredBuses.length === 0 && filteredRoutes.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg px-4">
                <BusIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-900">
                  {searchQuery
                    ? `No buses or routes matched "${searchQuery}"`
                    : 'No buses registered for this college yet'}
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  College transport administrators add verified buses and routes in Stage 2 and
                  Stage 3. Only real database records appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredBuses.map((bus) => (
                  <div key={bus.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-900">
                        {bus.busNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        Capacity {bus.capacity} · {bus.vehicleModel || 'Standard Coach'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-700 capitalize">
                      {bus.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
                {filteredRoutes.map((route) => (
                  <div key={route.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{route.routeName}</p>
                      <p className="text-xs text-slate-500">
                        {route.startLocation} → {route.endLocation}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 capitalize">
                      {route.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-blue-700" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Transport Announcements
                </h3>
              </div>
              <Link
                to="/student/notifications"
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Preferences
              </Link>
            </div>

            {announcements.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg px-4">
                <p className="text-sm font-medium text-slate-800">No announcements published</p>
                <p className="text-xs text-slate-500 mt-1">
                  Official schedule updates and notices from your college transport office appear
                  here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.slice(0, 5).map((item) => (
                  <article key={item.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-blue-700 uppercase tracking-wide">
                        {item.category.replace('_', ' ')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.authorName}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.message}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
