import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  Flame,
  Lock,
  Play,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import {
  aggregateWeakChapters,
  aggregateWeakSections,
  computeGamificationStats,
  computeIstPracticeStreak,
  extractLatestMistakes,
} from '@/lib/analytics';
import { getSiteSettings } from '@/lib/siteSettings';
import { getMemoryRescueSummary } from '@/lib/memoryRescue';
import { withTimeout } from '@/lib/async';
import StudentAnalyticsClient from '@/components/StudentAnalyticsClient';
import SpeedMathsQuickCard from '@/components/SpeedMathsQuickCard';
import FreeTrialBanner from '@/components/FreeTrialBanner';
import GoogleNameConfirmModal from '@/components/GoogleNameConfirmModal';
import ResumeUnfinishedBanner from '@/components/ResumeUnfinishedBanner';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function DashboardPage({ searchParams }) {
  const [supabase, { user, profile }, resolvedSearch, settings] =
    await Promise.all([
      createClient(),
      getCachedUserProfile(),
      searchParams,
      getSiteSettings(),
    ]);
  const showWelcomeGoogle = resolvedSearch?.welcome_google === '1';

  if (!user) {
    redirect('/login');
  }

  const flags = settings.feature_flags || {};

  const rescueDb = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [
    enrollmentsSettled,
    testsSettled,
    attemptsSettled,
    inProgressSettled,
    dailyQuizSettled,
    paymentsSettled,
    rescueSettled,
  ] = await Promise.allSettled([
    getActiveEnrollments(supabase, user.id),
    withTimeout(
      supabase
        .from('mock_tests')
        .select(
          'id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, batch_id, exams(name, slug)'
        )
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
      8000,
      { data: [], error: null }
    ),
    withTimeout(
      supabase
        .from('test_attempts')
        .select(
          'id, test_id, score, accuracy, correct_count, wrong_count, unattempted_count, submitted_at, mock_tests(title, exams(name))'
        )
        .eq('user_id', user.id)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false })
        .limit(100),
      8000,
      { data: [], error: null }
    ),
    withTimeout(
      supabase
        .from('test_attempts')
        .select('id, test_id, started_at, mock_tests(id, title)')
        .eq('user_id', user.id)
        .eq('status', 'in_progress')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      5000,
      { data: null, error: null }
    ),
    withTimeout(
      supabase
        .from('mock_tests')
        .select('id, title, duration_minutes, exams(name)')
        .eq('is_published', true)
        .eq('is_daily_quiz', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      6000,
      { data: null, error: null }
    ),
    withTimeout(
      supabase
        .from('payments')
        .select(
          'id, batch_id, razorpay_payment_id, amount_inr, status, created_at, batches(title)'
        )
        .eq('user_id', user.id)
        .eq('status', 'paid')
        .order('created_at', { ascending: false })
        .limit(10),
      6000,
      { data: [], error: null }
    ),
    getMemoryRescueSummary(rescueDb, user.id, { autoBackfill: true }),
  ]);

  const activeEnrollments =
    enrollmentsSettled.status === 'fulfilled' &&
    Array.isArray(enrollmentsSettled.value)
      ? enrollmentsSettled.value
      : [];
  const testsRes =
    testsSettled.status === 'fulfilled'
      ? testsSettled.value
      : { data: [], error: null };
  const attemptsRes =
    attemptsSettled.status === 'fulfilled'
      ? attemptsSettled.value
      : { data: [], error: null };
  const dailyQuizRes =
    dailyQuizSettled.status === 'fulfilled'
      ? dailyQuizSettled.value
      : { data: null, error: null };
  const paymentsRes =
    paymentsSettled.status === 'fulfilled'
      ? paymentsSettled.value
      : { data: [], error: null };
  const rescueSummary =
    rescueSettled.status === 'fulfilled'
      ? rescueSettled.value
      : { dueCount: 0, masteredCount: 0, totalCount: 0, reviewTimestamps: [] };
  const sprintCount = Math.min(5, rescueSummary.dueCount);
  const sprintMins = Math.max(1, Math.round(sprintCount * 0.6));

  const studentName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Aspirant';

  const fallbackAdmin = hasServiceRoleKey() ? createAdminClient() : null;
  let tests = testsRes.data ?? [];
  let todaysQuiz = dailyQuizRes.data ?? null;

  if (fallbackAdmin && (testsRes.error || dailyQuizRes.error)) {
    const [tRetry, qRetry] = await Promise.all([
      testsRes.error
        ? fallbackAdmin
            .from('mock_tests')
            .select(
              'id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, batch_id, exams(name, slug)'
            )
            .eq('is_published', true)
            .order('created_at', { ascending: false })
        : Promise.resolve(testsRes),
      dailyQuizRes.error
        ? fallbackAdmin
            .from('mock_tests')
            .select('id, title, duration_minutes, exams(name)')
            .eq('is_published', true)
            .eq('is_daily_quiz', true)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle()
        : Promise.resolve(dailyQuizRes),
    ]);
    tests = tRetry.data ?? [];
    todaysQuiz = qRetry.data ?? null;
  }

  const allSubmittedAttempts = attemptsRes.data ?? [];
  const attempts = allSubmittedAttempts.slice(0, 10);
  const completedQuizAttempt = todaysQuiz
    ? allSubmittedAttempts.find((a) => a.test_id === todaysQuiz.id)
    : null;

  const streakDays = computeIstPracticeStreak([
    ...allSubmittedAttempts.map((a) => a.submitted_at),
    ...rescueSummary.reviewTimestamps,
  ]);
  const gamification = computeGamificationStats(
    allSubmittedAttempts,
    streakDays
  );

  const attemptIds = allSubmittedAttempts.map((a) => a.id);
  const inProgressAttempt =
    inProgressSettled.status === 'fulfilled'
      ? inProgressSettled.value?.data ?? null
      : null;
  let weakSections = [];
  let weakChapters = [];
  let mistakeCount = 0;

  if (attemptIds.length > 0) {
    const { data: answerRows } = await withTimeout(
      supabase
        .from('attempt_answers')
        .select(
          'attempt_id, question_id, selected_option, questions(id, section_name, chapter_name, correct_option)'
        )
        .in('attempt_id', attemptIds),
      6000,
      { data: [] }
    );
    weakSections = aggregateWeakSections(answerRows ?? []);
    weakChapters = aggregateWeakChapters(answerRows ?? []);
    mistakeCount = extractLatestMistakes(
      allSubmittedAttempts,
      answerRows ?? []
    ).length;
  }
  const weakestChapter = weakChapters[0] ?? null;
  const weakestSection = weakSections[0] ?? null;

  const hasAllAccess = activeEnrollments.some(
    (e) => e.batches?.plan_type === 'all_access_pass'
  );
  const showTrialBanner =
    flags.free_trial_enabled !== false &&
    profile?.trial_used !== true &&
    !hasAllAccess;
  const paidPayments = paymentsRes.data ?? [];

  return (
    <div className="space-y-8">
      <GoogleNameConfirmModal
        userId={user.id}
        initialName={
          profile?.full_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          ''
        }
        showWelcome={showWelcomeGoogle}
      />
      {showTrialBanner && <FreeTrialBanner userLoggedIn />}
      <ResumeUnfinishedBanner
        publishedTests={tests}
        serverInProgress={inProgressAttempt}
      />

      {/* #5 Smart Revision Recommendation */}
      {(weakestChapter || weakestSection) && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F8FF] text-[#0E1324]">
              <TrendingUp className="h-5 w-5 text-[#FF6B00]" />
            </div>
            <div>
              <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#FF6B00]">
                Recommended Revision
              </span>
              <h2 className="mt-1 text-base font-extrabold text-[#0E1324]">
                Focus Next:{' '}
                {weakestChapter
                  ? `${weakestChapter.chapterName} (${weakestChapter.accuracy}% Accuracy)`
                  : `${weakestSection.sectionName} (${weakestSection.accuracy}% Accuracy)`}
              </h2>
              <p className="text-xs text-slate-500">
                Targeted 10-question adaptive drill generated directly from your
                lowest-accuracy topic.
              </p>
            </div>
          </div>

          <Link
            href={
              weakestChapter
                ? `/practice?chapter=${encodeURIComponent(
                    weakestChapter.chapterName
                  )}&count=10`
                : `/practice?section=${encodeURIComponent(
                    weakestSection.sectionName
                  )}&count=10`
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#EA580C]"
          >
            <span>Revise Weak Chapter (10 Qs) →</span>
          </Link>
        </div>
      )}

      {/* Compact Daily Memory Rescue & Speed Maths Gym Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF6B00]">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0E1324]">
                  Spaced Repetition
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {rescueSummary.masteredCount} Mastered
                </span>
              </div>
              <h2 className="mt-1 text-base font-extrabold text-[#0E1324]">
                Today&apos;s 5 Memory Rescues
              </h2>
              {rescueSummary.dueCount > 0 ? (
                <p className="mt-0.5 text-xs text-slate-600">
                  {sprintCount} {sprintCount === 1 ? 'Card' : 'Cards'} &bull; ~{sprintMins}{' '}
                  {sprintMins === 1 ? 'Min' : 'Mins'}
                  {rescueSummary.dueCount > 5
                    ? ` (${rescueSummary.dueCount} total due in queue)`
                    : ' • Recall your past mistakes to master them'}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-slate-600">
                  All caught up for today! Next review scheduled automatically.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {rescueSummary.dueCount > 0 ? (
              <Link
                href="/memory-rescue"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
              >
                <span>Start 5-Min Rescue →</span>
              </Link>
            ) : (
              <Link
                href="/memory-rescue"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                <span>Open Memory Rescue</span>
              </Link>
            )}
          </div>
        </div>

        <SpeedMathsQuickCard />
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            Student Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Welcome, {studentName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {settings.tagline} Pick a mock test or review past attempts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/mocks"
            style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 sm:text-sm"
          >
            Mock Tests
          </Link>
          {flags.pyq_library_enabled !== false && (
            <Link
              href="/pyq"
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0E1324] transition hover:bg-slate-100 sm:text-sm"
            >
              PYQ Library
            </Link>
          )}
          <Link
            href="/battle"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-[#FFF7ED] px-4 py-2 text-xs font-bold text-[#FF6B00] transition hover:border-[#FF6B00] sm:text-sm"
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Challenge a Friend</span>
          </Link>
          <Link
            href="/batches"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 sm:text-sm"
          >
            <Crown className="h-4 w-4 text-amber-400" />
            <span>{hasAllAccess ? 'Manage Plans' : 'Upgrade to Pass'}</span>
          </Link>
        </div>
      </div>

      {/* Active Batches / Pass */}
      <section>
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Active Batches &amp; All-Access Pass
        </h2>
        {activeEnrollments.length > 0 ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeEnrollments.map((enr) => {
              const isPass = enr.batches?.plan_type === 'all_access_pass';
              return (
                <div
                  key={enr.id}
                  className={`rounded-2xl border p-4 shadow-xs ${
                    isPass
                      ? 'border-[#FF6B00]/50 bg-orange-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Active
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                      {isPass ? 'All-Access Pass' : 'Paid Batch'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold text-[#0E1324]">
                    {enr.batches?.title ?? 'Enrolled Plan'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Expires on{' '}
                    {new Date(enr.expires_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300 bg-white p-5">
            <div>
              <p className="text-sm font-semibold text-[#0E1324]">
                No active paid batches or All-Access Pass
              </p>
              <p className="text-xs text-slate-500">
                You can attempt all Free Mock Tests right now, or unlock every
                exam series.
              </p>
            </div>
            <Link
              href="/batches"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <span>Explore Batches</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* Gamification: Streak, Total XP, Achievement Badges & Daily Quiz */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div
          className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs ${
            flags.daily_quiz_enabled !== false ? 'lg:col-span-2' : 'lg:col-span-3'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-[#C2410C]">
                <Flame className="h-4 w-4 text-[#FF6B00]" />
                <span>{streakDays}-Day Streak (IST)</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700">
                <Zap className="h-4 w-4 text-blue-600" />
                <span>{gamification.totalXp} Total XP</span>
              </div>
            </div>
            {flags.leaderboard_enabled !== false && (
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Leaderboard</span>
              </Link>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {gamification.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-3 ${
                  badge.unlocked
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-200 bg-[#F8FAFC] opacity-75'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E1324]">
                  {badge.unlocked ? (
                    <Award className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span className="truncate">{badge.label}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {badge.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Daily Quiz Card */}
        {flags.daily_quiz_enabled !== false && (
          <div className="flex flex-col justify-between rounded-2xl border border-orange-200 bg-gradient-to-b from-[#FFF7ED] to-white p-5 shadow-xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                  <Sparkles className="h-3 w-3" /> Today&apos;s Daily Quiz
                </span>
                <Link
                  href="/daily-quiz"
                  className="text-xs font-semibold text-[#FF6B00] hover:underline"
                >
                  View All
                </Link>
              </div>

              {todaysQuiz ? (
                <>
                  <h3 className="mt-3 font-bold text-[#0E1324]">
                    {todaysQuiz.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {todaysQuiz.exams?.name || 'Daily Practice'} •{' '}
                    {todaysQuiz.duration_minutes} mins
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  No Daily Quiz published yet today.
                </p>
              )}
            </div>

            {todaysQuiz ? (
              completedQuizAttempt ? (
                <Link
                  href={`/test/${todaysQuiz.id}/result/${completedQuizAttempt.id}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Completed — View Solutions</span>
                </Link>
              ) : (
                <Link
                  href={`/test/${todaysQuiz.id}`}
                  style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Attempt Today&apos;s Quiz</span>
                </Link>
              )
            ) : (
              <Link
                href="/daily-quiz"
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
              >
                <span>Open Daily Quiz</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Performance Analytics */}
      <StudentAnalyticsClient
        trendAttempts={allSubmittedAttempts.slice(0, 10)}
        weakSections={weakSections}
        streakDays={streakDays}
        mistakeCount={mistakeCount}
      />

      {/* Available Mock Tests */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Available Mock Tests
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500">
              {tests.length} published
            </span>
            <Link
              href="/mocks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline"
            >
              <span>Filter All Mock Tests</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {tests.length > 0 ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...tests]
              .sort((a, b) => {
                const rank = { full_mock: 0, sectional: 1, pyq_mock: 2, topic: 3 };
                return (rank[a.test_type] ?? 4) - (rank[b.test_type] ?? 4);
              })
              .slice(0, 6)
              .map((test) => {
              const unlocked = hasContentAccess(activeEnrollments, {
                is_free: test.is_free,
                batch_id: test.batch_id,
              });

              return (
                <div
                  key={test.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#FF6B00]/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {test.is_free ? (
                        <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          FREE
                        </span>
                      ) : unlocked ? (
                        <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          UNLOCKED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#FF6B00]">
                          <Lock className="h-3 w-3" /> PREMIUM
                        </span>
                      )}
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                      </span>
                    </div>

                    <h3 className="mt-3 line-clamp-2 min-h-[2.5rem] font-bold leading-snug text-[#0E1324]">
                      {test.title}
                    </h3>
                    {test.exams?.name && (
                      <Link
                        href={`/exams/${test.exams.slug}`}
                        className="mt-1 inline-block text-xs font-semibold text-[#FF6B00] hover:underline"
                      >
                        {test.exams.name}
                      </Link>
                    )}

                    <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                        {test.duration_minutes} min
                      </span>
                      <span>
                        +{test.positive_marks} / -{test.negative_marks}
                      </span>
                    </div>
                  </div>

                  {unlocked ? (
                    <Link
                      href={`/test/${test.id}`}
                      style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:opacity-95"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Test</span>
                    </Link>
                  ) : (
                    <Link
                      href="/batches"
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-[#FF6B00] transition hover:bg-orange-100"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Unlock via Batch</span>
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <EmptyStateGraphic />
            <p className="mt-3 text-sm font-semibold text-[#0E1324]">
              No published mock tests found yet.
            </p>
          </div>
        )}
      </section>

      {/* Recent Attempts */}
      <section>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[#FF6B00]" />
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Recent Attempts
          </h2>
        </div>

        {attempts.length > 0 ? (
          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Test</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Accuracy</th>
                    <th className="px-4 py-3">C / W / U</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0E1324]">
                          {att.mock_tests?.title ?? 'Mock Test'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {att.mock_tests?.exams?.name ?? ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0E1324]">
                        {Number(att.score).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {Number(att.accuracy).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-600">
                        <span className="text-emerald-700">
                          {att.correct_count}
                        </span>{' '}
                        /{' '}
                        <span className="text-rose-600">{att.wrong_count}</span>{' '}
                        /{' '}
                        <span className="text-slate-400">
                          {att.unattempted_count}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/test/${att.test_id}/result/${att.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>Solutions</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            You haven&apos;t submitted any mock tests yet. Start a test above to
            see your score &amp; accuracy analytics here.
          </div>
        )}
      </section>

      {/* Paid Payment Receipts */}
      {paidPayments.length > 0 && (
        <section>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-[#0E1324]">
              Payment Receipts &amp; Tax Invoices
            </h2>
          </div>
          <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {paidPayments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#0E1324]">
                    {p.batches?.title || `${settings.site_name} Batch`}
                  </p>
                  <p className="text-xs text-slate-500">
                    ₹{p.amount_inr} •{' '}
                    {new Date(p.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <Link
                  href={`/invoice/${p.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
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
