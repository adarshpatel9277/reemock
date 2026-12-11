'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Quote,
  Radio,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getBatchDiscountPercent, getBatchFeaturesList } from '@/lib/pricing';

export default function PlatformHighlights({
  liveTests = [],
  batches = [],
  testimonials = [],
}) {
  return (
    <div className="border-t border-slate-200/80 bg-[#F5F7FA]">
      {/* All-India Live Tests (only when real scheduled live tests exist) */}
      {liveTests.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <Radio className="h-3.5 w-3.5" />
                <span>All-India Live Tests</span>
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[#101827] sm:text-2xl">
                Live &amp; Upcoming National Mocks
              </h2>
            </div>
            <Link
              href="/live"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#F36B21] hover:text-[#dc5b17]"
            >
              <span>Open Live Center</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {liveTests.map((lt) => (
              <div
                key={lt.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                    <Radio className="h-3 w-3" /> ALL-INDIA LIVE
                  </span>
                  <h3 className="mt-3 font-bold text-[#101827]">{lt.title}</h3>
                  {lt.exams?.name && (
                    <p className="mt-1 text-xs font-medium text-[#F36B21]">
                      {lt.exams.name}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {lt.duration_minutes} mins
                    {lt.live_starts_at
                      ? ` • Starts ${new Date(
                          lt.live_starts_at
                        ).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}`
                      : ''}
                  </p>
                </div>
                <Link
                  href={`/test/${lt.id}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#101827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e293b]"
                >
                  <span>Join Live Test</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Paid Batches & All-Access Pass */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#101827] sm:text-2xl">
              Batches &amp; All-Access Pass
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Unlock targeted exam batches or get unlimited access across all
              mock tests and PYQ PDFs.
            </p>
          </div>
          <Link
            href="/batches"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#F36B21] hover:text-[#dc5b17]"
          >
            <span>View All Plans</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {batches.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {batches.map((batch) => {
              const isPass = batch.plan_type === 'all_access_pass';
              const isPopular = Boolean(batch.is_popular);
              const mrpVal = batch.original_price_inr ?? batch.mrp_inr;
              const discountPct = getBatchDiscountPercent(
                batch.price_inr,
                mrpVal
              );
              const highlights = getBatchFeaturesList(batch).slice(0, 2);
              return (
                <div
                  key={batch.id}
                  className={`relative flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ${
                    isPopular
                      ? 'border-2 border-[#FF6B00] shadow-md'
                      : isPass
                        ? 'border border-[#FF6B00]/60'
                        : 'border border-[#E2E8F0]'
                  }`}
                >
                  {isPopular && (
                    <span className="absolute -top-2.5 right-4 rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                      Most Popular
                    </span>
                  )}
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isPass
                          ? 'bg-[#FFF7ED] text-[#FF6B00]'
                          : 'bg-[#F3F8FF] text-[#0E1324]'
                      }`}
                    >
                      {isPass ? (
                        <>
                          <Sparkles className="h-3 w-3" /> All-Access Pass
                        </>
                      ) : (
                        batch.exams?.name ?? 'Exam Batch'
                      )}
                    </span>
                    <h3 className="mt-3 text-base font-bold text-[#0E1324]">
                      {batch.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                      {batch.description ||
                        'Full bilingual test series, solutions, and PYQ PDFs.'}
                    </p>
                    <div className="mt-4 flex flex-wrap items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-[#0E1324]">
                        ₹{batch.price_inr}
                      </span>
                      {Number(mrpVal) > Number(batch.price_inr) && (
                        <span className="text-xs font-semibold text-slate-400 line-through">
                          ₹{mrpVal}
                        </span>
                      )}
                      {discountPct > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                      <Clock className="h-3 w-3 text-[#FF6B00]" />
                      Valid for {batch.validity_days} Days
                    </p>
                    <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                      {highlights.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-1.5 text-[11px] text-slate-600"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span className="line-clamp-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/batches"
                    className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      isPass || isPopular
                        ? 'bg-[#FF6B00] text-white hover:bg-[#EA580C]'
                        : 'bg-[#0E1324] text-white hover:bg-[#1e293b]'
                    }`}
                  >
                    <span>Explore Plan</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-[#101827]">
                Individual Exam Batches
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Focused test series and PYQ packs tailored to a single exam
                target.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Full mocks, sectionals &amp; shift-wise PYQs
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Detailed English &amp; Hindi explanations
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#F36B21]/40 bg-white p-6">
              <div className="flex items-center gap-2 text-[#101827]">
                <ShieldCheck className="h-5 w-5 text-[#F36B21]" />
                <h3 className="text-base font-bold">
                  ReeMock All-Access Pass
                </h3>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                One pass that unlocks every published exam batch, premium mock
                test, and PYQ PDF on the platform.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  SSC, Banking, Railway, UPSC, UPPSC &amp; Police coverage
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  24-Hour Free Trial &amp; Refer-and-Earn bonus days
                </li>
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Toppers Wall & Aspirant Stories (100% real testimonials only) */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F36B21]">
                <Award className="h-4 w-4" />
                <span>Verified Achievers</span>
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-[#101827] sm:text-2xl">
                Toppers Wall &amp; Aspirant Stories
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="text-sm font-semibold text-[#F36B21] hover:text-[#dc5b17]"
            >
              View Live Leaderboard →
            </Link>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <Quote className="h-5 w-5 text-[#F36B21]/80" />
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    &ldquo;{item.message}&rdquo;
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div>
                    <div className="text-sm font-bold text-[#101827]">
                      {item.student_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.exam_cleared}
                    </div>
                  </div>
                  {item.rank_or_score && (
                    <span className="rounded-full bg-[#FFF4EC] px-2.5 py-1 text-[11px] font-semibold text-[#F36B21]">
                      {item.rank_or_score}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
