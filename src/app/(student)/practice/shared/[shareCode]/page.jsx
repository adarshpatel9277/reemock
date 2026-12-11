import { notFound } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import CustomPracticeClient from '@/components/CustomPracticeClient';

export const dynamic = 'force-dynamic';

export default async function SharedCustomPracticePage({ params }) {
  const [{ shareCode }, supabase, user] = await Promise.all([
    params,
    createClient(),
    getCachedUser(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: shared, error } = await db
    .from('shared_custom_tests')
    .select('*')
    .eq('share_code', shareCode)
    .maybeSingle();

  if (error || !shared) {
    notFound();
  }

  const questionIds = Array.isArray(shared.question_ids)
    ? shared.question_ids
    : [];
  let loadedQuestions = [];
  if (questionIds.length > 0) {
    const { data: qRows } = await db
      .from('questions')
      .select('*')
      .in('id', questionIds);
    const byId = Object.fromEntries((qRows ?? []).map((q) => [q.id, q]));
    loadedQuestions = questionIds.map((id) => byId[id]).filter(Boolean);
  }

  // Increment attempts count non-blockingly
  db.from('shared_custom_tests')
    .update({ attempts_count: Number(shared.attempts_count || 0) + 1 })
    .eq('id', shared.id)
    .then(() => {})
    .catch(() => {});

  return (
    <CustomPracticeClient
      isLoggedIn={Boolean(user)}
      initialSharedTest={{
        shareCode: shared.share_code,
        title: shared.title,
        config: shared.config_json || {},
        questions: loadedQuestions,
      }}
    />
  );
}
