import React, { useEffect, useState } from 'react';
import { Check, Loader2, Megaphone, UserCheck, X } from 'lucide-react';
import {
  Announcement,
  AnnouncementCategory,
  Bus,
  ROLE_LABELS,
  RoleRequest,
  Route,
  UserProfile,
  UserRole,
} from '@shared/index';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  publishAnnouncement,
  reviewRoleRequest,
  subscribeCollegeAnnouncements,
  subscribeCollegeBuses,
  subscribeCollegeRoutes,
  subscribeCollegeUsers,
  subscribeRoleRequests,
  updateUserRoleOrStatus,
} from '../../services/firestoreService';

export function AdminDashboard() {
  const { profile, college } = useAuth();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [roleRequests, setRoleRequests] = useState<(RoleRequest & { id: string })[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('notice');
  const [annMessage, setAnnMessage] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.collegeId) return;
    const unsubUsers = subscribeCollegeUsers(profile.collegeId, setUsers);
    const unsubBuses = subscribeCollegeBuses(profile.collegeId, setBuses);
    const unsubRoutes = subscribeCollegeRoutes(profile.collegeId, setRoutes);
    const unsubReqs = subscribeRoleRequests(profile.collegeId, setRoleRequests);
    const unsubAnn = subscribeCollegeAnnouncements(profile.collegeId, setAnnouncements);

    return () => {
      unsubUsers();
      unsubBuses();
      unsubRoutes();
      unsubReqs();
      unsubAnn();
    };
  }, [profile?.collegeId]);

  if (!profile) return null;

  const pendingDriverRequests = roleRequests.filter(
    (r) => r.status === 'pending' && r.requestedRole === 'driver',
  );
  const driversCount = users.filter((u) => u.role === UserRole.DRIVER).length;
  const studentsCount = users.filter((u) => u.role === UserRole.STUDENT).length;

  const handleReviewRequest = async (
    req: RoleRequest & { id: string },
    decision: 'approved' | 'rejected',
  ) => {
    setBusyId(req.id);
    setFeedback(null);
    try {
      await reviewRoleRequest(req, decision, profile);
      setFeedback(
        `Request from ${req.userName} (${req.requestedRole}) was ${decision}.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (annTitle.trim().length < 3 || annMessage.trim().length < 5) {
      setFeedback('Enter a title (3+ chars) and message (5+ chars) to publish an announcement.');
      return;
    }
    setPublishing(true);
    setFeedback(null);
    try {
      await publishAnnouncement({
        collegeId: profile.collegeId,
        title: annTitle,
        message: annMessage,
        category: annCategory,
        author: profile,
      });
      setAnnTitle('');
      setAnnMessage('');
      setFeedback('Announcement published to your college users.');
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleUserStatus = async (target: UserProfile) => {
    setBusyId(target.uid);
    try {
      await updateUserRoleOrStatus(target.uid, {
        status: target.status === 'active' ? 'suspended' : 'active',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="College Transport Administration">
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-semibold text-blue-700">
            Tenant Scope: {college?.name || profile.collegeId.toUpperCase()}
          </p>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Transport Control Overview
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Manage registered drivers, students, verification requests, and official notices for{' '}
            <span className="font-mono font-semibold">{profile.collegeId}</span>.
          </p>
          {feedback ? (
            <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
              {feedback}
            </div>
          ) : null}
        </section>

        {/* Overview Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Registered Buses</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {buses.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Active Drivers</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {driversCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Registered Students</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {studentsCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Configured Routes</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {routes.length}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Pending Driver Verification Queue */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <UserCheck className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Pending Driver Verification Requests ({pendingDriverRequests.length})
              </h3>
            </div>

            {pendingDriverRequests.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg px-4">
                <p className="text-sm font-medium text-slate-800">No pending driver requests</p>
                <p className="text-xs text-slate-500 mt-1">
                  Drivers who register under your institution appear here for approval before
                  gaining Driver Console access.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingDriverRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{req.userName}</p>
                      <p className="text-xs text-slate-600">
                        {req.userEmail} · License/ID:{' '}
                        <span className="font-mono font-medium">{req.employeeOrLicenseId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleReviewRequest(req, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve Driver</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleReviewRequest(req, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-60"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Publish Transport Announcement */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Megaphone className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Publish Announcement
              </h3>
            </div>

            <form onSubmit={handlePublishAnnouncement} className="space-y-3">
              <div>
                <label htmlFor="ann-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Title
                </label>
                <input
                  id="ann-title"
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Morning departure schedule update"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label htmlFor="ann-cat" className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  id="ann-cat"
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="notice">Transport Notice</option>
                  <option value="schedule">Schedule Change</option>
                  <option value="holiday">Holiday Schedule</option>
                  <option value="route_change">Route Change</option>
                  <option value="emergency">Emergency Alert</option>
                </select>
              </div>

              <div>
                <label htmlFor="ann-msg" className="block text-xs font-medium text-slate-700 mb-1">
                  Message
                </label>
                <textarea
                  id="ann-msg"
                  rows={3}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Enter verified transport instructions for students and drivers..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg"
              >
                {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Publish to {profile.collegeId.toUpperCase()}</span>
              </button>
            </form>
          </section>
        </div>

        {/* Institution Members Directory */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
            College Users ({users.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-medium text-slate-900">{u.fullName}</td>
                    <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-4 text-slate-700">{ROLE_LABELS[u.role]}</td>
                    <td className="py-3 pr-4 capitalize">
                      <span
                        className={
                          u.status === 'active'
                            ? 'text-emerald-700 font-medium'
                            : 'text-red-600 font-medium'
                        }
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {u.uid !== profile.uid &&
                      (u.role === UserRole.STUDENT || u.role === UserRole.DRIVER) ? (
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={() => handleToggleUserStatus(u)}
                          className="text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {announcements.length > 0 ? (
            <p className="text-xs text-slate-500 mt-4">
              {announcements.length} announcement(s) currently live for {profile.collegeId.toUpperCase()}.
            </p>
          ) : null}
        </section>
      </div>
    </DashboardLayout>
  );
}
