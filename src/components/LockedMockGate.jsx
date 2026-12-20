'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Lock, Sparkles } from 'lucide-react';
import UpiCheckoutModal from '@/components/UpiCheckoutModal';
import { UNIVERSITY_ALL_PASS_KEY } from '@/lib/pass-access';

export default function LockedMockGate({
  testTitle,
  requiredPassKey = null,
  targetTitle = '',
  passPlans = [],
  upiId = '',
  upiPayeeName = 'ReeMock',
  backHref = '/dashboard',
  backLabel = 'Back to Dashboard',
}) {
  const [checkoutPlan, setCheckoutPlan] = useState(null);

  const isUniversity =
    typeof requiredPassKey === 'string' && requiredPassKey.startsWith('uni:');
  const matchingPlan = requiredPassKey
    ? passPlans.find((p) => p.pass_key === requiredPassKey) || null
    : null;
  const uniAllPlan =
    passPlans.find((p) => p.pass_key === UNIVERSITY_ALL_PASS_KEY) || null;
  const displayTarget = targetTitle || matchingPlan?.title || testTitle || 'this test';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
          <Lock className="h-6 w-6" />
        </div>

        <div className="mt-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Free Trial Ended
          </p>
          <h1 className="mt-1.5 text-xl font-extrabold text-[#0E1324]">
            {testTitle || displayTarget}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your 24-hour free trial has ended. Unlock{' '}
            <strong className="text-[#0E1324]">{displayTarget}</strong> to
            continue practicing all questions and mocks.
          </p>
        </div>

        {!isUniversity && matchingPlan && (
          <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[#0E1324]">
                  {matchingPlan.title}
                </p>
                <p className="text-xs text-slate-500">
                  {Number(matchingPlan.validity_days) || 30} days access
                </p>
              </div>
              <p className="text-2xl font-extrabold text-[#0E1324]">
                ₹{Number(matchingPlan.price_inr || 9)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutPlan(matchingPlan)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#E65C00]"
            >
              <span>Unlock Now — ₹{Number(matchingPlan.price_inr || 9)}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {isUniversity && (matchingPlan || uniAllPlan) && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {matchingPlan && matchingPlan.pass_key !== UNIVERSITY_ALL_PASS_KEY && (
              <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-sm font-extrabold text-[#0E1324]">
                    {matchingPlan.title}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                    ₹{Number(matchingPlan.price_inr || 9)}
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      / {Number(matchingPlan.validity_days) || 30}d
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(matchingPlan)}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-[#FF6B00] bg-white px-3 py-2 text-xs font-bold text-[#FF6B00] transition hover:bg-[#FFF5ED]"
                >
                  Unlock Now — ₹{Number(matchingPlan.price_inr || 9)}
                </button>
              </div>
            )}

            {uniAllPlan && (
              <div className="flex flex-col justify-between rounded-2xl border border-[#FF6B00]/40 bg-[#FFF7ED] p-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <Sparkles className="h-3 w-3" />
                    <span>Best Value</span>
                  </span>
                  <p className="mt-2 text-sm font-extrabold text-[#0E1324]">
                    Complete University Pass
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                    ₹{Number(uniAllPlan.price_inr || 29)}
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      / {Number(uniAllPlan.validity_days) || 30}d
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(uniAllPlan)}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#FF6B00] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                >
                  ₹{Number(uniAllPlan.price_inr || 29)} Complete University
                </button>
              </div>
            )}
          </div>
        )}

        {!matchingPlan && !isUniversity && (
          <div className="mt-6">
            <Link
              href="/batches"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E65C00]"
            >
              <span>Unlock a Pass — from ₹9</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Free forever:{' '}
          <Link
            href="/speed-maths"
            className="font-semibold text-[#0E1324] underline decoration-slate-300 underline-offset-2 hover:text-[#FF6B00] hover:decoration-[#FF6B00]"
          >
            Speed Maths
          </Link>{' '}
          &amp;{' '}
          <Link
            href="/typing-test"
            className="font-semibold text-[#0E1324] underline decoration-slate-300 underline-offset-2 hover:text-[#FF6B00] hover:decoration-[#FF6B00]"
          >
            Typing Test
          </Link>
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0E1324]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{backLabel}</span>
          </Link>
          <Link
            href="/batches"
            className="text-xs font-bold text-[#FF6B00] hover:underline"
          >
            View All Passes
          </Link>
        </div>
      </div>

      {checkoutPlan && (
        <UpiCheckoutModal
          plan={checkoutPlan}
          upiId={upiId}
          upiPayeeName={upiPayeeName}
          onClose={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  );
}
