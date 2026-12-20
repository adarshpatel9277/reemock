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
  Lock,
  Play,
  Radio,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey, isStaffRole } from '@/lib/supabase/admin';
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
import { getUserAccessState } from '@/lib/server-access';
import { getCategoryPassKey, getCoursePassKey } from '@/lib/pass-access';
import { formatGoalLabel } from '@/lib/onboarding';
import {
  getGoalScope,
  normalizeCategoryKey,
  pickRecommendedMocks,
} from '@/lib/recommendations';
import { withTimeout } from '@/lib/async';
import StudentAnalyticsClient from '@/components/StudentAnalyticsClient';
import FreeTrialBanner from '@/components/FreeTrialBanner';
import TrialStatusBadge from '@/components/TrialStatusBadge';
import GatedStartButton from '@/components/GatedStartButton';
import GoogleNameConfirmModal from '@/components/GoogleNameConfirmModal';
import ResumeUnfinishedBanner from '@/components/ResumeUnfinishedBanner';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function DashboardPage({ searchParams }) {
  const [supabase, { user, profile, role }, resolvedSearch, settings] =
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

  // Redirect first-time students smoothly to /onboarding once
  if (profile?.onboarding_completed === false && !isStaffRole(role)) {
    redirect('/onboarding');
  }

  const flags = settings.feature_flags || {};
  const goalScope = getGoalScope(profile);

  const rescueDb = hasServiceRoleKey() ? createAdminClient() : supabase;
  const mockTestSelect =
    'id, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, batch_id, exams(name, slug, exam_categories(slug)), university_subjects(university_semesters(semester_number, university_courses(slug, short_code, name)))';

  async function fetchGoalScopedPublishedTests() {
    if (!goalScope.hasExplicitGoal) {
      const res = await withTimeout(
        supabase
          .from('mock_tests')
          .select(mockTestSelect)
          .eq('is_published', true)
          .order('test_type', { ascending: true })
          .order('created_at', { ascending: false })
          .limit(120),
        8000,
        { data: [], error: null }
      );
      return !res?.error && Array.isArray(res?.data) ? res.data : [];
    }

    const queries = [];

    if (goalScope.targetCategoryKeys.length > 0) {
      queries.push(
        (async () => {
          const { data: catRows } = await withTimeout(
            supabase.from('exam_categories').select('id, slug'),
            5000,
            { data: [] }
          );
          const catIds = (catRows ?? [])
            .filter((c) =>
              goalScope.targetCategoryKeys.includes(normalizeCategoryKey(c.slug))
            )
            .map((c) => c.id);
          if (catIds.length === 0) return [];

          const { data: examRows } = await withTimeout(
            supabase.from('exams').select('id').in('category_id', catIds),
            5000,
            { data: [] }
          );
          const examIds = (examRows ?? []).map((e) => e.id).filter(Boolean);
          if (examIds.length === 0) return [];

          const res = await withTimeout(
            supabase
              .from('mock_tests')
              .select(mockTestSelect)
              .eq('is_published', true)
              .in('exam_id', examIds)
              .order('test_type', { ascending: true })
              .order('created_at', { ascending: false })
              .limit(1000),
            8000,
            { data: [], error: null }
          );
          return !res?.error && Array.isArray(res?.data) ? res.data : [];
        })()
      );
    }

    if (goalScope.targetCourseKey) {
      queries.push(
        (async () => {
          const { data: courseRow } = await withTimeout(
            supabase
              .from('university_courses')
              .select('id')
              .eq('slug', goalScope.targetCourseKey)
              .maybeSingle(),
            5000,
            { data: null }
          );
          if (!courseRow?.id) return [];

          const { data: semRows } = await withTimeout(
            supabase
              .from('university_semesters')
              .select('id')
              .eq('course_id', courseRow.id),
            5000,
            { data: [] }
          );
          const semIds = (semRows ?? []).map((s) => s.id).filter(Boolean);
          if (semIds.length === 0) return [];

          const { data: subjRows } = await withTimeout(
            supabase
              .from('university_subjects')
              .select('id')
              .in('semester_id', semIds),
            5000,
            { data: [] }
          );
          const subjIds = (subjRows ?? []).map((s) => s.id).filter(Boolean);
          if (subjIds.length === 0) return [];

          const res = await withTimeout(
            supabase
              .from('mock_tests')
              .select(mockTestSelect)
              .eq('is_published', true)
              .in('university_subject_id', subjIds)
              .order('test_type', { ascending: true })
              .order('created_at', { ascending: false })
              .limit(300),
            8000,
            { data: [], error: null }
          );
          return !res?.error && Array.isArray(res?.data) ? res.data : [];
        })()
      );
    }

    const groups = await Promise.all(queries);
    const byId = new Map();
    for (const rows of groups) {
      for (const row of rows) {
        if (row?.id && !byId.has(row.id)) byId.set(row.id, row);
      }
    }
    return Array.from(byId.values());
  }

  const [
    enrollmentsSettled,
    testsSettled,
    attemptsSettled,
    inProgressSettled,
    dailyQuizSettled,
    paymentsSettled,
    rescueSettled,
    pendingUpiSettled,
    accessStateSettled,
  ] = await Promise.allSettled([
    getActiveEnrollments(supabase, user.id),
    fetchGoalScopedPublishedTests().then((data) => ({ data, error: null })),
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
        .select('id, title, duration_minutes, exams(name, exam_categories(slug))')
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
    withTimeout(
      rescueDb
        .from('upi_payment_requests')
        .select('id, plan_name, amount_inr, utr_number, created_at')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      5000,
      { data: null, error: null }
    ),
    getUserAccessState(supabase, user),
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
  const pendingUpiRequest =
    pendingUpiSettled.status === 'fulfilled' && !pendingUpiSettled.value?.error
      ? pendingUpiSettled.value?.data ?? null
      : null;
  const initialAccessState =
    accessStateSettled.status === 'fulfilled' ? accessStateSettled.value : null;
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
              'id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, batch_id, exams(name, slug, exam_categories(slug))'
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
  const primaryEnrollment =
    activeEnrollments.find((e) => e.batches?.plan_type === 'all_access_pass') ||
    activeEnrollments[0] ||
    null;
  const primaryExpiry = primaryEnrollment?.expires_at
    ? new Date(primaryEnrollment.expires_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';
  const showTrialBanner = Boolean(
    flags.free_trial_enabled !== false &&
      initialAccessState?.authenticated &&
      !initialAccessState.isAdmin &&
      !initialAccessState.hasLegacyAllAccess &&
      initialAccessState.isTrialActive === true &&
      !initialAccessState.trialExpired &&
      !initialAccessState.trialBannerDismissed
  );
  const paidPayments = paymentsRes.data ?? [];
  const goalLabel = formatGoalLabel(profile);

  const activePassKeys = Array.isArray(initialAccessState?.activePassKeys)
    ? initialAccessState.activePassKeys
    : [];
  const getTestPassKey = (t) => {
    const uniCourseSlug =
      t.university_subjects?.university_semesters?.university_courses?.slug || '';
    if (uniCourseSlug) return getCoursePassKey(uniCourseSlug);
    return getCategoryPassKey(t.exams?.exam_categories?.slug);
  };
  const isOwnedByActivePass = (t) => {
    if (activePassKeys.length === 0) return false;
    const reqKey = getTestPassKey(t);
    if (!reqKey) return false;
    if (activePassKeys.includes(reqKey)) return true;
    return reqKey.startsWith('uni:') && activePassKeys.includes('uni:all');
  };

  const completedTestIds = new Set(
    allSubmittedAttempts.map((a) => a?.test_id).filter(Boolean)
  );
  const recommendedTests = pickRecommendedMocks(tests, {
    goalScope,
    completedTestIds,
    activePassKeys,
    limit: 3,
  });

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
      {showTrialBanner && <FreeTrialBanner initialAccess={initialAccessState} />}
      <ResumeUnfinishedBanner
        publishedTests={tests}
        serverInProgress={inProgressAttempt}
      />

      {/* Section 1: Compact Welcome Header + Integrated Active Pass */}
      <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            Student Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Welcome back, {studentName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {settings.tagline || 'Zero Noise. Pure Practice.'} Pick a mock test
            or review past attempts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <TrialStatusBadge initialAccess={initialAccessState} />
          {pendingUpiRequest && (
            <Link
              href="/batches"
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>UPI Pending: {pendingUpiRequest.plan_name}</span>
            </Link>
          )}
          {primaryEnrollment ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Active:{' '}
                  {primaryEnrollment.batches?.title ||
                    (hasAllAccess ? 'All-Access Pass' : 'Enrolled Plan')}
                  {primaryExpiry ? ` • Valid till ${primaryExpiry}` : ''}
                </span>
              </span>
              <Link
                href="/batches"
                prefetch={true}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                <span>Manage</span>
              </Link>
            </>
          ) : (
            <Link
              href="/batches"
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1324] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:text-sm"
            >
              <Crown className="h-4 w-4 text-amber-400" />
              <span>Upgrade to Pass</span>
            </Link>
          )}
        </div>
      </section>

      {/* Section 2: Today's Study Plan (3 Equal-Height Cards) */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0E1324]">
          Today&apos;s Study Plan
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Recommended Revision */}
          <div className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#FF6B00]">
                Recommended Revision
              </span>
              <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#0E1324]">
                Focus Next:{' '}
                {weakestChapter
                  ? weakestChapter.chapterName
                  : weakestSection
                    ? weakestSection.sectionName
                    : 'Adaptive Practice'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {weakestChapter
                  ? `${weakestChapter.accuracy}% accuracy — targeted 10-question drill from your weakest chapter.`
                  : weakestSection
                    ? `${weakestSection.accuracy}% accuracy — targeted 10-question drill from your weakest section.`
                    : 'Attempt a quick 10-question adaptive drill to pinpoint your focus areas.'}
              </p>
            </div>

            <GatedStartButton
              href={
                weakestChapter
                  ? `/practice?chapter=${encodeURIComponent(
                      weakestChapter.chapterName
                    )}&count=10`
                  : weakestSection
                    ? `/practice?section=${encodeURIComponent(
                        weakestSection.sectionName
                      )}&count=10`
                    : '/practice?count=10'
              }
              requiredPassKey={null}
              targetTitle="Targeted Revision Practice"
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
            >
              <span>Revise 10 Qs &rarr;</span>
            </GatedStartButton>
          </div>

          {/* Card 2: Spaced Repetition */}
          <div className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#F3F8FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0E1324]">
                  <Brain className="h-3 w-3 text-[#FF6B00]" />
                  Spaced Repetition
                </span>
                <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {rescueSummary.masteredCount} Mastered
                </span>
              </div>
              <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#0E1324]">
                Today&apos;s 5 Memory Rescues
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {rescueSummary.dueCount > 0
                  ? `${sprintCount} ${sprintCount === 1 ? 'Card' : 'Cards'} • ~${sprintMins} ${sprintMins === 1 ? 'Min' : 'Mins'} (${rescueSummary.dueCount} total due in queue)`
                  : 'All caught up for today! 0 due in queue — review mastered cards anytime.'}
              </p>
            </div>

            <GatedStartButton
              href="/memory-rescue"
              requiredPassKey={null}
              targetTitle="Memory Rescue"
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
            >
              <span>Start 5-Min Rescue &rarr;</span>
            </GatedStartButton>
          </div>

          {/* Card 3: Daily Challenge */}
          {flags.daily_quiz_enabled !== false ? (
            <div className="flex flex-col justify-between rounded-lg border border-orange-200 bg-gradient-to-b from-[#FFF7ED] to-white p-5 shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#FF6B00]">
                    <Sparkles className="h-3 w-3" />
                    Daily Challenge
                  </span>
                  <Link
                    href="/daily-quiz"
                    prefetch={true}
                    className="text-xs font-semibold text-[#FF6B00] hover:underline"
                  >
                    View All
                  </Link>
                </div>

                {todaysQuiz ? (
                  <>
                    <h3 className="mt-2.5 line-clamp-2 text-base font-extrabold leading-snug text-[#0E1324]">
                      {todaysQuiz.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {todaysQuiz.exams?.name || "Today's Daily Quiz"} •{' '}
                      {todaysQuiz.duration_minutes} mins
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="mt-2.5 text-base font-extrabold text-[#0E1324]">
                      Today&apos;s Daily Quiz
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      No Daily Quiz published yet today. Browse past daily sets
                      anytime.
                    </p>
                  </>
                )}
              </div>

              {todaysQuiz ? (
                completedQuizAttempt ? (
                  <Link
                    href={`/test/${todaysQuiz.id}/result/${completedQuizAttempt.id}`}
                    prefetch={true}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Completed — Solutions &rarr;</span>
                  </Link>
                ) : (
                  <GatedStartButton
                    href={`/test/${todaysQuiz.id}`}
                    requiredPassKey={getCategoryPassKey(
                      todaysQuiz.exams?.exam_categories?.slug
                    )}
                    targetTitle={todaysQuiz.exams?.name || todaysQuiz.title}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
                  >
                    <span>Attempt Quiz &rarr;</span>
                  </GatedStartButton>
                )
              ) : (
                <GatedStartButton
                  href="/daily-quiz"
                  requiredPassKey={null}
                  targetTitle="Daily Quiz"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
                >
                  <span>Attempt Quiz &rarr;</span>
                </GatedStartButton>
              )}
            </div>
          ) : (
            <div className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#FF6B00]">
                  <Radio className="h-3 w-3" />
                  Daily Challenge
                </span>
                <h3 className="mt-2.5 text-base font-extrabold text-[#0E1324]">
                  Live All-India Tests
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Compete in scheduled nationwide CBT exams and benchmark your
                  accuracy.
                </p>
              </div>
              <Link
                href="/live"
                prefetch={true}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
              >
                <span>Open Live Tests &rarr;</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Full-Width Compact XP & Achievements Strip */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700">
            <Zap className="h-4 w-4 text-blue-600" />
            <span>{gamification.totalXp} Total XP</span>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Earn XP from every submitted mock &amp; accurate answer
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {gamification.badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-md border p-3.5 ${
                badge.unlocked
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-slate-200 bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-start gap-2 text-xs font-bold text-[#0E1324]">
                {badge.unlocked ? (
                  <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
                <span className="leading-snug">{badge.label}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                {badge.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Deep Performance Analytics */}
      <StudentAnalyticsClient
        trendAttempts={allSubmittedAttempts.slice(0, 10)}
        weakSections={weakSections}
        mistakeCount={mistakeCount}
      />

      {/* Section 5: Recent Attempts */}
      <section>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[#FF6B00]" />
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Recent Attempts
          </h2>
        </div>

        {attempts.length > 0 ? (
          <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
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
          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            You haven&apos;t submitted any mock tests yet. Start a test below to
            see your score &amp; accuracy analytics here.
          </div>
        )}
      </section>

      {/* Section 6: Recommended Mock Tests (1 Row of 3 Cards) */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#0E1324]">
              Recommended Mock Tests
            </h2>
            {goalLabel && (
              <p className="mt-0.5 text-xs text-slate-500">
                Tailored for your goal:{' '}
                <strong className="font-semibold text-[#0E1324]">
                  {goalLabel}
                </strong>{' '}
                &bull;{' '}
                <Link
                  href="/profile"
                  className="font-semibold text-[#FF6B00] hover:underline"
                >
                  Edit Goal
                </Link>
              </p>
            )}
          </div>
          <Link
            href={goalScope.viewAllHref}
            prefetch={true}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline"
          >
            <span>{goalScope.viewAllLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendedTests.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
            {recommendedTests.map((test) => {
              const ownedPass = isOwnedByActivePass(test);
              const unlocked =
                ownedPass ||
                hasContentAccess(activeEnrollments, {
                  is_free: test.is_free,
                  batch_id: test.batch_id,
                });

              return (
                <div
                  key={test.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#FF6B00]/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {ownedPass ? (
                        <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Unlocked • Your Active Pass
                        </span>
                      ) : test.is_free ? (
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
                        href={
                          test.exams.exam_categories?.slug
                            ? `/exams/${test.exams.exam_categories.slug}/${test.exams.slug}`
                            : `/exams/${test.exams.slug}`
                        }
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
                    <GatedStartButton
                      href={`/test/${test.id}`}
                      requiredPassKey={
                        test.university_subjects?.university_semesters
                          ?.university_courses?.slug
                          ? getCoursePassKey(
                              test.university_subjects.university_semesters
                                .university_courses.slug
                            )
                          : getCategoryPassKey(test.exams?.exam_categories?.slug)
                      }
                      targetTitle={
                        test.university_subjects?.university_semesters
                          ?.university_courses?.short_code ||
                        test.exams?.name ||
                        test.title
                      }
                      style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white transition hover:opacity-95"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Test</span>
                    </GatedStartButton>
                  ) : (
                    <Link
                      href="/batches"
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-[#FF6B00] transition hover:bg-orange-100"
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
          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
            <EmptyStateGraphic />
            <p className="mt-3 text-sm font-semibold text-[#0E1324]">
              {goalLabel
                ? `No new published mock tests found for ${goalLabel} yet.`
                : 'No published mock tests found yet.'}
            </p>
            <Link
              href={goalScope.viewAllHref || '/exams'}
              prefetch={true}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C]"
            >
              <span>Browse Exams</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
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
          <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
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
