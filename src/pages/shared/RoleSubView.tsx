import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import {
  Announcement,
  College,
  DEFAULT_NOTIFICATION_PREFS,
  NotificationPreferences,
  ROLE_HOME_PATHS,
  ROLE_LABELS,
} from '@shared/index';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  submitRoleRequest,
  subscribeActiveColleges,
  subscribeCollegeAnnouncements,
  updateOwnProfile,
} from '../../services/firestoreService';

interface RoleSubViewProps {
  title: string;
  section: 'profile' | 'notifications' | 'roadmap';
  stageNote?: string;
}

export function RoleSubView({ title, section, stageNote }: RoleSubViewProps) {
  const { profile, college } = useAuth();
  const [colleges, setColleges] = useState<College[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [collegeId, setCollegeId] = useState(profile?.collegeId || 'svce');
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    profile?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS,
  );
  const [reqRole, setReqRole] = useState<'driver' | 'college_admin'>('driver');
  const [licenseId, setLicenseId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone || '');
      setCollegeId(profile.collegeId);
      setPrefs(profile.notificationPrefs || DEFAULT_NOTIFICATION_PREFS);
    }
  }, [profile]);

  useEffect(() => {
    const unsubColleges = subscribeActiveColleges(setColleges, () => setColleges([]));
    return () => unsubColleges();
  }, []);

  useEffect(() => {
    if (!profile?.collegeId || section !== 'notifications') return;
    const unsub = subscribeCollegeAnnouncements(profile.collegeId, setAnnouncements);
    return () => unsub();
  }, [profile?.collegeId, section]);

  if (!profile) return null;

  const homePath = ROLE_HOME_PATHS[profile.role] || '/student';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateOwnProfile(profile.uid, {
        fullName,
        phone,
        collegeId,
        notificationPrefs: prefs,
      });
      setMessage('Profile and notification preferences saved to Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleElevationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (licenseId.trim().length < 2) {
      setMessage('Provide your Driver License or Staff Employee ID.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await submitRoleRequest({
        userId: profile.uid,
        userEmail: profile.email,
        userName: profile.fullName,
        collegeId: profile.collegeId,
        requestedRole: reqRole,
        employeeOrLicenseId: licenseId.trim(),
      });
      setLicenseId('');
      setMessage('Verification request submitted for administrator review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title={title}>
      <div className="space-y-6">
        <Link
          to={homePath}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {message ? (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        ) : null}

        {section === 'profile' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Account & College Settings
              </h2>
              <div className="text-xs text-slate-500">
                Role: <span className="font-semibold text-slate-900">{ROLE_LABELS[profile.role]}</span>{' '}
                · Email: <span className="font-mono">{profile.email}</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Selected Institution
                </label>
                <select
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {colleges.length > 0 ? (
                    colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name}
                      </option>
                    ))
                  ) : (
                    <option value={profile.collegeId}>
                      {college?.name || profile.collegeId.toUpperCase()}
                    </option>
                  )}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-800">Notification Preferences</p>
                {(
                  [
                    ['tripStarted', 'Bus started alerts'],
                    ['approachingStop', 'Bus approaching pickup stop'],
                    ['delayed', 'Delay notifications'],
                    ['announcements', 'College transport announcements'],
                    ['emergency', 'Emergency alerts'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={prefs[key]}
                      onChange={(e) => setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="w-4 h-4 rounded border-slate-300 text-blue-700"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Save Changes</span>
              </button>
            </form>

            {profile.role === 'student' ? (
              <form
                onSubmit={handleRoleElevationSubmit}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-700" />
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Request Driver or Staff Role
                  </h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you an authorized bus driver or college transport coordinator? Submit your ID
                  for administrator verification.
                </p>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Requested Role
                  </label>
                  <select
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as 'driver' | 'college_admin')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="driver">Driver</option>
                    <option value="college_admin">College Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Employee / License ID
                  </label>
                  <input
                    type="text"
                    value={licenseId}
                    onChange={(e) => setLicenseId(e.target.value)}
                    placeholder="EMP-2026-01"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg"
                >
                  Submit Verification Request
                </button>
              </form>
            ) : null}
          </div>
        ) : section === 'notifications' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Transport Announcements & Alerts
            </h2>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">
                No announcements published for {college?.name || profile.collegeId.toUpperCase()}.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {announcements.map((item) => (
                  <div key={item.id} className="py-4">
                    <p className="text-xs font-semibold text-blue-700 uppercase">
                      {item.category.replace('_', ' ')} · {item.authorName}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-1">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl">
            <h2 className="font-display text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {stageNote ||
                'This module is wired into your role-based navigation and protected by Firestore tenant security rules. Full CRUD and live operations for this section roll out in the next scheduled stage.'}
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
