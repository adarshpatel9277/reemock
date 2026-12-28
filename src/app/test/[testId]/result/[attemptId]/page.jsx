import { notFound, redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ResultSolutionsClient from '@/components/ResultSolutionsClient';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/siteSettings';
import { fetchQuestionsForTest } from '@/lib/questionSharing';

export const dynamic = 'force-dynamic';

export default async function TestResultPage({ params }) {
  const [{ testId, attemptId }, supabase, { user, profile }, settings] =
    await Promise.all([
      params,
      createClient(),
      getCachedUserProfile(),
      getSiteSettings(),
    ]);

  if (!user) {
    redirect('/login');
  }

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  const readDb = fallback ?? supabase;

  const [
    testRes,
    attemptRes,
    questionsRes,
    bookmarksRes,
    reportsRes,
    topperRes,
    testScoresRes,
  ] = await Promise.all([
    supabase
      .from('mock_tests')
      .select('id, title, positive_marks, negative_marks, cutoff_marks')
      .eq('id', testId)
      .maybeSingle(),
    supabase
      .from('test_attempts')
      .select(
        'id, user_id, test_id, score, correct_count, wrong_count, unattempted_count, accuracy, time_spent_seconds, submitted_at'
      )
      .eq('id', attemptId)
      .eq('test_id', testId)
      .eq('user_id', user.id)
      .maybeSingle(),
    fetchQuestionsForTest(
      readDb,
      testId,
      'id, test_id, section_name, chapter_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, shortcut_en, shortcut_hi, formula, common_mistake_en, common_mistake_hi, image_url, video_solution_url, passage_en, passage_hi, estimated_seconds'
    ),
    supabase.from('bookmarks').select('question_id').eq('user_id', user.id),
    readDb
      .from('question_reports')
      .select('question_id')
      .eq('user_id', user.id)
      .eq('test_id', testId),
    supabase.rpc('get_test_topper_stats', { p_test_id: testId }),
    readDb
      .from('test_attempts')
      .select('id, score, time_spent_seconds')
      .eq('test_id', testId)
      .eq('status', 'submitted'),
  ]);

  let testData = testRes.data;
  if (testRes.error && fallback) {
    const retryTest = await fallback
      .from('mock_tests')
      .select('id, title, positive_marks, negative_marks, cutoff_marks')
      .eq('id', testId)
      .maybeSingle();
    testData = retryTest.data ?? null;
  }

  if (!testData || !attemptRes.data) {
    notFound();
  }

  // Fetch attempt answers strictly after ownership check passes (Control 01)
  const answersRes = await supabase
    .from('attempt_answers')
    .select(
      'question_id, selected_option, is_marked_for_review, time_spent_seconds'
    )
    .eq('attempt_id', attemptRes.data.id);

  const questions = Array.isArray(questionsRes) ? questionsRes : [];

  let topperStats = Array.isArray(topperRes.data)
    ? topperRes.data[0] ?? null
    : topperRes.data ?? null;
  if (topperRes.error && fallback) {
    const retryTopper = await fallback.rpc('get_test_topper_stats', {
      p_test_id: testId,
    });
    topperStats = Array.isArray(retryTopper.data)
      ? retryTopper.data[0] ?? null
      : retryTopper.data ?? null;
  }

  const allScores = testScoresRes.data ?? [];
  const currentScore = Number(attemptRes.data.score || 0);
  const currentTime = Number(attemptRes.data.time_spent_seconds || 0);
  const totalParticipants = Math.max(
    Number(topperStats?.total_participants || 0),
    allScores.length,
    1
  );
  const higherCount = allScores.filter((row) => {
    const rowScore = Number(row.score || 0);
    const rowTime = Number(row.time_spent_seconds || 0);
    return (
      rowScore > currentScore ||
      (rowScore === currentScore && rowTime < currentTime)
    );
  }).length;
  const rank = higherCount + 1;
  const percentile = Number(
    (((totalParticipants - rank + 1) / totalParticipants) * 100).toFixed(1)
  );

  const studentName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split('@')[0] ||
    'Aspirant';

  const answerMap = {};
  (answersRes.data ?? []).forEach((row) => {
    answerMap[row.question_id] = row;
  });

  const initialBookmarkedIds = (bookmarksRes.data ?? []).map(
    (b) => b.question_id
  );
  const initialReportedIds = (reportsRes?.data ?? [])
    .map((r) => r.question_id)
    .filter(Boolean);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <ResultSolutionsClient
          test={testData}
          attempt={attemptRes.data}
          questions={questions}
          answerMap={answerMap}
          userId={user.id}
          initialBookmarkedIds={initialBookmarkedIds}
          initialReportedIds={initialReportedIds}
          topperStats={topperStats}
          studentName={studentName}
          rankInfo={{ rank, totalParticipants, percentile }}
          siteName={settings.site_name}
        />
      </main>
      <Footer />
    </div>
  );
}
