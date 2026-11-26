import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ROLE_HOME_PATHS, UserRole } from '@shared/index';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { firebaseUser, profile, authReady, profileLoading, logout } = useAuth();
  const location = useLocation();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-slate-600">Verifying session and permissions...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!firebaseUser.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">Setting up your workspace</h2>
          <p className="text-sm text-slate-600 mb-5">
            Your user profile is initializing. If this persists, sign out and sign in again.
          </p>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (profile.status === 'suspended') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-red-700 mb-2">Account Suspended</h2>
          <p className="text-sm text-slate-600 mb-5">
            Your transport account has been suspended by your institution administrator. Contact your
            college transport office for assistance.
          </p>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to={ROLE_HOME_PATHS[profile.role] || '/student'} replace />;
  }

  return <>{children}</>;
}
