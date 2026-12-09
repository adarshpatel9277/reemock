'use client';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Sparkles, User, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const CONFIRM_EVENT = 'reemock-google-name-confirmed';

function subscribeConfirmed(cb) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', cb);
  window.addEventListener(CONFIRM_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(CONFIRM_EVENT, cb);
  };
}

export default function GoogleNameConfirmModal({
  userId,
  initialName = '',
  showWelcome = false,
}) {
  const router = useRouter();
  const storageKey = `reemock_google_name_confirmed_${userId}`;

  const alreadyConfirmed = useSyncExternalStore(
    subscribeConfirmed,
    () => {
      if (typeof window === 'undefined') return false;
      try {
        return window.localStorage.getItem(storageKey) === '1';
      } catch {
        return false;
      }
    },
    () => true
  );

  const [nameInput, setNameInput] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dismissed, setDismissed] = useState(false);

  if (!showWelcome || alreadyConfirmed || dismissed) {
    return null;
  }

  function markConfirmedAndClose() {
    try {
      window.localStorage.setItem(storageKey, '1');
      window.dispatchEvent(new Event(CONFIRM_EVENT));
    } catch {
      // Ignore storage error
    }
    setDismissed(true);
    router.replace('/dashboard');
  }

  async function handleSaveNewName(e) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Please enter your display name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const supabase = createClient();
      const { error: profileErr } = await supabase
        .from('profiles')
        .upsert({ id: userId, full_name: trimmed });

      if (profileErr) {
        setError(profileErr.message || 'Could not update display name.');
        setSaving(false);
        return;
      }

      await supabase.auth.updateUser({ data: { full_name: trimmed } });
      markConfirmedAndClose();
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-[#0E1324] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome to ReeMock!</span>
          </div>
          <button
            type="button"
            onClick={markConfirmedAndClose}
            aria-label="Close welcome modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0E1324]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="mt-3 text-xl font-extrabold text-[#0E1324]">
          Confirm Your Display Name
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          This name will appear on your ReeMock scorecard, PDF certificates, and
          All-India Leaderboard.
        </p>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveNewName} className="mt-4 space-y-4">
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your Full Name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-medium text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={markConfirmedAndClose}
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0E1324] transition hover:bg-slate-50 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Looks Good, Continue</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#EA580C] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save New Name'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
