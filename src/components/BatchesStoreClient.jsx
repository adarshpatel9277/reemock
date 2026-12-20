'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  GraduationCap,
  Layers,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import FreeTrialBanner from '@/components/FreeTrialBanner';
import UpiCheckoutModal from '@/components/UpiCheckoutModal';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { formatPassExpiry, UNIVERSITY_ALL_PASS_KEY } from '@/lib/pass-access';

const UPI_STATUS_META = {
  pending: {
    label: 'Pending',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
    note: 'Awaiting admin verification',
  },
  approved: {
    label: 'Approved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    note: 'Pass unlocked and active',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
    note: 'UTR could not be verified — you can submit a new request.',
  },
};

export default function BatchesStoreClient({
  passPlans = [],
  activeUserPasses = [],
  hasAllAccess = false,
  legacyAllAccessTitle = 'All-Access Pass',
  legacyAllAccessExpiresAt = null,
  showTrialBanner = false,
  initialAccessState = null,
  initialPlanKey = null,
  paidPayments = [],
  initialUpiRequests = [],
  upiId = '',
  upiPayeeName = 'ReeMock',
  user,
}) {
  const router = useRouter();
  const settings = useSiteSettings();
  const siteName = settings.site_name || 'ReeMock';

  const [selectedPlan, setSelectedPlan] = useState(() => {
    if (!user || !initialPlanKey || hasAllAccess) return null;
    const isAlreadyOwned = activeUserPasses.some(
      (row) => row?.pass_key === initialPlanKey
    );
    if (isAlreadyOwned) return null;
    return passPlans.find((p) => p.pass_key === initialPlanKey) || null;
  });
  const [upiRequests, setUpiRequests] = useState(initialUpiRequests);

  const activePassMap = useMemo(() => {
    const map = new Map();
    for (const row of activeUserPasses || []) {
      if (row?.pass_key) map.set(row.pass_key, row);
    }
    return map;
  }, [activeUserPasses]);

  const hasUniAll = activePassMap.has(UNIVERSITY_ALL_PASS_KEY) || hasAllAccess;
  const uniAllExpiry =
    activePassMap.get(UNIVERSITY_ALL_PASS_KEY)?.expires_at ||
    legacyAllAccessExpiresAt;

  const competitivePlans = useMemo(
    () => passPlans.filter((p) => p.pass_group === 'competitive'),
    [passPlans]
  );
  const uniAllPlan = useMemo(
    () =>
      passPlans.find(
        (p) =>
          p.pass_group === 'university_all' ||
          p.pass_key === UNIVERSITY_ALL_PASS_KEY
      ) || null,
    [passPlans]
  );
  const uniCoursePlans = useMemo(
    () => passPlans.filter((p) => p.pass_group === 'university_course'),
    [passPlans]
  );

  function handleOpenCheckout(plan) {
    if (!user) {
      router.push('/login?next=/batches');
      return;
    }
    setSelectedPlan(plan);
  }

  function handleUpiSubmitted(createdReq) {
    if (createdReq?.id) {
      setUpiRequests((prev) => [
        createdReq,
        ...prev.filter((item) => item.id !== createdReq.id),
      ]);
    }
    router.refresh();
  }

  function getPendingRequest(passKey) {
    return (
      upiRequests.find((r) => r.pass_key === passKey && r.status === 'pending') ||
      null
    );
  }

  return (
    <div className="space-y-8">
      {showTrialBanner && <FreeTrialBanner initialAccess={initialAccessState} />}

      {/* Legacy Active All-Access Pass Banner */}
      {hasAllAccess && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-extrabold text-emerald-900">
                {legacyAllAccessTitle} Active
              </p>
              <p className="text-xs text-emerald-700">
                All competitive exam categories and university courses are unlocked
                {legacyAllAccessExpiresAt
                  ? ` until ${formatPassExpiry(legacyAllAccessExpiresAt)}`
                  : ''}
                .
              </p>
            </div>
          </div>
          <span className="rounded-md border border-emerald-200 bg-white px-3 py-1 text-[11px] font-bold text-emerald-700">
            Active
          </span>
        </div>
      )}

      {/* Store Header */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
          <ShieldCheck className="h-3.5 w-3.5" />
          0% Fee • Direct UPI QR &amp; UTR
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          ReeMock Micro-Passes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pick only the exam category or university course you need for 30 days — or unlock all 5 NEP-2020 courses at once. Pay directly via PhonePe, GPay, or Paytm.
        </p>
      </div>

      {/* SECTION 1: Competitive Exam Category Passes (₹9 each) */}
      <section id="competitive" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              Competitive Exam Category Passes
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            ₹9 each • 30 days validity
          </span>
        </div>

        {competitivePlans.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {competitivePlans.map((plan) => {
              const ownedPass = activePassMap.get(plan.pass_key) || null;
              const isActive = Boolean(ownedPass) || hasAllAccess;
              const expiryLabel = formatPassExpiry(
                ownedPass?.expires_at || legacyAllAccessExpiresAt
              );
              const pendingReq = !isActive ? getPendingRequest(plan.pass_key) : null;

              return (
                <div
                  key={plan.pass_key}
                  className={`flex h-full flex-col justify-between rounded-lg border bg-white p-5 shadow-xs transition ${
                    isActive
                      ? 'border-emerald-200'
                      : 'border-[#E2E8F0] hover:border-[#FF6B00]/60 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <h3 className="text-base font-extrabold text-[#0E1324]">
                      {plan.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {plan.description}
                    </p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold text-[#0E1324]">
                        ₹{Number(plan.price_inr || 9)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {Number(plan.validity_days) || 30} days
                      </span>
                    </div>
                  </div>

                  <div className="mt-5">
                    {isActive ? (
                      <div className="flex flex-col gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
                        <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </span>
                        {expiryLabel && (
                          <span className="text-[11px] font-medium text-emerald-700">
                            Valid till {expiryLabel}
                          </span>
                        )}
                      </div>
                    ) : pendingReq ? (
                      <button
                        type="button"
                        onClick={() => handleOpenCheckout(plan)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Pending Verification</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenCheckout(plan)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Buy Pass — ₹{Number(plan.price_inr || 9)}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
            <EmptyStateGraphic className="mx-auto h-28 w-36" />
            <p className="mt-2 text-sm font-semibold text-[#0E1324]">
              No category passes are active right now.
            </p>
          </div>
        )}
      </section>

      {/* SECTION 2: University (NEP-2020) Passes */}
      <section id="university" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              University (NEP-2020) Passes
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            All 6 semesters • Odd Theory + Even MCQ
          </span>
        </div>

        {/* Highlighted Complete University Pass Banner (₹29) */}
        {uniAllPlan && (() => {
          const ownedUniAll = activePassMap.get(uniAllPlan.pass_key) || null;
          const isActive = Boolean(ownedUniAll) || hasAllAccess;
          const expiryLabel = formatPassExpiry(
            ownedUniAll?.expires_at || legacyAllAccessExpiresAt
          );
          const pendingReq = !isActive
            ? getPendingRequest(uniAllPlan.pass_key)
            : null;

          return (
            <div className="relative flex flex-col gap-5 rounded-lg border-2 border-[#FF6B00] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-md bg-[#FF6B00] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
                Best Value — Save ₹16
              </span>

              <div className="min-w-0 flex-1 pt-1 sm:pt-0">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-[#FF6B00]" />
                  <h3 className="text-lg font-extrabold text-[#0E1324] sm:text-xl">
                    Complete University Pass (All 5 Courses)
                  </h3>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">
                  {uniAllPlan.description ||
                    'Unlocks B.A., B.Sc., B.C.A., B.Com., and B.B.A. across all 6 semesters.'}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#0E1324]">
                    ₹{Number(uniAllPlan.price_inr || 29)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 line-through">
                    ₹45
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    / {Number(uniAllPlan.validity_days) || 30} days
                  </span>
                </div>

                {isActive ? (
                  <div className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      Active{expiryLabel ? ` • Valid till ${expiryLabel}` : ''}
                    </span>
                  </div>
                ) : pendingReq ? (
                  <button
                    type="button"
                    onClick={() => handleOpenCheckout(uniAllPlan)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-5 py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100"
                  >
                    <Clock className="h-4 w-4" />
                    <span>Pending Verification</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenCheckout(uniAllPlan)}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#FF6B00] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#E65C00]"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Buy Pass — ₹{Number(uniAllPlan.price_inr || 29)}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* 5 University Course Passes (₹9 each) */}
        {uniCoursePlans.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {uniCoursePlans.map((plan) => {
              const ownedPass = activePassMap.get(plan.pass_key) || null;
              const unlockedViaAll = hasUniAll;
              const isActive = Boolean(ownedPass) && !unlockedViaAll;
              const expiryLabel = formatPassExpiry(ownedPass?.expires_at);
              const pendingReq =
                !unlockedViaAll && !isActive
                  ? getPendingRequest(plan.pass_key)
                  : null;
              const shortTitle = String(plan.title || '').replace(
                /\s*Course Pass.*$/i,
                ''
              );

              return (
                <div
                  key={plan.pass_key}
                  className={`flex h-full flex-col justify-between rounded-lg border bg-white p-5 shadow-xs transition ${
                    unlockedViaAll || isActive
                      ? 'border-emerald-200'
                      : 'border-[#E2E8F0] hover:border-[#FF6B00]/60 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <h3 className="text-base font-extrabold text-[#0E1324]">
                      {shortTitle || plan.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {plan.description}
                    </p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold text-[#0E1324]">
                        ₹{Number(plan.price_inr || 9)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {Number(plan.validity_days) || 30} days
                      </span>
                    </div>
                  </div>

                  <div className="mt-5">
                    {unlockedViaAll ? (
                      <div className="flex flex-col gap-0.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
                        <span className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Unlocked via Complete Pass
                        </span>
                        {uniAllExpiry && (
                          <span className="text-[10px] font-medium text-emerald-700">
                            Valid till {formatPassExpiry(uniAllExpiry)}
                          </span>
                        )}
                      </div>
                    ) : isActive ? (
                      <div className="flex flex-col gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-center">
                        <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </span>
                        {expiryLabel && (
                          <span className="text-[11px] font-medium text-emerald-700">
                            Valid till {expiryLabel}
                          </span>
                        )}
                      </div>
                    ) : pendingReq ? (
                      <button
                        type="button"
                        onClick={() => handleOpenCheckout(plan)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Pending Verification</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenCheckout(plan)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Buy Pass — ₹{Number(plan.price_inr || 9)}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Student UPI Payment Requests */}
      {upiRequests.length > 0 && (
        <section className="space-y-4 border-t border-[#E2E8F0] pt-8">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              Your UPI Payment Requests
            </h2>
          </div>

          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-xs">
            {upiRequests.map((req) => {
              const meta = UPI_STATUS_META[req.status] || UPI_STATUS_META.pending;
              const retryPlan = req.pass_key
                ? passPlans.find((p) => p.pass_key === req.pass_key)
                : null;
              return (
                <div
                  key={req.id}
                  className="flex flex-col gap-3 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#0E1324]">
                        {req.plan_name || `${siteName} Pass`}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      ₹{Number(req.amount_inr || 0).toLocaleString('en-IN')} • UTR:{' '}
                      <span className="font-mono font-semibold text-[#0E1324]">
                        {req.utr_number}
                      </span>{' '}
                      •{' '}
                      {req.created_at
                        ? new Date(req.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Just now'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {req.status === 'rejected' && req.admin_note
                        ? `Reason: ${req.admin_note}`
                        : meta.note}
                    </p>
                  </div>

                  {req.status === 'rejected' && retryPlan && (
                    <button
                      type="button"
                      onClick={() => handleOpenCheckout(retryPlan)}
                      className="shrink-0 self-start rounded-md border border-[#FF6B00]/40 bg-white px-3.5 py-1.5 text-xs font-bold text-[#FF6B00] transition hover:bg-[#FFF5ED] sm:self-center"
                    >
                      Retry Payment
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Legacy Receipts (if any exist) */}
      {paidPayments.length > 0 && (
        <section className="space-y-4 border-t border-slate-200 pt-8">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              Payment History &amp; Receipts
            </h2>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            {paidPayments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-bold text-[#0E1324]">
                    {p.batches?.title || `${siteName} Batch`}
                  </p>
                  <p className="text-xs text-slate-500">
                    ₹{p.amount_inr} • {p.razorpay_payment_id || 'Paid'} •{' '}
                    {new Date(p.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <Link
                  href={`/invoice/${p.id}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Receipt</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {selectedPlan && (
        <UpiCheckoutModal
          plan={selectedPlan}
          upiId={upiId}
          upiPayeeName={upiPayeeName}
          onClose={() => setSelectedPlan(null)}
          onSubmitted={handleUpiSubmitted}
        />
      )}
    </div>
  );
}
