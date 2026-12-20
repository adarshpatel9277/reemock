'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles, X } from 'lucide-react';

export default function FreeTrialBanner({ initialAccess = null }) {
  const router = useRouter();
  const [access, setAccess] = useState(initialAccess);
  const [dismissed, setDismissed] = useState(
    Boolean(initialAccess?.trialBannerDismissed)
  );
  const [dismissing, setDismissing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/access/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setAccess(data);
        if (data.trialBannerDismissed) {
          setDismissed(true);
        }
      })
      .catch(() => {
        // Keep server-provided access state if refresh fails
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const shouldShow =
    Boolean(access?.authenticated) &&
    !access.isAdmin &&
    !access.hasLegacyAllAccess &&
    access.isTrialActive === true &&
    access.trialExpired !== true &&
    access.trialBannerDismissed !== true &&
    !dismissed;

  if (!shouldShow) {
    return null;
  }

  async function handleDismiss() {
    if (dismissing) return;
    setDismissed(true);
    setDismissing(true);
    try {
      await fetch('/api/access/dismiss-trial-banner', {
        method: 'POST',
        cache: 'no-store',
      });
      router.refresh();
    } catch {
      // Keep optimistic dismiss locally; next page load syncs from server
    } finally {
      setDismissing(false);
    }
  }

  return (
    <div className="relative rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-5 pr-12 shadow-xs">
      <button
        type="button"
        onClick={handleDismiss}
        disabled={dismissing}
        aria-label="Dismiss trial banner"
        title="Dismiss"
        className="absolute right-3 top-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-transparent text-slate-500 transition hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0E1324]"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#FF6B00]">
            <Sparkles className="h-3.5 w-3.5" />
            One-Time Free Trial
          </span>
          <h2 className="text-base font-extrabold text-[#0E1324] sm:text-lg">
            24-Hour Free All-Access Trial Active
            {access.label ? ` • ${access.label}` : ''}
          </h2>
          <p className="text-xs text-slate-600">
            Practice competitive mocks, university subjects, and PYQs freely during your one-time 24-hour window. After it ends, pick only the ₹9 category/course pass you need.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/exams"
            prefetch={true}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C]"
          >
            <span>Explore Mocks</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/batches"
            prefetch={true}
            className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00]"
          >
            View Passes
          </Link>
        </div>
      </div>
    </div>
  );
}
