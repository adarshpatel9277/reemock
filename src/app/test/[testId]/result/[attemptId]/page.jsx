import { notFound, redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ResultSolutionsClient from '@/components/ResultSolutionsClient';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function TestResultPage({ params }) {
  const { testId, attemptId } = await params;
  const supabase = await createClient();
  const fallback = hasServiceRoleKey() ? createAdminClient() : null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in');
  }

  const [testRes, attemptRes, questionsRes, answersRes, bookmarksRes] =
    await Promise.all([
      supabase
        .from('mock_tests')
        .select('id, title, positive_marks, negative_marks')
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
      supabase
        .from('questions')
        .select(
          'id, section_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url'
        )
        .eq('test_id', testId)
        .order('question_order', { ascending: true }),
      supabase
        .from('attempt_answers')
        .select('question_id, selected_option, is_marked_for_review, time_spent_seconds')
        .eq('attempt_id', attemptId),
      supabase
        .from('bookmarks')
        .select('question_id')
        .eq('user_id', user.id),
    ]);

  let testData = testRes.data;
  if (testRes.error && fallback) {
    const retryTest = await fallback
      .from('mock_tests')
      .select('id, title, positive_marks, negative_marks')
      .eq('id', testId)
      .maybeSingle();
    testData = retryTest.data ?? null;
  }

  if (!testData || !attemptRes.data) {
    notFound();
  }

  let questions = questionsRes.data ?? [];
  if (questionsRes.error && fallback) {
    const retryQuestions = await fallback
      .from('questions')
      .select(
        'id, section_name, question_order, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url'
      )
      .eq('test_id', testId)
      .order('question_order', { ascending: true });
    questions = retryQuestions.data ?? [];
  }

  const answerMap = {};
  (answersRes.data ?? []).forEach((row) => {
    answerMap[row.question_id] = row;
  });

  const initialBookmarkedIds = (bookmarksRes.data ?? []).map(
    (b) => b.question_id
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ResultSolutionsClient
          test={testData}
          attempt={attemptRes.data}
          questions={questions}
          answerMap={answerMap}
          userId={user.id}
          initialBookmarkedIds={initialBookmarkedIds}
        />
      </main>
    </div>
  );
}
