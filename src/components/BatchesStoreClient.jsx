'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import FreeTrialBanner from '@/components/FreeTrialBanner';
import UpiCheckoutModal from '@/components/UpiCheckoutModal';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { getBatchDiscountPercent, getBatchFeaturesList } from '@/lib/pricing';

const UPI_STATUS_META = {
  pending: {
    label: 'Pending',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
    note: 'Awaiting admin verification',
  },
  approved: {
    label: 'Approved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    note: 'Active pass unlocked',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
    note: 'UTR could not be verified — you can submit a new request.',
  },
};

export default function BatchesStoreClient({
  batches,
  activeBatchIds,
  hasAllAccess,
  showTrialBanner = false,
  paidPayments = [],
  initialUpiRequests = [],
  upiId = '',
  upiPayeeName = 'ReeMock',
  user,
}) {
  const router = useRouter();
  const settings = useSiteSettings();
  const siteName = settings.site_name || 'ReeMock';

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [upiRequests, setUpiRequests] = useState(initialUpiRequests);

  const activeSet = new Set(activeBatchIds);
  const passes = batches.filter((b) => b.plan_type === 'all_access_pass');
  const individualBatches = batches.filter(
    (b) => b.plan_type !== 'all_access_pass'
  );

  function handleOpenCheckout(batch) {
    if (!user) {
      router.push('/login?next=/batches');
      return;
    }
    setSelectedBatch(batch);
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

  function renderPlanPrice(item) {
    const finalPrice = Number(item.price_inr || 0);
    const mrpInr = Number(item.original_price_inr ?? item.mrp_inr ?? 0);
    const strikePrice = mrpInr > finalPrice ? mrpInr : 0;
    const discountPercent = getBatchDiscountPercent(finalPrice, strikePrice);

    return (
      <div className="mt-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-3xl font-extrabold tracking-tight text-[#0E1324]">
            ₹{finalPrice}
          </span>
          {strikePrice > finalPrice && (
            <span className="text-sm font-semibold text-slate-400 line-through">
              ₹{strikePrice}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-600">
          <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span>Valid for {item.validity_days} Days</span>
        </div>
      </div>
    );
  }

  function renderPlanFeatures(item) {
    const features = getBatchFeaturesList(item);
    return (
      <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
        {features.map((feat, idx) => (
          <li
            key={`${idx}-${feat}`}
            className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-slate-700"
          >
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Check className="h-3 w-3" />
            </span>
            <span>{feat}</span>
          </li>
        ))}
      </ul>
    );
  }

  function renderPlanAction(item, isActive, isPass) {
    if (isActive) {
      return (
        <div className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>Enrolled ✓</span>
        </div>
      );
    }

    const pendingForBatch = upiRequests.find(
      (r) => r.batch_id === item.id && r.status === 'pending'
    );

    if (pendingForBatch) {
      return (
        <button
          type="button"
          onClick={() => handleOpenCheckout(item)}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100"
        >
          <Clock className="h-4 w-4" />
          <span>Pending Verification</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleOpenCheckout(item)}
        style={{
          backgroundColor:
            isPass || item.is_popular
              ? 'var(--brand-accent, #FF6B00)'
              : 'var(--brand-primary, #0E1324)',
        }}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
      >
        {isPass || item.is_popular ? (
          <Zap className="h-4 w-4" />
        ) : (
          <QrCode className="h-4 w-4" />
        )}
        <span>
          {isPass
            ? `Buy Pass — ₹${item.price_inr}`
            : `Enroll Now — ₹${item.price_inr}`}
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-8">
      {showTrialBanner && <FreeTrialBanner userLoggedIn={Boolean(user)} />}

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
              <ShieldCheck className="h-3.5 w-3.5" />
              0% Fee • Direct UPI QR &amp; UTR
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Paid Batches &amp; All-Access Pass
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pick a single exam batch or unlock every exam test series and PYQ
              paper with an All-Access Pass. Pay directly via PhonePe, GPay, or Paytm.
            </p>
          </div>
          {hasAllAccess && (
            <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              All-Access Pass Active
            </span>
          )}
        </div>
      </div>

      {/* All-Access Passes */}
      {passes.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              All-Access Pass Plans
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {passes.map((plan) => {
              const isActive = activeSet.has(plan.id) || hasAllAccess;
              const highlightPopular = Boolean(plan.is_popular);
              return (
                <div
                  key={plan.id}
                  className={`relative flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ${
                    highlightPopular
                      ? 'border-2 border-[#FF6B00] shadow-md'
                      : 'border-2 border-[#FF6B00]/60 shadow-sm'
                  }`}
                >
                  <div className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                    <Sparkles className="h-3 w-3" />
                    <span>{highlightPopular ? 'Most Popular' : 'Best Value'}</span>
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                      <Crown className="h-3.5 w-3.5" />
                      All-Access Pass
                    </span>
                    <h3 className="mt-3 text-xl font-extrabold text-[#0E1324]">
                      {plan.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {plan.description ||
                        'Unlimited access to all exam mock tests, sectional tests, and PYQ papers.'}
                    </p>
                    {renderPlanPrice(plan)}
                    {renderPlanFeatures(plan)}
                  </div>

                  {renderPlanAction(plan, isActive, true)}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Individual Batches */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-[#0E1324]">
          Individual Exam Batches
        </h2>
        {individualBatches.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {individualBatches.map((batch) => {
              const isActive = activeSet.has(batch.id) || hasAllAccess;
              const isPopular = Boolean(batch.is_popular);
              return (
                <div
                  key={batch.id}
                  className={`relative flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm transition-shadow hover:shadow-md ${
                    isPopular
                      ? 'border-2 border-[#FF6B00]'
                      : 'border border-[#E2E8F0]'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                      <Sparkles className="h-3 w-3" />
                      Most Popular
                    </div>
                  )}

                  <div>
                    <span className="inline-flex rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                      {batch.exams?.name || 'Exam Batch'}
                    </span>
                    <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                      {batch.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {batch.description ||
                        'Targeted mock test series & bilingual PYQ material.'}
                    </p>
                    {renderPlanPrice(batch)}
                    {renderPlanFeatures(batch)}
                  </div>

                  {renderPlanAction(batch, isActive, false)}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
            <EmptyStateGraphic className="mx-auto h-32 w-44" />
            <p className="mt-2 text-sm font-bold text-[#0E1324]">
              No Individual Exam Batches Yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Start practicing free full-length mock tests while new exam batches are published.
            </p>
            <Link
              href="/mocks"
              className="mt-4 inline-flex items-center rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Explore Free Mock Tests
            </Link>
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

          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
            {upiRequests.map((req) => {
              const meta = UPI_STATUS_META[req.status] || UPI_STATUS_META.pending;
              return (
                <div
                  key={req.id}
                  className="flex flex-col gap-3 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#0E1324]">
                        {req.plan_name || `${siteName} Batch`}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.className}`}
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

                  {req.status === 'rejected' && req.batch_id && (
                    <button
                      type="button"
                      onClick={() => {
                        const retryBatch = batches.find((b) => b.id === req.batch_id);
                        if (retryBatch) handleOpenCheckout(retryBatch);
                      }}
                      className="shrink-0 self-start rounded-xl border border-[#FF6B00]/40 bg-white px-3.5 py-1.5 text-xs font-bold text-[#FF6B00] transition hover:bg-[#FFF5ED] sm:self-center"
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

      {/* Legacy Razorpay Receipts (if any exist) */}
      {paidPayments.length > 0 && (
        <section className="space-y-4 border-t border-slate-200 pt-8">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-extrabold text-[#0E1324]">
              Payment History &amp; Receipts
            </h2>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Receipt</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {selectedBatch && (
        <UpiCheckoutModal
          batch={selectedBatch}
          upiId={upiId}
          upiPayeeName={upiPayeeName}
          onClose={() => setSelectedBatch(null)}
          onSubmitted={handleUpiSubmitted}
        />
      )}
    </div>
  );
}
