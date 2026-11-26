import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_HOME_PATHS, UserRole } from '@shared/index';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { DriverDashboard } from './pages/driver/DriverDashboard';
import { RoleSubView } from './pages/shared/RoleSubView';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { SuperAdminDashboard } from './pages/super-admin/SuperAdminDashboard';

function RootRedirect() {
  const { firebaseUser, profile, authReady, profileLoading } = useAuth();
  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin" />
      </div>
    );
  }
  if (!firebaseUser) return <Navigate to="/login" replace />;
  if (!firebaseUser.emailVerified) return <Navigate to="/verify-email" replace />;
  if (profile) return <Navigate to={ROLE_HOME_PATHS[profile.role] || '/student'} replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Student Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/buses"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView
                    title="Explore Buses"
                    section="roadmap"
                    stageNote="Stage 2 builds the complete searchable college bus directory, vehicle specifications, driver details, and individual bus profile pages."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/live"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView
                    title="Live Bus Tracking"
                    section="roadmap"
                    stageNote="Stages 5–6 connect Google Maps Platform live GPS markers, route lines, and ETA predictions from verified active driver trips."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/routes"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView
                    title="Campus Routes"
                    section="roadmap"
                    stageNote="Stage 3 introduces complete route schedules, distances, and ordered pickup corridors."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/stops"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView
                    title="Pickup Stops"
                    section="roadmap"
                    stageNote="Stage 3 introduces geofenced pickup stops with map coordinates and expected arrival times."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/notifications"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView title="Notifications & Announcements" section="notifications" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
                  <RoleSubView title="My Profile" section="profile" />
                </ProtectedRoute>
              }
            />

            {/* Driver Routes */}
            <Route
              path="/driver"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <DriverDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/bus"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <RoleSubView
                    title="My Assigned Bus"
                    section="roadmap"
                    stageNote="Stage 2–4 displays full assigned bus specifications, capacity, and maintenance readiness."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/route"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <RoleSubView
                    title="My Assigned Route"
                    section="roadmap"
                    stageNote="Stage 3–4 displays your ordered stop sequence, geofence radii, and scheduled departure times."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/trip"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <RoleSubView
                    title="Active Trip Controls"
                    section="roadmap"
                    stageNote="Stages 4–5 enable Start/End Trip controls, authorized GPS telemetry streaming, and stop arrival confirmation."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/history"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <RoleSubView
                    title="Trip History"
                    section="roadmap"
                    stageNote="Stage 4–8 records completed journeys, durations, and route adherence history."
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/emergency"
              element={
                <ProtectedRoute allowedRoles={[UserRole.DRIVER]}>
                  <RoleSubView
                    title="Emergency Alert"
                    section="roadmap"
                    stageNote="Stages 7–8 enable one-tap breakdown and emergency dispatch alerts with last known GPS coordinates."
                  />
                </ProtectedRoute>
              }
            />

            {/* College Administrator Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={[UserRole.COLLEGE_ADMIN]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/:module"
              element={
                <ProtectedRoute allowedRoles={[UserRole.COLLEGE_ADMIN]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Platform Super-Admin Routes */}
            <Route
              path="/super-admin"
              element={
                <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                  <SuperAdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/super-admin/:module"
              element={
                <ProtectedRoute allowedRoles={[UserRole.SUPER_ADMIN]}>
                  <SuperAdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
