'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import AuthShell from '@/components/AuthShell';
import { useSiteSettings } from '@/components/SiteSettingsContext';

const REMEMBER_EMAIL_KEY = 'reemock_remember_email';
const REMEMBER_EVENT = 'reemock-remember-change';

function subscribeRemember(cb) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', cb);
  window.addEventListener(REMEMBER_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(REMEMBER_EVENT, cb);
  };
}

function getRememberedSnapshot() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export default function AuthExperience({ initialMode = 'signin' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const settings = useSiteSettings();
  const googleLoginEnabled = settings.feature_flags?.google_login_enabled !== false;
  const rawNext = searchParams.get('next');
  const nextPath =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
      ? rawNext
      : '/dashboard';

  const kickedFromDevice = searchParams.get('reason') === 'another_device';
  const oauthFailed = searchParams.get('error') === 'oauth_failed';

  const rememberedEmail = useSyncExternalStore(
    subscribeRemember,
    getRememberedSnapshot,
    () => ''
  );

  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [emailInput, setEmailInput] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const email = emailInput !== null ? emailInput : rememberedEmail;

  useEffect(() => {
    const refParam = searchParams.get('ref');
    if (refParam && refParam.trim()) {
      try {
        window.localStorage.setItem(
          'nullmock_ref_code',
          refParam.trim().toUpperCase()
        );
      } catch {
        // Ignore storage error
      }
    }
  }, [searchParams]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setMessage('');
    if (typeof window !== 'undefined') {
      const targetUrl =
        nextMode === 'signup'
          ? '/signup'
          : nextMode === 'forgot'
            ? '/forgot-password'
            : '/login';
      const qs = window.location.search || '';
      window.history.replaceState(null, '', `${targetUrl}${qs}`);
    }
  }

  async function claimDeviceSession() {
    try {
      const res = await fetch('/api/auth/session-lock', {
        method: 'POST',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.token) {
        window.localStorage.setItem('nullmock_device_token', data.token);
      }
    } catch {
      // Ignore transient errors on device lock
    }
  }

  async function tryClaimStoredReferral() {
    try {
      const refCode = window.localStorage.getItem('nullmock_ref_code');
      if (!refCode) return;
      await fetch('/api/referrals/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refCode }),
      });
      window.localStorage.removeItem('nullmock_ref_code');
    } catch {
      // Ignore silent referral claim errors
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
      if (!termsAccepted) {
        setError('Please agree to the Terms & Conditions and Privacy Policy.');
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (mode === 'forgot') {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/reset-password`,
          }
        );
        if (resetErr) {
          setError(resetErr.message);
          return;
        }
        setMessage(
          'Password reset link sent! Please check your email inbox (and spam folder) to set a new password.'
        );
        return;
      }

      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/callback`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data?.session && data?.user) {
          await supabase
            .from('profiles')
            .upsert({ id: data.user.id, full_name: fullName.trim() });
          await Promise.all([claimDeviceSession(), tryClaimStoredReferral()]);
          router.push(nextPath);
          router.refresh();
          return;
        }

        setMessage(
          'Account created! Please check your email inbox to confirm your email before signing in.'
        );
        return;
      }

      // Sign In
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
        window.dispatchEvent(new Event(REMEMBER_EVENT));
      } catch {
        // Ignore storage errors
      }

      await Promise.all([claimDeviceSession(), tryClaimStoredReferral()]);
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError('');
    setGoogleLoading(true);
    try {
      try {
        window.localStorage.removeItem('nullmock_device_token');
      } catch {
        // Ignore storage error
      }
      const supabase = createClient();
      const redirectTo =
        nextPath && nextPath !== '/dashboard'
          ? `${window.location.origin}/callback?next=${encodeURIComponent(
              nextPath
            )}`
          : `${window.location.origin}/callback`;

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });

      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError('Could not initiate Google sign in.');
      setGoogleLoading(false);
    }
  }

  const passwordsMismatch =
    mode === 'signup' &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;

  return (
    <AuthShell>
      {/* Top Tabs on Sign In & Create Account */}
      {(mode === 'signin' || mode === 'signup') && (
        <div className="mb-6 grid grid-cols-2 border-b border-slate-100">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`border-b-2 pb-3 text-sm font-semibold transition ${
              mode === 'signin'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-[#0E1324]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`border-b-2 pb-3 text-sm font-semibold transition ${
              mode === 'signup'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-[#0E1324]'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      <div key={mode} className="animate-auth-panel">
        {mode === 'forgot' && (
          <div className="mb-5">
            <h2 className="text-xl font-bold text-[#0E1324]">
              Forgot Password
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your registered email and we&apos;ll send you a reset link.
            </p>
          </div>
        )}

        {kickedFromDevice && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              You were signed out because your account was logged in on another
              device.
            </span>
          </div>
        )}

        {oauthFailed && !error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">
            Google sign-in could not be completed. Please try again.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm text-[#0E1324] placeholder-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {mode === 'forgot' ? 'Registered Email' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm text-[#0E1324] placeholder-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-[#0E1324] placeholder-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#0E1324]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-[#0E1324] placeholder-slate-400 transition focus:bg-white focus:outline-none ${
                    passwordsMismatch
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#0E1324]"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordsMismatch && (
                <p className="mt-1 text-[11px] font-medium text-rose-600">
                  Passwords do not match.
                </p>
              )}
            </div>
          )}

          {mode === 'signin' && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
                />
                <span>Remember Me</span>
              </label>

              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Forgot password?
              </button>
            </div>
          )}

          {mode === 'signup' && (
            <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
              />
              <span>
                I agree to the{' '}
                <Link
                  href="/terms"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link
                  href="/privacy"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading || passwordsMismatch}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:bg-[#EA580C] disabled:opacity-50"
          >
            <span>
              {loading
                ? mode === 'forgot'
                  ? 'Sending link...'
                  : mode === 'signup'
                    ? 'Creating account...'
                    : 'Signing in...'
                : mode === 'forgot'
                  ? 'Send Reset Link'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode !== 'forgot' ? (
          <>
            {googleLoginEnabled && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    OR
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={googleLoading || loading}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0E1324] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                  <span>
                    {googleLoading
                      ? 'Connecting to Google...'
                      : 'Continue with Google'}
                  </span>
                </button>
              </>
            )}

            <p className="mt-6 text-center text-xs text-slate-500">
              {mode === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Create Account
                  </button>
                </>
              )}
            </p>
          </>
        ) : (
          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
