'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Sparkles, Zap } from 'lucide-react';

export default function FreeTrialBanner({ userLoggedIn = true }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activatedMsg, setActivatedMsg] = useState('');

  async function handleActivateTrial() {
    if (!userLoggedIn) {
      router.push('/sign-up');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/trial/activate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not activate free trial.');
        return;
      }
      setActivatedMsg(
        data.message || '24-Hour Free All-Access Pass activated!'
      );
      router.refresh();
    } catch {
      setError('Network error while activating trial.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-500/50 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-cyan-950/40 p-5 shadow-lg shadow-indigo-950/20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-bold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            LIMITED WELCOME OFFER
          </span>
          <h2 className="text-lg font-bold text-white">
            Unlock 24-Hour Free All-Access Trial
          </h2>
          <p className="text-xs text-slate-300">
            Test every paid batch, premium mock test, PYQ PDF, formula sheet,
            and revision note free for 24 hours — no card required.
          </p>
        </div>

        {activatedMsg ? (
          <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>{activatedMsg}</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={handleActivateTrial}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Zap className="h-4 w-4 text-amber-300" />
            <span>
              {loading
                ? 'Activating...'
                : 'Unlock 24-Hour Free All-Access Trial'}
            </span>
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-300">{error}</p>
      )}
    </div>
  );
}
