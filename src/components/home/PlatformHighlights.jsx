'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Quote,
  Radio,
  Sparkles,
} from 'lucide-react';

export default function PlatformHighlights({
  liveTests = [],
  passPlans = [],
  testimonials = [],
}) {
  const competitiveSample = passPlans.find(
    (p) => p.pass_group === 'competitive'
  );
  const universityCourseSample = passPlans.find(
    (p) => p.pass_group === 'university_course'
  );
  const universityAllPlan = passPlans.find(
    (p) => p.pass_key === 'uni:all' || p.pass_group === 'university_all'
  );

  const compPrice = Number(competitiveSample?.price_inr ?? 9);
  const compDays = Number(competitiveSample?.validity_days ?? 30);
  const uniCoursePrice = Number(universityCourseSample?.price_inr ?? 9);
  const uniCourseDays = Number(universityCourseSample?.validity_days ?? 30);
  const uniAllPrice = Number(universityAllPlan?.price_inr ?? 29);
  const uniAllDays = Number(universityAllPlan?.validity_days ?? 30);

  const summaryCards = [
    {
      key: 'competitive',
      badge: 'Competitive Exams',
      title: 'Competitive Category Pass',
      subtitle:
        'Choose any single category: SSC, Railways, Banking, Police, UPSC & State PSC, Teaching, Defence, or Engineering & Medical.',
      price: compPrice,
      days: compDays,
      features: [
        'All full-length, sectional & topic mocks for 1 category',
        'Bilingual CBT tests (EN & HI) & question-based PYQs',
      ],
      cta: 'Choose Category',
      href: '/batches#competitive',
      highlight: false,
    },
    {
      key: 'university-course',
      badge: 'University NEP-2020',
      title: 'University Course Pass',
      subtitle:
        'Focused access for any 1 NEP-2020 course: BA, BSc, BCA, BCom, or BBA.',
      price: uniCoursePrice,
      days: uniCourseDays,
      features: [
        'All semester mocks & unit-wise practice for 1 course',
        'Bilingual CBT mode (EN & HI) with instant analysis',
      ],
      cta: 'Choose Course',
      href: '/batches#university',
      highlight: false,
    },
    {
      key: 'uni:all',
      badge: 'All 5 Courses',
      title: 'Complete University Pass',
      subtitle:
        'Unlock all 5 university courses (BA, BSc, BCA, BCom & BBA) together.',
      price: uniAllPrice,
      days: uniAllDays,
      features: [
        'Unlimited mocks across all 5 NEP-2020 courses',
        'All semesters, subjects & instant score analytics',
      ],
      cta: 'Get Pass',
      href: '/batches?plan=uni:all',
      highlight: true,
    },
  ];
  return (
    <div className="border-t border-slate-200/80 bg-[#F5F7FA]">
      {/* All-India Live Tests (only when real scheduled live tests exist) */}
      {liveTests.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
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
                className="flex flex-col justify-between rounded-lg border border-emerald-200 bg-white p-5 shadow-xs"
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
                  prefetch={false}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#101827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e293b]"
                >
                  <span>Join Live Test</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Passes & Plans (Live pass_plans single source of truth) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#101827] sm:text-2xl">
              Passes &amp; Plans
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Unlock focused 30-day passes for competitive exams or university
              semesters.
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

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {summaryCards.map((card) => (
            <div
              key={card.key}
              className={`relative flex h-full flex-col justify-between rounded-lg bg-white p-6 shadow-sm ${
                card.highlight
                  ? 'border-2 border-[#FF6B00] shadow-md'
                  : 'border border-[#E2E8F0]'
              }`}
            >
              {card.highlight && (
                <span className="absolute -top-2.5 right-4 rounded bg-[#FF6B00] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs">
                  Most Popular
                </span>
              )}
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-xs font-semibold ${
                    card.highlight
                      ? 'bg-[#FFF7ED] text-[#FF6B00]'
                      : 'bg-[#F8FAFC] text-[#0E1324] border border-[#E2E8F0]'
                  }`}
                >
                  {card.highlight && <Sparkles className="h-3 w-3" />}
                  {card.badge}
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {card.subtitle}
                </p>
                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#0E1324]">
                    ₹{card.price}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                    Valid for {card.days} Days
                  </span>
                </div>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                  {card.features.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-600"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={card.href}
                className={`mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-md px-4 py-2.5 text-xs font-bold transition ${
                  card.highlight
                    ? 'bg-[#FF6B00] text-white hover:bg-[#EA580C]'
                    : 'bg-[#0E1324] text-white hover:bg-[#1e293b]'
                }`}
              >
                <span>{card.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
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
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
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
                    <span className="rounded-md bg-[#FFF4EC] px-2.5 py-1 text-[11px] font-semibold text-[#F36B21]">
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
