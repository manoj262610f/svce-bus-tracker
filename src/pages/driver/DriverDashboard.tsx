import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  Bus,
  CheckCircle2,
  Compass,
  Navigation,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import { Announcement } from '@shared/index';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { subscribeCollegeAnnouncements } from '../../services/firestoreService';

export function DriverDashboard() {
  const { profile, college } = useAuth();
  const [gpsPermission, setGpsPermission] = useState<'checking' | 'granted' | 'prompt' | 'denied' | 'unsupported'>('checking');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    if (!profile?.collegeId) return;
    const unsub = subscribeCollegeAnnouncements(profile.collegeId, setAnnouncements);
    return () => unsub();
  }, [profile?.collegeId]);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGpsPermission('unsupported');
      return;
    }
    if ('permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((result) => {
          setGpsPermission(result.state);
          result.onchange = () => setGpsPermission(result.state);
        })
        .catch(() => setGpsPermission('prompt'));
    } else {
      setGpsPermission('prompt');
    }
  }, []);

  const requestLocationAccess = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      () => setGpsPermission('granted'),
      () => setGpsPermission('denied'),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  if (!profile) return null;

  return (
    <DashboardLayout title="Driver Dashboard">
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-blue-700">
                {college?.name || profile.collegeId.toUpperCase()} · Driver Console
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                {profile.fullName}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Only start or manage journeys while the vehicle is safely stationary.
              </p>
            </div>
            <button
              type="button"
              onClick={requestLocationAccess}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4" />
              <span>Verify GPS Permission</span>
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Assigned Bus</p>
            <p className="font-mono text-lg font-bold text-slate-900 mt-2">
              {profile.assignedBusId || 'Pending Assignment'}
            </p>
            <p className="text-xs text-slate-600 mt-1">Configured by college admin</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Assigned Route</p>
            <p className="font-mono text-lg font-bold text-slate-900 mt-2">
              {profile.assignedRouteId || 'Pending Assignment'}
            </p>
            <p className="text-xs text-slate-600 mt-1">Assigned corridor</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Trip Status</p>
            <p className="text-lg font-bold text-slate-900 mt-2">Standby</p>
            <p className="text-xs text-slate-600 mt-1">Trip telemetry activates in Stage 4–5</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Device GPS Status</p>
            <p className="text-lg font-bold text-slate-900 mt-2 capitalize">{gpsPermission}</p>
            <p className="text-xs text-slate-600 mt-1">Hardware geolocation check</p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Driver Actions</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { label: 'My Assigned Bus', to: '/driver/bus', icon: Bus },
                { label: 'My Route & Stops', to: '/driver/route', icon: RouteIcon },
                { label: 'Active Trip Controls', to: '/driver/trip', icon: Navigation },
                { label: 'Emergency Reporting', to: '/driver/emergency', icon: AlertOctagon },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
                  >
                    <Icon className="w-5 h-5 text-blue-700 shrink-0" />
                    <span className="text-sm font-medium text-slate-900">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-900 mb-1">Driver Safety & Authorization</p>
                <p>
                  Live GPS broadcasting is restricted strictly to authenticated active trips on your
                  assigned bus and route. Never interact with the screen while driving.
                </p>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Dispatch Notices
            </h3>
            {announcements.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg px-4">
                <CheckCircle2 className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-800">No active dispatch notices</p>
                <p className="text-xs text-slate-500 mt-1">
                  Notices published by your college transport administrator will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.slice(0, 5).map((item) => (
                  <div key={item.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <p className="text-xs font-semibold text-blue-700 uppercase">
                      {item.category.replace('_', ' ')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
