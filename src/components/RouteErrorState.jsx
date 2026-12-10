'use client';

import Link from 'next/link';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function RouteErrorState({
  title = 'Something went wrong',
  message = 'We could not load this page right now. Please try again.',
  onRetry,
}) {
  return (
    <div className="mx-auto max-w-lg py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-[#0E1324]">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </button>
          )}
          <Link
            href="/mocks"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#0E1324] hover:bg-slate-100"
          >
            Browse Mock Tests
          </Link>
        </div>
      </div>
    </div>
  );
}
