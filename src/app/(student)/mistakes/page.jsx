import { redirect } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { extractLatestMistakes } from '@/lib/analytics';
import MistakeNotebookClient from '@/components/MistakeNotebookClient';

export const dynamic = 'force-dynamic';

export default async function MistakesPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  if (!user) {
    redirect('/sign-in?next=/mistakes');
  }

  const [attemptsRes, bookmarksRes] = await Promise.all([
    supabase
      .from('test_attempts')
      .select('id, test_id, submitted_at, mock_tests(id, title)')
      .eq('user_id', user.id)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(100),
    supabase
      .from('bookmarks')
      .select('question_id')
      .eq('user_id', user.id),
  ]);

  const orderedAttempts = attemptsRes.data ?? [];
  let mistakes = [];

  if (orderedAttempts.length > 0) {
    const readDb = hasServiceRoleKey() ? createAdminClient() : supabase;
    const attemptIds = orderedAttempts.map((a) => a.id);
    const { data: answerRows } = await readDb
      .from('attempt_answers')
      .select(
        'attempt_id, question_id, selected_option, questions(id, test_id, section_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url)'
      )
      .in('attempt_id', attemptIds);

    mistakes = extractLatestMistakes(orderedAttempts, answerRows);
  }

  const initialBookmarkedIds = (bookmarksRes.data ?? []).map(
    (b) => b.question_id
  );

  return (
    <MistakeNotebookClient
      mistakes={mistakes}
      initialBookmarkedIds={initialBookmarkedIds}
      userId={user.id}
    />
  );
}
