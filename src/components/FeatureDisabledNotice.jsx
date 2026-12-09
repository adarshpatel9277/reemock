import Link from 'next/link';
import { Lock } from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export default function FeatureDisabledNotice({ title = 'This feature' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
      <EmptyStateGraphic />
      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
        <Lock className="h-3.5 w-3.5" />
        <span>Temporarily Unavailable</span>
      </div>
      <h1 className="mt-3 text-xl font-extrabold text-[#0E1324]">
        {title} is currently disabled
      </h1>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        This module has been paused by the platform administrator. Continue
        practicing from Mock Tests or return to your Dashboard.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link
          href="/dashboard"
          className="rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Dashboard
        </Link>
        <Link
          href="/mocks"
          className="rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
        >
          Mock Tests
        </Link>
      </div>
    </div>
  );
}
