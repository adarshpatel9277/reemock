import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Crown, Lock } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { getSiteSettings } from '@/lib/siteSettings';
import CbtTestEngine from '@/components/CbtTestEngine';
import LiveCountdownWait from '@/components/LiveCountdownWait';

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

  const isReattemptRequested =
    resolvedSearch?.mode === 'reattempt' && Boolean(resolvedSearch?.from);
  const fromAttemptId = isReattemptRequested ? String(resolvedSearch.from) : null;
  const challengeAttemptId = resolvedSearch?.challenge
    ? String(resolvedSearch.challenge)
    : null;

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  const serverRead = fallback ?? supabase;

  // Run all independent reads in parallel to avoid waterfalls.
  // Questions intentionally omit correct_option, explanation_en, and explanation_hi.
  const [
    testRes,
    activeEnrollments,
    questionsRes,
    bookmarksRes,
    prevAttemptRes,
    prevAnswersRes,
    keyRes,
    challengeRes,
  ] = await Promise.all([
    supabase
      .from('mock_tests')
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, is_published, is_live, live_starts_at, live_ends_at, is_daily_quiz'
      )
      .eq('id', testId)
      .maybeSingle(),
    getActiveEnrollments(supabase, user.id),
    supabase
      .from('questions')
      .select(
        'id, test_id, section_name, question_order, question_en, question_hi, options_en, options_hi, image_url'
      )
      .eq('test_id', testId)
      .order('question_order', { ascending: true }),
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
    fromAttemptId
      ? serverRead
          .from('questions')
          .select('id, correct_option')
          .eq('test_id', testId)
      : Promise.resolve({ data: [] }),
    challengeAttemptId
      ? supabase.rpc('get_challenge_summary', {
          p_attempt_id: challengeAttemptId,
        })
      : Promise.resolve({ data: null, error: null }),
  ]);

  let test = testRes.data;
  if (testRes.error && fallback) {
    const retry = await fallback
      .from('mock_tests')
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, is_free, is_published, is_live, live_starts_at, live_ends_at, is_daily_quiz'
      )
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

  const allowed = hasContentAccess(activeEnrollments, {
    is_free: test.is_free,
    batch_id: test.batch_id,
  });

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
        <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0E1324]">
            Premium Mock Test Locked
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            <strong className="text-[#0E1324]">{test.title}</strong> requires an
            active Paid Batch or the All-Access Pass.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EA580C]"
            >
              <Crown className="h-4 w-4 text-white" />
              <span>View Batches &amp; All-Access Pass</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0E1324]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let questions = questionsRes.data ?? [];
  if (questionsRes.error && fallback) {
    const retryQ = await fallback
      .from('questions')
      .select(
        'id, test_id, section_name, question_order, question_en, question_hi, options_en, options_hi, image_url'
      )
      .eq('test_id', test.id)
      .order('question_order', { ascending: true });
    questions = retryQ.data ?? [];
  }

  let isReattempt = false;
  if (prevAttemptRes.data && questions.length > 0) {
    isReattempt = true;
    const selectedByQ = new Map();
    (prevAnswersRes.data ?? []).forEach((row) => {
      selectedByQ.set(row.question_id, row.selected_option);
    });

    const correctByQ = new Map();
    (keyRes.data ?? []).forEach((row) => {
      correctByQ.set(row.id, row.correct_option);
    });

    questions = questions.filter((q) => {
      const selected = selectedByQ.get(q.id);
      const correct = correctByQ.get(q.id);
      return (
        selected === null ||
        selected === undefined ||
        Number(selected) !== Number(correct)
      );
    });
  }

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
      initialLang={profile?.preferred_lang ?? 'en'}
      initialBookmarkedIds={initialBookmarkedIds}
      isReattempt={isReattempt}
      challengeSummary={challengeSummary}
      cbtSettings={settings.cbt_settings}
      siteName={settings.site_name}
    />
  );
}
