import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Languages,
  Layers,
  Quote,
  Radio,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

const FALLBACK_TRACKS = [
  {
    name: 'SSC, Banking & Railways',
    slug: 'ssc-banking-railways',
    exams: ['SSC CGL', 'SSC CHSL', 'IBPS PO', 'SBI Clerk', 'RRB NTPC'],
  },
  {
    name: 'State PSC, Police & Teaching',
    slug: 'state-psc-police-teaching',
    exams: ['UPPSC', 'BPSC', 'Delhi Police', 'CTET', 'DSSSB'],
  },
  {
    name: 'JEE, NEET & CUET',
    slug: 'jee-neet-cuet',
    exams: ['JEE Main', 'NEET UG', 'CUET UG'],
  },
  {
    name: 'UPSC & GATE',
    slug: 'upsc-gate',
    exams: ['UPSC CSE Prelims', 'UPSC CAPF', 'GATE CS', 'GATE EC'],
  },
];

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let categories = [];
  let freeTests = [];
  let liveTests = [];
  let batches = [];
  let testimonials = [];

  try {
    const supabase = await createClient();
    const fallback = hasServiceRoleKey() ? createAdminClient() : null;

    const [catRes, testRes, liveRes, batchRes, testimonialRes] = await Promise.all([
      supabase
        .from('exam_categories')
        .select('id, name, slug, display_order, exams(id, name, slug, description, is_active)')
        .order('display_order', { ascending: true }),
      supabase
        .from('mock_tests')
        .select('id, title, test_type, duration_minutes, positive_marks, negative_marks, exams(name, slug)')
        .eq('is_free', true)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('mock_tests')
        .select('id, title, duration_minutes, live_starts_at, live_ends_at, exams(name)')
        .eq('is_live', true)
        .eq('is_published', true)
        .order('live_starts_at', { ascending: true })
        .limit(3),
      supabase
        .from('batches')
        .select('id, title, slug, plan_type, description, price_inr, validity_days, exams(name)')
        .eq('is_published', true)
        .order('plan_type', { ascending: false })
        .order('price_inr', { ascending: true })
        .limit(4),
      supabase
        .from('testimonials')
        .select('id, student_name, exam_cleared, rank_or_score, message')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(6),
    ]);

    categories = catRes.data ?? [];
    freeTests = testRes.data ?? [];
    liveTests = liveRes.data ?? [];
    batches = batchRes.data ?? [];
    testimonials = testimonialRes.data ?? [];

    if (
      fallback &&
      (catRes.error ||
        testRes.error ||
        liveRes.error ||
        batchRes.error ||
        testimonialRes.error)
    ) {
      const [c2, t2, l2, b2, ts2] = await Promise.all([
        catRes.error
          ? fallback
              .from('exam_categories')
              .select('id, name, slug, display_order, exams(id, name, slug, description, is_active)')
              .order('display_order', { ascending: true })
          : Promise.resolve(catRes),
        testRes.error
          ? fallback
              .from('mock_tests')
              .select('id, title, test_type, duration_minutes, positive_marks, negative_marks, exams(name, slug)')
              .eq('is_free', true)
              .eq('is_published', true)
              .order('created_at', { ascending: false })
              .limit(6)
          : Promise.resolve(testRes),
        liveRes.error
          ? fallback
              .from('mock_tests')
              .select('id, title, duration_minutes, live_starts_at, live_ends_at, exams(name)')
              .eq('is_live', true)
              .eq('is_published', true)
              .order('live_starts_at', { ascending: true })
              .limit(3)
          : Promise.resolve(liveRes),
        batchRes.error
          ? fallback
              .from('batches')
              .select('id, title, slug, plan_type, description, price_inr, validity_days, exams(name)')
              .eq('is_published', true)
              .order('plan_type', { ascending: false })
              .order('price_inr', { ascending: true })
              .limit(4)
          : Promise.resolve(batchRes),
        testimonialRes.error
          ? fallback
              .from('testimonials')
              .select('id, student_name, exam_cleared, rank_or_score, message')
              .eq('is_featured', true)
              .order('created_at', { ascending: false })
              .limit(6)
          : Promise.resolve(testimonialRes),
      ]);
      categories = c2.data ?? [];
      freeTests = t2.data ?? [];
      liveTests = l2.data ?? [];
      batches = b2.data ?? [];
      testimonials = ts2.data ?? [];
    }
  } catch {
    categories = [];
    freeTests = [];
    liveTests = [];
    batches = [];
    testimonials = [];
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-800/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.18),transparent_60%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Languages className="h-3.5 w-3.5" />
                English &amp; हिन्दी Bilingual CBT Platform
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                Zero Noise.{' '}
                <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">
                  Pure Practice.
                </span>
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
                Real TCS iON-style Computer Based Tests, instant bilingual
                English/Hindi switching, verified Previous Year Questions, and
                pinpoint accuracy analytics for India&apos;s toughest competitive
                exams.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/mocks"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500"
                >
                  <Zap className="h-4 w-4" />
                  <span>Explore Mock Tests</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/batches"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800"
                >
                  <Crown className="h-4 w-4 text-amber-400" />
                  <span>Explore Batches</span>
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-8 sm:grid-cols-4">
                <div>
                  <p className="text-xl font-bold text-white">EN / हिं</p>
                  <p className="text-xs text-slate-400">Live Language Toggle</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">TCS iON</p>
                  <p className="text-xs text-slate-400">Exam-Hall CBT UI</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">PYQ Bank</p>
                  <p className="text-xs text-slate-400">PDFs &amp; Timed Mocks</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">Instant</p>
                  <p className="text-xs text-slate-400">Server-Graded Score</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All-India Live Tests Highlight */}
        {liveTests.length > 0 && (
          <section className="border-b border-emerald-500/20 bg-emerald-950/15 py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                    <Radio className="h-3.5 w-3.5 animate-pulse" /> All-India
                    Live Tests
                  </span>
                  <h2 className="mt-2 text-2xl font-bold text-white">
                    Live &amp; Upcoming National Mocks
                  </h2>
                </div>
                <Link
                  href="/live"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  <span>Open Live Test Center</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {liveTests.map((lt) => (
                  <div
                    key={lt.id}
                    className="flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-slate-900/90 p-5"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                        <Radio className="h-3 w-3" /> ALL-INDIA LIVE
                      </span>
                      <h3 className="mt-3 font-bold text-white">{lt.title}</h3>
                      {lt.exams?.name && (
                        <p className="mt-1 text-xs text-indigo-300">
                          {lt.exams.name}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-slate-400">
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
                      className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <span>Join Live Test</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Exam Categories Showcase */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Exams Covered
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Dedicated mock tests &amp; PYQ archives across national and
                state exams.
              </p>
            </div>
            <Link
              href="/pyq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 hover:text-indigo-300"
            >
              <span>Browse PYQ Library</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {categories.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((cat) => {
                const activeExams = (cat.exams ?? []).filter(
                  (ex) => ex.is_active !== false
                );
                return (
                  <div
                    key={cat.id}
                    className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-indigo-500/40"
                  >
                    <div className="flex items-center gap-2 text-indigo-400">
                      <Layers className="h-4 w-4" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-200">
                        {cat.name}
                      </h3>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {activeExams.length > 0 ? (
                        activeExams.map((exam) => (
                          <Link
                            key={exam.id}
                            href={`/exams/${exam.slug}`}
                            className="rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500 hover:text-indigo-300"
                          >
                            {exam.name}
                          </Link>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">
                          Exams coming soon
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FALLBACK_TRACKS.map((track) => (
                <div
                  key={track.slug}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                >
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Layers className="h-4 w-4" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      {track.name}
                    </h3>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {track.exams.map((examName) => (
                      <span
                        key={examName}
                        className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300"
                      >
                        {examName}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Featured Free Mock Tests */}
        <section
          id="free-mocks"
          className="border-y border-slate-800/80 bg-slate-900/30 py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white sm:text-3xl">
                  Featured Free Mock Tests
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Experience the full bilingual CBT engine with zero upfront
                  cost.
                </p>
              </div>
              <Link
                href="/mocks"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 hover:text-indigo-300"
              >
                <span>Browse All Mock Tests</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {freeTests.length > 0 ? (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {freeTests.map((test) => (
                  <div
                    key={test.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-indigo-500/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                          FREE
                        </span>
                        <span className="text-xs font-medium uppercase text-slate-400">
                          {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold text-white">
                        {test.title}
                      </h3>
                      {test.exams?.name && (
                        <p className="mt-1 text-xs font-medium text-indigo-300">
                          {test.exams.name}
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          {test.duration_minutes} mins
                        </span>
                        <span>
                          +{test.positive_marks} / -{test.negative_marks}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/test/${test.id}`}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                    >
                      <span>Attempt Now</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-indigo-400" />
                <p className="mt-3 text-sm font-medium text-slate-200">
                  No free mock tests published yet.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Sign in as an admin to publish exams and free mock tests, or
                  browse the PYQ archive.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Paid Batches & All-Access Pass */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Batches &amp; All-Access Pass
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Unlock targeted exam batches or get unlimited access across
                every exam with one Pass.
              </p>
            </div>
            <Link
              href="/batches"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 hover:text-indigo-300"
            >
              <span>View All Plans</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {batches.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {batches.map((batch) => {
                const isPass = batch.plan_type === 'all_access_pass';
                return (
                  <div
                    key={batch.id}
                    className={`flex flex-col justify-between rounded-2xl border p-5 ${
                      isPass
                        ? 'border-indigo-500/60 bg-gradient-to-b from-indigo-950/60 to-slate-900 shadow-lg shadow-indigo-950/30'
                        : 'border-slate-800 bg-slate-900/80'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                          isPass
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-300'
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
                      <h3 className="mt-3 text-lg font-bold text-white">
                        {batch.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
                        {batch.description ||
                          'Full bilingual test series, solutions, and PYQ PDFs.'}
                      </p>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-white">
                          ₹{batch.price_inr}
                        </span>
                        <span className="text-xs text-slate-400">
                          / {batch.validity_days} days
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/batches"
                      className={`mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        isPass
                          ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                          : 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                      }`}
                    >
                      <span>Unlock Plan</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                <div className="flex items-center gap-2 text-slate-200">
                  <Award className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-lg font-bold">Individual Paid Batch</h3>
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  Focused mock tests, sectional drills, and shift-wise PYQs
                  tailored to a single target exam.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Full-length &amp; sectional bilingual CBT tests
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Detailed English &amp; Hindi explanations
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-indigo-500/50 bg-gradient-to-b from-indigo-950/50 to-slate-900 p-6">
                <div className="flex items-center gap-2 text-white">
                  <ShieldCheck className="h-5 w-5 text-amber-400" />
                  <h3 className="text-lg font-bold">Null Mock All-Access Pass</h3>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  One pass that unlocks every published exam batch, premium
                  mock test, and PYQ PDF on the platform.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    All SSC, Banking, Railways, State PSC, JEE/NEET &amp; UPSC tests
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Instant Razorpay UPI / Card / NetBanking activation
                  </li>
                </ul>
              </div>
            </div>
          )}
        </section>

        {testimonials.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Award className="h-4 w-4" />
                  Verified Achievers
                </div>
                <h2 className="mt-1 text-2xl font-bold text-white">
                  Toppers Wall &amp; Aspirant Stories
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Real aspirants who sharpened their exam temperament on Null Mock.
                </p>
              </div>
              <Link
                href="/leaderboard"
                className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
              >
                View Live Leaderboard →
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
                >
                  <div>
                    <Quote className="h-5 w-5 text-indigo-400/80" />
                    <p className="mt-3 text-sm leading-relaxed text-slate-200">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {item.student_name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {item.exam_cleared}
                      </div>
                    </div>
                    {item.rank_or_score && (
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                        {item.rank_or_score}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Null Mock — Zero Noise. Pure Practice.
      </footer>
    </div>
  );
}
