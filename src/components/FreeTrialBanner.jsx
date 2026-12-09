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
      router.push('/signup');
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
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-[#FFF7ED] via-white to-[#F3F8FF] p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-[#FF6B00]">
            <Sparkles className="h-3.5 w-3.5" />
            LIMITED WELCOME OFFER
          </span>
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Unlock 24-Hour Free All-Access Trial
          </h2>
          <p className="text-xs text-slate-600">
            Test every paid batch, premium mock test, PYQ PDF, formula sheet,
            and revision note free for 24 hours — no card required.
          </p>
        </div>

        {activatedMsg ? (
          <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>{activatedMsg}</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={handleActivateTrial}
            style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            <span>
              {loading
                ? 'Activating...'
                : 'Unlock 24-Hour Free All-Access Trial'}
            </span>
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  );
}
