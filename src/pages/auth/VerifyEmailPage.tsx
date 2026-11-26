import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { ROLE_HOME_PATHS } from '@shared/index';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { formatAuthError, resendEmailVerification } from '../../services/authService';

export function VerifyEmailPage() {
  const { firebaseUser, profile, authReady, refreshVerifiedState, logout } = useAuth();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      navigate('/login', { replace: true });
      return;
    }
    if (firebaseUser.emailVerified && profile) {
      navigate(ROLE_HOME_PATHS[profile.role] || '/student', { replace: true });
    }
  }, [authReady, firebaseUser, profile, navigate]);

  const handleCheckVerified = async () => {
    setError(null);
    setStatusMessage(null);
    setChecking(true);
    try {
      const verified = await refreshVerifiedState();
      if (!verified) {
        setStatusMessage('Email is not verified yet. Open the verification link in your inbox and retry.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (!firebaseUser) return;
    setError(null);
    setStatusMessage(null);
    setResending(true);
    try {
      await resendEmailVerification(firebaseUser);
      setStatusMessage(`Verification email resent to ${firebaseUser.email}.`);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <BrandLogo variant="dark" />
        <div className="mt-6 flex items-center gap-3 text-blue-700">
          <MailCheck className="w-6 h-6 shrink-0" />
          <h1 className="font-display text-xl font-bold text-slate-900">Verify your email address</h1>
        </div>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          We sent a verification link to{' '}
          <span className="font-semibold text-slate-900">{firebaseUser?.email}</span>. Email
          verification is mandatory before activating database access.
        </p>

        {error ? (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {statusMessage ? (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-800">
            {statusMessage}
          </div>
        ) : null}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleCheckVerified}
            disabled={checking}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>I have verified my email — Continue</span>
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-sm font-semibold rounded-lg transition-colors"
          >
            {resending ? 'Sending...' : 'Resend verification email'}
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Sign out and use another account
          </button>
        </div>
      </div>
    </div>
  );
}
