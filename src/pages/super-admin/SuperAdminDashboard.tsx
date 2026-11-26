import React, { useEffect, useState } from 'react';
import { Building2, Check, Loader2, Plus, ShieldCheck, X } from 'lucide-react';
import {
  College,
  DEFAULT_SVCE_COLLEGE,
  ROLE_LABELS,
  RoleRequest,
  UserProfile,
  UserRole,
  validateCollegeInput,
} from '@shared/index';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  createCollegeTenant,
  initializeSvceCollege,
  reviewRoleRequest,
  subscribeAllColleges,
  subscribeAllUsers,
  subscribeRoleRequests,
  updateCollegeStatus,
  updateUserRoleOrStatus,
} from '../../services/firestoreService';

export function SuperAdminDashboard() {
  const { profile } = useAuth();

  const [colleges, setColleges] = useState<College[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [roleRequests, setRoleRequests] = useState<(RoleRequest & { id: string })[]>([]);

  const [newCollegeId, setNewCollegeId] = useState('');
  const [newCollegeName, setNewCollegeName] = useState('');
  const [newCollegeCode, setNewCollegeCode] = useState('');
  const [newCollegeAddress, setNewCollegeAddress] = useState('');
  const [newCollegeCity, setNewCollegeCity] = useState('');
  const [newCollegeState, setNewCollegeState] = useState('Karnataka');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const unsubColleges = subscribeAllColleges(setColleges);
    const unsubUsers = subscribeAllUsers(setUsers);
    const unsubReqs = subscribeRoleRequests(null, setRoleRequests);

    return () => {
      unsubColleges();
      unsubUsers();
      unsubReqs();
    };
  }, []);

  if (!profile) return null;

  const hasSvce = colleges.some((c) => c.id === DEFAULT_SVCE_COLLEGE.id);
  const activeColleges = colleges.filter((c) => c.status === 'active').length;
  const pendingRequests = roleRequests.filter((r) => r.status === 'pending');

  const handleInitSvce = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await initializeSvceCollege(profile.uid);
      setFeedback('SVCE primary tenant initialized in Firestore.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const errors = validateCollegeInput({
      id: newCollegeId,
      name: newCollegeName,
      code: newCollegeCode,
      address: newCollegeAddress,
    });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      await createCollegeTenant(
        {
          id: newCollegeId,
          name: newCollegeName,
          code: newCollegeCode,
          address: newCollegeAddress,
          city: newCollegeCity,
          state: newCollegeState,
          country: 'India',
          status: 'active',
        },
        profile.uid,
      );
      setNewCollegeId('');
      setNewCollegeName('');
      setNewCollegeCode('');
      setNewCollegeAddress('');
      setNewCollegeCity('');
      setFeedback(`Registered new college tenant (${newCollegeCode.toUpperCase()}).`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCollege = async (c: College) => {
    setBusy(true);
    try {
      await updateCollegeStatus(c.id, c.status === 'active' ? 'suspended' : 'active');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewRequest = async (
    req: RoleRequest & { id: string },
    decision: 'approved' | 'rejected',
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      await reviewRoleRequest(req, decision, profile);
      setFeedback(`Updated request for ${req.userEmail}: ${decision}.`);
    } finally {
      setBusy(false);
    }
  };

  const handlePromoteRole = async (target: UserProfile, nextRole: UserRole) => {
    setBusy(true);
    try {
      await updateUserRoleOrStatus(target.uid, { role: nextRole });
      setFeedback(`Updated ${target.email} role to ${ROLE_LABELS[nextRole]}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout title="Platform Super-Admin Console">
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-700">Multi-College SaaS Control Plane</p>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
              Platform Operations
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Onboard institutions, approve college administrators, and enforce tenant isolation.
            </p>
          </div>
          {!hasSvce ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleInitSvce}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Initialize SVCE Tenant</span>
            </button>
          ) : null}
        </section>

        {feedback ? (
          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
            {feedback}
          </div>
        ) : null}

        {/* Platform KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Colleges</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {colleges.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Active Colleges</p>
            <p className="font-mono text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
              {activeColleges}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Platform Users</p>
            <p className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
              {users.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Pending Role Requests</p>
            <p className="font-mono text-2xl font-bold text-amber-600 mt-2 tabular-nums">
              {pendingRequests.length}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Colleges Table */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Registered Institutions ({colleges.length})
              </h3>
            </div>
            {colleges.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg px-4">
                <p className="text-sm font-medium text-slate-800">No colleges registered yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Click Initialize SVCE Tenant above or register a new institution on the right.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Code</th>
                      <th className="py-2.5 pr-4">Institution</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {colleges.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                          {c.code}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-900">{c.name}</p>
                          <p className="text-xs text-slate-500">{c.address}</p>
                        </td>
                        <td className="py-3 pr-4 capitalize">
                          <span
                            className={
                              c.status === 'active'
                                ? 'text-emerald-700 font-medium'
                                : 'text-red-600 font-medium'
                            }
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleCollege(c)}
                            className="text-xs font-semibold text-blue-700 hover:underline"
                          >
                            {c.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Register New College */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Register New College
            </h3>
            <form onSubmit={handleCreateCollege} className="space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    College ID (slug)
                  </label>
                  <input
                    type="text"
                    value={newCollegeId}
                    onChange={(e) => setNewCollegeId(e.target.value)}
                    placeholder="svce"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                  {formErrors.id ? <p className="text-xs text-red-600 mt-1">{formErrors.id}</p> : null}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    value={newCollegeCode}
                    onChange={(e) => setNewCollegeCode(e.target.value)}
                    placeholder="SVCE"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
                  />
                  {formErrors.code ? (
                    <p className="text-xs text-red-600 mt-1">{formErrors.code}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Institution Name
                </label>
                <input
                  type="text"
                  value={newCollegeName}
                  onChange={(e) => setNewCollegeName(e.target.value)}
                  placeholder="Sri Venkateshwara College of Engineering"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {formErrors.name ? (
                  <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={newCollegeAddress}
                  onChange={(e) => setNewCollegeAddress(e.target.value)}
                  placeholder="Vidyanagar, Bengaluru"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {formErrors.address ? (
                  <p className="text-xs text-red-600 mt-1">{formErrors.address}</p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={newCollegeCity}
                    onChange={(e) => setNewCollegeCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={newCollegeState}
                    onChange={(e) => setNewCollegeState(e.target.value)}
                    placeholder="Karnataka"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Create College Tenant</span>
              </button>
            </form>
          </section>
        </div>

        {/* Role Requests & User Role Management */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Pending Role Verification Queue ({pendingRequests.length})
            </h3>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="text-sm text-slate-500">No pending role elevation requests.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {req.userName} ·{' '}
                      <span className="font-mono text-xs text-blue-700">
                        {req.requestedRole}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      {req.userEmail} · College: {req.collegeId.toUpperCase()} · ID:{' '}
                      <span className="font-mono">{req.employeeOrLicenseId}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewRequest(req, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewRequest(req, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Platform Users & Roles</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">College</th>
                    <th className="py-2 pr-4">Current Role</th>
                    <th className="py-2 text-right">Assign Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">
                        {u.collegeId}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">{ROLE_LABELS[u.role]}</td>
                      <td className="py-2.5 text-right">
                        {u.uid === profile.uid ? (
                          <span className="text-xs text-slate-400">Current Session</span>
                        ) : (
                          <select
                            aria-label={`Assign role for ${u.email}`}
                            value={u.role}
                            disabled={busy}
                            onChange={(e) => handlePromoteRole(u, e.target.value as UserRole)}
                            className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            <option value={UserRole.STUDENT}>Student</option>
                            <option value={UserRole.DRIVER}>Driver</option>
                            <option value={UserRole.COLLEGE_ADMIN}>College Admin</option>
                            <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
