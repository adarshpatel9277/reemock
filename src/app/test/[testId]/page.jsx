import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Ban } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import {
  canAccessTarget,
  getCategoryPassKey,
  getCoursePassKey,
} from '@/lib/pass-access';
import { getActivePassPlans, getUserAccessState } from '@/lib/server-access';
import { getSiteSettings } from '@/lib/siteSettings';
import { fetchQuestionsForTest } from '@/lib/questionSharing';
import CbtTestEngine from '@/components/CbtTestEngine';
import LiveCountdownWait from '@/components/LiveCountdownWait';
import LockedMockGate from '@/components/LockedMockGate';

export const dynamic = 'force-dynamic';

export default async function TestPage({ params, searchParams }) {
  const [{ testId }, resolvedSearch, supabase, { user, profile }, settings] =
    await Promise.all([
      params,
      searchParams,
      createClient(),
      getCachedUserProfile(),
      getSiteSettings(),
    ]);

  if (!user) {
    redirect(`/login?next=/test/${testId}`);
  }

  if (profile?.is_suspended) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
        <div className="w-full max-w-md rounded-lg border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <Ban className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0E1324]">
            Account Temporarily Suspended
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {profile?.suspended_reason ||
              'Your account is currently suspended from attempting tests.'}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Please contact{' '}
            <span className="font-semibold text-[#0E1324]">
              {settings.support_email || 'support@reemock.com'}
            </span>{' '}
            for review.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/contact"
              className="rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Contact Support
            </Link>
            <Link
              href="/dashboard"
              className="rounded-md border border-[#E2E8F0] px-4 py-2 text-xs font-bold text-[#0E1324]"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isReattemptRequested =
    resolvedSearch?.mode === 'reattempt' && Boolean(resolvedSearch?.from);
  const fromAttemptId = isReattemptRequested ? String(resolvedSearch.from) : null;
  const challengeAttemptId = resolvedSearch?.challenge
    ? String(resolvedSearch.challenge)
    : null;

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  const serverRead = fallback ?? supabase;

  const TEST_META_SELECT =
    'id, title, exam_id, batch_id, university_subject_id, duration_minutes, positive_marks, negative_marks, cutoff_marks, is_free, is_published, is_live, live_starts_at, live_ends_at, sectional_timing_enabled, sectional_locking_enabled, section_durations, shuffle_questions, shuffle_options, exams(slug, name, exam_categories(slug, name)), university_subjects(name, university_semesters(semester_number, university_courses(slug, short_code, name)))';
  const TEST_META_FALLBACK_SELECT =
    'id, title, exam_id, batch_id, duration_minutes, positive_marks, negative_marks, is_free, is_published, is_live, live_starts_at, live_ends_at';
  const QUESTION_CBT_SELECT =
    'id, test_id, section_name, chapter_name, question_order, question_en, question_hi, options_en, options_hi, image_url, video_solution_url, passage_en, passage_hi, estimated_seconds';
  const QUESTION_CBT_REATTEMPT_SELECT = `${QUESTION_CBT_SELECT}, correct_option`;

  // Fetch test metadata and access state FIRST — never fetch questions before authorization.
  const [testRes, accessState, activeEnrollments] = await Promise.all([
    serverRead
      .from('mock_tests')
      .select(TEST_META_SELECT)
      .eq('id', testId)
      .maybeSingle(),
    getUserAccessState(supabase, user),
    getActiveEnrollments(supabase, user.id),
  ]);

  let test = testRes.data;
  if (testRes.error) {
    const retry = await serverRead
      .from('mock_tests')
      .select(TEST_META_FALLBACK_SELECT)
      .eq('id', testId)
      .maybeSingle();
    test = retry.data ?? null;
  }

  if (!test || !test.is_published) {
    notFound();
  }

  // Enforce Live Test start window
  if (
    test.is_live === true &&
    test.live_starts_at &&
    new Date() < new Date(test.live_starts_at)
  ) {
    return (
      <LiveCountdownWait
        title={test.title}
        startsAt={test.live_starts_at}
      />
    );
  }

  const embeddedCourse =
    test.university_subjects?.university_semesters?.university_courses || null;
  const embeddedCategory = test.exams?.exam_categories || null;
  const requiredPassKey = embeddedCourse?.slug
    ? getCoursePassKey(embeddedCourse.slug)
    : embeddedCategory?.slug
      ? getCategoryPassKey(embeddedCategory.slug)
      : null;

  const targetTitle = embeddedCourse
    ? `${embeddedCourse.short_code || embeddedCourse.name} — ${test.university_subjects?.name || 'University'}`
    : test.exams?.name
      ? `${embeddedCategory?.name || ''} ${test.exams.name}`.trim()
      : test.title;

  const accessDecision = canAccessTarget(accessState, requiredPassKey);
  const hasDirectBatch = Boolean(
    test.batch_id &&
      hasContentAccess(activeEnrollments, {
        is_free: false,
        batch_id: test.batch_id,
      })
  );

  if (!accessDecision.allowed && !hasDirectBatch) {
    const passPlans = await getActivePassPlans(serverRead);
    const backHref =
      embeddedCourse?.slug
        ? `/university/${embeddedCourse.slug}`
        : embeddedCategory?.slug && test.exams?.slug
          ? `/exams/${embeddedCategory.slug}/${test.exams.slug}`
          : '/dashboard';
    return (
      <LockedMockGate
        testTitle={test.title}
        requiredPassKey={requiredPassKey}
        targetTitle={targetTitle}
        passPlans={passPlans}
        upiId={process.env.NEXT_PUBLIC_UPI_ID || ''}
        upiPayeeName={process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock'}
        backHref={backHref}
        backLabel={backHref === '/dashboard' ? 'Back to Dashboard' : 'Back'}
      />
    );
  }

  // Authorized: now fetch questions and attempt metadata in parallel.
  // Questions intentionally omit correct_option, explanation_en, and explanation_hi before sending to client.
  const [
    rawQuestions,
    bookmarksRes,
    prevAttemptRes,
    prevAnswersRes,
    challengeRes,
  ] = await Promise.all([
    fetchQuestionsForTest(
      serverRead,
      testId,
      fromAttemptId ? QUESTION_CBT_REATTEMPT_SELECT : QUESTION_CBT_SELECT
    ),
    supabase.from('bookmarks').select('question_id').eq('user_id', user.id),
    fromAttemptId
      ? supabase
          .from('test_attempts')
          .select('id, user_id, test_id')
          .eq('id', fromAttemptId)
          .eq('user_id', user.id)
          .eq('test_id', testId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    fromAttemptId
      ? supabase
          .from('attempt_answers')
          .select('question_id, selected_option')
          .eq('attempt_id', fromAttemptId)
      : Promise.resolve({ data: [] }),
    challengeAttemptId
      ? supabase.rpc('get_challenge_summary', {
          p_attempt_id: challengeAttemptId,
        })
      : Promise.resolve({ data: null, error: null }),
  ]);

  const fullQuestions = Array.isArray(rawQuestions) ? rawQuestions : [];

  let isReattempt = false;
  let eligibleQuestions = fullQuestions;
  if (prevAttemptRes.data && fullQuestions.length > 0) {
    isReattempt = true;
    const selectedByQ = new Map();
    (prevAnswersRes.data ?? []).forEach((row) => {
      selectedByQ.set(row.question_id, row.selected_option);
    });

    eligibleQuestions = fullQuestions.filter((q) => {
      const selected = selectedByQ.get(q.id);
      return (
        selected === null ||
        selected === undefined ||
        Number(selected) !== Number(q.correct_option)
      );
    });
  }

  // Strip answer key and solutions strictly before sending to CBT client
  const questions = eligibleQuestions.map(
    ({
      correct_option: _c,
      explanation_en: _ee,
      explanation_hi: _eh,
      shortcut_en: _se,
      shortcut_hi: _sh,
      formula: _f,
      common_mistake_en: _cme,
      common_mistake_hi: _cmh,
      ...safeQuestion
    }) => safeQuestion
  );

  let challengeSummary = Array.isArray(challengeRes.data)
    ? challengeRes.data[0] ?? null
    : challengeRes.data ?? null;

  if (challengeAttemptId && challengeRes.error && fallback) {
    const retryRpc = await fallback.rpc('get_challenge_summary', {
      p_attempt_id: challengeAttemptId,
    });
    const retryRaw = Array.isArray(retryRpc.data)
      ? retryRpc.data[0]
      : retryRpc.data;
    if (!retryRpc.error && retryRaw) {
      challengeSummary = retryRaw;
    }
  }

  const initialBookmarkedIds = (bookmarksRes.data ?? []).map(
    (b) => b.question_id
  );

  return (
    <CbtTestEngine
      test={test}
      questions={questions}
      userId={user.id}
      initialLang={profile?.preferred_language || profile?.preferred_lang || 'en'}
      initialBookmarkedIds={initialBookmarkedIds}
      isReattempt={isReattempt}
      challengeSummary={challengeSummary}
      cbtSettings={settings.cbt_settings}
      siteName={settings.site_name}
    />
  );
}
