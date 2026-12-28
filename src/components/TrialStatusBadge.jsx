'use client';

import Link from 'next/link';
import { CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function TrialStatusBadge({ initialAccess = null }) {
  const { accessState } = useAuth();
  const access = accessState?.authenticated ? accessState : initialAccess;

  if (!access?.authenticated || access.isAdmin || access.hasLegacyAllAccess) {
    return null;
  }

  const activeCount = Array.isArray(access.activePassKeys)
    ? access.activePassKeys.length
    : 0;

  if (activeCount > 0) {
    return (
      <Link
        href="/batches"
        prefetch={false}
        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>
          {activeCount} Active {activeCount === 1 ? 'Pass' : 'Passes'}
        </span>
      </Link>
    );
  }

  if (access.isTrialActive) {
    return (
      <Link
        href="/batches"
        prefetch={false}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#FF6B00]/30 bg-[#FFF7ED] px-3 py-2 text-xs font-semibold text-[#FF6B00] transition hover:bg-orange-100"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>Free Trial • {access.label}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/batches"
      prefetch={false}
      className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>Trial Ended • Unlock ₹9 Pass</span>
    </Link>
  );
}
