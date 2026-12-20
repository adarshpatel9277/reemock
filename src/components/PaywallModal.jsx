'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, Sparkles, X } from 'lucide-react';
import UpiCheckoutModal from '@/components/UpiCheckoutModal';
import { UNIVERSITY_ALL_PASS_KEY } from '@/lib/pass-access';

export default function PaywallModal({
  isOpen,
  onClose,
  requiredPassKey,
  targetTitle,
  passPlans = [],
  upiId = '',
  upiPayeeName = 'ReeMock',
  onUnlocked,
}) {
  const [checkoutPlan, setCheckoutPlan] = useState(null);

  useEffect(() => {
    if (!isOpen || checkoutPlan) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, checkoutPlan, onClose]);

  if (!isOpen) return null;

  if (checkoutPlan) {
    return (
      <UpiCheckoutModal
        plan={checkoutPlan}
        upiId={upiId}
        upiPayeeName={upiPayeeName}
        onClose={() => {
          setCheckoutPlan(null);
          onClose?.();
        }}
        onSubmitted={(req) => {
          onUnlocked?.(req);
        }}
      />
    );
  }

  const isUniversity =
    typeof requiredPassKey === 'string' && requiredPassKey.startsWith('uni:');
  const matchingPlan = requiredPassKey
    ? passPlans.find((p) => p.pass_key === requiredPassKey) || null
    : null;
  const uniAllPlan =
    passPlans.find((p) => p.pass_key === UNIVERSITY_ALL_PASS_KEY) || null;
  const displayTarget = targetTitle || matchingPlan?.title || 'this content';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close paywall dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          <Lock className="h-3.5 w-3.5" />
          <span>Free Trial Ended</span>
        </div>

        <h2
          id="paywall-modal-title"
          className="mt-3 text-xl font-extrabold text-[#0E1324]"
        >
          Unlock {displayTarget}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Your 24-hour free trial has ended. Unlock{' '}
          <strong className="text-[#0E1324]">{displayTarget}</strong> to
          continue practicing all questions and mocks.
        </p>

        {!isUniversity && matchingPlan && (
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-[#0E1324]">
                  {matchingPlan.title}
                </p>
                {matchingPlan.description && (
                  <p className="mt-1 text-xs text-slate-600">
                    {matchingPlan.description}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-2xl font-extrabold text-[#0E1324]">
                  ₹{Number(matchingPlan.price_inr || 9)}
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  {Number(matchingPlan.validity_days) || 30} days
                </p>
              </div>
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
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {matchingPlan && matchingPlan.pass_key !== UNIVERSITY_ALL_PASS_KEY && (
              <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-sm font-extrabold text-[#0E1324]">
                    {matchingPlan.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    All semesters &amp; mocks for this course.
                  </p>
                  <p className="mt-3 text-2xl font-extrabold text-[#0E1324]">
                    ₹{Number(matchingPlan.price_inr || 9)}
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      / {Number(matchingPlan.validity_days) || 30} days
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(matchingPlan)}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-[#FF6B00] bg-white px-3 py-2 text-xs font-bold text-[#FF6B00] transition hover:bg-[#FFF5ED]"
                >
                  Unlock Course — ₹{Number(matchingPlan.price_inr || 9)}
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
                  <p className="mt-1 text-xs text-slate-600">
                    All 5 Courses × 6 Semesters included.
                  </p>
                  <p className="mt-3 text-2xl font-extrabold text-[#0E1324]">
                    ₹{Number(uniAllPlan.price_inr || 29)}
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      / {Number(uniAllPlan.validity_days) || 30} days
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(uniAllPlan)}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#FF6B00] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                >
                  Unlock All — ₹{Number(uniAllPlan.price_inr || 29)}
                </button>
              </div>
            )}
          </div>
        )}

        {!matchingPlan && !isUniversity && (
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
            <p className="text-xs leading-relaxed text-slate-600">
              Choose any ₹9 Exam Category Pass or ₹9/₹29 University Pass to
              unlock full practice access.
            </p>
            <Link
              href="/batches"
              onClick={onClose}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#E65C00]"
            >
              <span>Choose a Pass — from ₹9</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Free forever:{' '}
          <Link
            href="/speed-maths"
            onClick={onClose}
            className="font-semibold text-[#0E1324] underline decoration-slate-300 underline-offset-2 hover:text-[#FF6B00] hover:decoration-[#FF6B00]"
          >
            Speed Maths
          </Link>{' '}
          &amp;{' '}
          <Link
            href="/typing-test"
            onClick={onClose}
            className="font-semibold text-[#0E1324] underline decoration-slate-300 underline-offset-2 hover:text-[#FF6B00] hover:decoration-[#FF6B00]"
          >
            Typing Test
          </Link>
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <Link
            href="/batches"
            onClick={onClose}
            className="text-xs font-bold text-[#FF6B00] hover:underline"
          >
            View All Passes
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
