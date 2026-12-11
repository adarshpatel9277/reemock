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
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import FreeTrialBanner from '@/components/FreeTrialBanner';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import { useSiteSettings } from '@/components/SiteSettingsContext';
import { getBatchDiscountPercent, getBatchFeaturesList } from '@/lib/pricing';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BatchesStoreClient({
  batches,
  activeBatchIds,
  hasAllAccess,
  showTrialBanner = false,
  paidPayments = [],
  user,
}) {
  const router = useRouter();
  const settings = useSiteSettings();
  const PAYMENTS_ENABLED = Boolean(settings.feature_flags?.payments_enabled);
  const siteName = settings.site_name || 'ReeMock';

  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCode, setAppliedCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState('');
  const [couponError, setCouponError] = useState('');
  const [discountsByBatch, setDiscountsByBatch] = useState({});

  const activeSet = new Set(activeBatchIds);
  const passes = batches.filter((b) => b.plan_type === 'all_access_pass');
  const individualBatches = batches.filter(
    (b) => b.plan_type !== 'all_access_pass'
  );

  async function handleApplyCoupon(e) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    setCouponError('');
    setCouponFeedback('');

    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    if (batches.length === 0) {
      setCouponError('No published plans available to apply this coupon.');
      return;
    }

    setApplyingCoupon(true);
    try {
      const results = await Promise.all(
        batches.map(async (batch) => {
          const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, batchId: batch.id }),
          });
          const data = await res.json();
          return { batchId: batch.id, ok: res.ok, data };
        })
      );

      const firstValid = results.find((r) => r.ok && r.data?.valid);
      if (!firstValid) {
        setAppliedCode('');
        setDiscountsByBatch({});
        setCouponError(
          results[0]?.data?.message || 'Invalid or expired coupon code.'
        );
        return;
      }

      const nextMap = {};
      results.forEach((r) => {
        if (r.ok && r.data?.valid) {
          nextMap[r.batchId] = {
            discountInr: r.data.discountInr,
            finalPriceInr: r.data.finalPriceInr,
          };
        }
      });

      setAppliedCode(code);
      setCouponInput(code);
      setDiscountsByBatch(nextMap);
      setCouponFeedback(
        `Coupon "${code}" applied! Discounted prices are shown on each plan below.`
      );
    } catch {
      setCouponError('Could not validate coupon. Please try again.');
    } finally {
      setApplyingCoupon(false);
    }
  }

  function clearCoupon() {
    setCouponInput('');
    setAppliedCode('');
    setDiscountsByBatch({});
    setCouponFeedback('');
    setCouponError('');
  }

  async function handleBuy(batch) {
    if (!PAYMENTS_ENABLED) return;
    setError('');
    setSuccessMsg('');

    if (!user) {
      router.push('/login?next=/batches');
      return;
    }

    setLoadingId(batch.id);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        setError('Failed to load Razorpay checkout SDK. Check your connection.');
        setLoadingId(null);
        return;
      }

      const res = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: batch.id,
          couponCode: appliedCode || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not initiate payment order.');
        setLoadingId(null);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: 'INR',
        name: siteName,
        description: batch.title,
        order_id: data.orderId,
        prefill: {
          name: user.fullName || '',
          email: user.email || '',
        },
        theme: {
          color: settings.brand_accent || '#FF6B00',
        },
        handler: async (response) => {
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                couponCode: appliedCode || undefined,
              }),
            });
            if (verifyRes.ok) {
              setSuccessMsg(
                `Payment verified for "${batch.title}"! Your plan is now active.`
              );
            } else {
              setSuccessMsg(
                `Payment received for "${batch.title}"! Your enrollment is activating now.`
              );
            }
          } catch {
            setSuccessMsg(
              `Payment received for "${batch.title}"! Your enrollment is activating now.`
            );
          }
          router.refresh();
          setTimeout(() => router.refresh(), 2500);
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed or cancelled.');
      });
      rzp.open();
    } catch {
      setError('Something went wrong while starting checkout.');
    } finally {
      setLoadingId(null);
    }
  }

  function renderPlanPrice(item, isLarge) {
    const discount = discountsByBatch[item.id];
    const hasCouponDiscount = Boolean(discount && discount.discountInr > 0);
    const finalPrice = hasCouponDiscount ? discount.finalPriceInr : item.price_inr;
    const mrpInr = Number(item.original_price_inr ?? item.mrp_inr ?? 0);
    const strikePrice = hasCouponDiscount
      ? Math.max(mrpInr, Number(item.price_inr || 0))
      : mrpInr > Number(item.price_inr || 0)
        ? mrpInr
        : 0;
    const discountPercent = getBatchDiscountPercent(finalPrice, strikePrice);

    return (
      <div className={isLarge ? 'mt-5' : 'mt-4'}>
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span
            className={`${isLarge ? 'text-3xl' : 'text-3xl'} font-extrabold tracking-tight text-[#0E1324]`}
          >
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

        {hasCouponDiscount && (
          <p className="mt-1.5 text-xs font-semibold text-emerald-700">
            Extra ₹{discount.discountInr} saved with {appliedCode}
          </p>
        )}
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

    if (!PAYMENTS_ENABLED) {
      return (
        <button
          type="button"
          disabled
          className="mt-6 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-slate-500 sm:text-sm"
        >
          <Clock className="h-4 w-4 text-[#FF6B00]" />
          <span>Coming Soon — Payments Opening Shortly</span>
        </button>
      );
    }

    const discount = discountsByBatch[item.id];
    const payablePrice = discount ? discount.finalPriceInr : item.price_inr;

    return (
      <button
        type="button"
        disabled={loadingId === item.id}
        onClick={() => handleBuy(item)}
        style={{
          backgroundColor:
            isPass || item.is_popular
              ? 'var(--brand-accent, #FF6B00)'
              : 'var(--brand-primary, #0E1324)',
        }}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
      >
        {(isPass || item.is_popular) && <Zap className="h-4 w-4" />}
        <span>
          {loadingId === item.id
            ? 'Starting Checkout...'
            : `Enroll Now — ₹${payablePrice}`}
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-8">
      {showTrialBanner && <FreeTrialBanner userLoggedIn={Boolean(user)} />}

      {!PAYMENTS_ENABLED && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <Clock className="h-4 w-4 shrink-0 text-[#FF6B00]" />
          <span>
            Paid batches &amp; All-Access Pass checkout is launching soon. Enjoy
            our Free Mock Tests &amp; PYQs right now!
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
              <ShieldCheck className="h-3.5 w-3.5" />
              UPI • Cards • NetBanking via Razorpay
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Paid Batches &amp; All-Access Pass
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Pick a single exam batch or unlock every exam test series and PYQ
              PDF with an All-Access Pass.
            </p>
          </div>
          {hasAllAccess && (
            <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              All-Access Pass Active
            </span>
          )}
        </div>

        {/* Coupon Code Bar */}
        <form
          onSubmit={handleApplyCoupon}
          className="mt-5 border-t border-slate-100 pt-5"
        >
          <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Tag className="h-3.5 w-3.5 text-[#FF6B00]" />
            <span>Have a Coupon Code?</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter promo code (e.g. REEMOCK50)"
              className="w-full max-w-xs rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm uppercase text-[#0E1324] placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={applyingCoupon}
              className="rounded-xl bg-[#0E1324] px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {applyingCoupon ? 'Checking...' : 'Apply'}
            </button>
            {appliedCode && (
              <button
                type="button"
                onClick={clearCoupon}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
          {couponFeedback && (
            <p className="mt-2 text-xs font-semibold text-emerald-700">
              {couponFeedback}
            </p>
          )}
          {couponError && (
            <p className="mt-2 text-xs font-semibold text-rose-600">
              {couponError}
            </p>
          )}
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {successMsg}
        </div>
      )}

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
                        'Unlimited access to all exam mock tests, sectional tests, and PYQ PDFs.'}
                    </p>
                    {renderPlanPrice(plan, true)}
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
                    {renderPlanPrice(batch, false)}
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

      {/* Payment Receipts */}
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
                    ₹{p.amount_inr} •{' '}
                    {p.razorpay_payment_id || 'Razorpay Paid'} •{' '}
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
    </div>
  );
}
