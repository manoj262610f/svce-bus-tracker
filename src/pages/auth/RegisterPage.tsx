import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import {
  College,
  DEFAULT_SVCE_COLLEGE,
  ROLE_HOME_PATHS,
  UserRole,
  validateRegistrationInput,
} from '@shared/index';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { formatAuthError, registerWithEmail, signInWithGoogle } from '../../services/authService';
import { subscribeActiveColleges } from '../../services/firestoreService';

export function RegisterPage() {
  const { firebaseUser, profile, authReady, setPendingOnboarding } = useAuth();
  const navigate = useNavigate();

  const [colleges, setColleges] = useState<College[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeId, setCollegeId] = useState<string>(DEFAULT_SVCE_COLLEGE.id);
  const [requestedRole, setRequestedRole] = useState<'student' | 'driver' | 'college_admin'>('student');
  const [employeeOrLicenseId, setEmployeeOrLicenseId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = subscribeActiveColleges(
      (items) => {
        setColleges(items);
        if (items.length > 0 && !items.some((c) => c.id === collegeId)) {
          setCollegeId(items[0].id);
        }
      },
      () => {
        setColleges([]);
      },
    );
    return () => unsub();
  }, [collegeId]);

  useEffect(() => {
    if (!authReady) return;
    if (firebaseUser && !firebaseUser.emailVerified) {
      navigate('/verify-email', { replace: true });
      return;
    }
    if (firebaseUser && profile) {
      navigate(ROLE_HOME_PATHS[profile.role] || '/student', { replace: true });
    }
  }, [authReady, firebaseUser, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateRegistrationInput({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      collegeId,
      requestedRole,
      employeeOrLicenseId,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      // Security: Server/Firestore rules always create new public accounts as 'student'.
      // Selecting driver or college_admin queues a role verification request for admin review.
      setPendingOnboarding({
        fullName: fullName.trim(),
        phone: phone.trim(),
        collegeId,
        requestedRole,
        employeeOrLicenseId:
          requestedRole !== 'student' ? employeeOrLicenseId.trim() : undefined,
      });

      const user = await registerWithEmail({
        fullName,
        email,
        password,
      });
      if (!user.emailVerified) {
        navigate('/verify-email', { replace: true });
      }
    } catch (err) {
      setPendingOnboarding(null);
      setSubmitError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setSubmitError(null);
    setPendingOnboarding({
      fullName: fullName.trim() || 'Campus Member',
      phone: phone.trim(),
      collegeId,
      requestedRole,
      employeeOrLicenseId:
        requestedRole !== 'student' ? employeeOrLicenseId.trim() : undefined,
    });
    setSubmitting(true);
    try {
      await signInWithGoogle(true);
    } catch (err) {
      setPendingOnboarding(null);
      setSubmitError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const collegeOptions =
    colleges.length > 0
      ? colleges
      : [
          {
            id: DEFAULT_SVCE_COLLEGE.id,
            name: DEFAULT_SVCE_COLLEGE.name,
            code: DEFAULT_SVCE_COLLEGE.code,
          },
        ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
        <div className="mb-6">
          <BrandLogo variant="dark" showTagline />
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-6">Create your account</h1>
          <p className="text-sm text-slate-600 mt-1">
            Register with your institution to access campus buses, routes, and transport updates.
          </p>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {submitError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
              {fieldErrors.fullName ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-800 mb-1.5">
                Phone number
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {fieldErrors.phone ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-slate-800 mb-1.5">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@svce.edu.in"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
            {fieldErrors.email ? (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-college" className="block text-sm font-medium text-slate-800 mb-1.5">
                College / Institution
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="reg-college"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {collegeOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.collegeId ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.collegeId}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="reg-role" className="block text-sm font-medium text-slate-800 mb-1.5">
                Account type
              </label>
              <select
                id="reg-role"
                value={requestedRole}
                onChange={(e) =>
                  setRequestedRole(e.target.value as 'student' | 'driver' | 'college_admin')
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={UserRole.STUDENT}>Student</option>
                <option value={UserRole.DRIVER}>Driver (Requires Admin Approval)</option>
                <option value={UserRole.COLLEGE_ADMIN}>
                  College Admin (Requires Super-Admin Approval)
                </option>
              </select>
            </div>
          </div>

          {requestedRole !== 'student' ? (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  Privileged roles are never granted automatically on signup. Your account will
                  start with Student access while your verification request is reviewed by an
                  authorized administrator.
                </p>
              </div>
              <div>
                <label
                  htmlFor="reg-license"
                  className="block text-xs font-semibold text-slate-800 mb-1"
                >
                  {requestedRole === 'driver'
                    ? 'Driver License / Employee ID'
                    : 'Institution Staff / Transport Office ID'}
                </label>
                <input
                  id="reg-license"
                  type="text"
                  value={employeeOrLicenseId}
                  onChange={(e) => setEmployeeOrLicenseId(e.target.value)}
                  placeholder={requestedRole === 'driver' ? 'KA-DL-XXXX / EMP-01' : 'STAFF-ID-01'}
                  className="w-full px-3 py-2 text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {fieldErrors.employeeOrLicenseId ? (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.employeeOrLicenseId}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pass" className="block text-sm font-medium text-slate-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letters + numbers"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-800 mb-1.5">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
              {fieldErrors.confirmPassword ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px bg-slate-200 flex-1" />
          <span className="text-xs font-medium text-slate-500">or</span>
          <div className="h-px bg-slate-200 flex-1" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-sm font-semibold rounded-lg transition-colors"
        >
          <span>Register with Google</span>
        </button>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
