import { notFound, redirect } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import { getActivePassPlans, getUserAccessState } from '@/lib/server-access';
import CustomPracticeClient from '@/components/CustomPracticeClient';
import LockedMockGate from '@/components/LockedMockGate';

export const dynamic = 'force-dynamic';

export default async function SharedCustomPracticePage({ params }) {
  const [{ shareCode }, supabase, user] = await Promise.all([
    params,
    createClient(),
    getCachedUser(),
  ]);
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/practice/shared/${shareCode}`)}`);
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [{ data: shared, error }, accessState] = await Promise.all([
    db
      .from('shared_custom_tests')
      .select('*')
      .eq('share_code', shareCode)
      .maybeSingle(),
    getUserAccessState(supabase, user),
  ]);

  if (error || !shared) {
    notFound();
  }

  if (!canAccessTargetOrAny(accessState, null).allowed) {
    const passPlans = await getActivePassPlans(db);
    return (
      <LockedMockGate
        testTitle={shared.title || 'Shared Practice Set'}
        requiredPassKey={null}
        targetTitle={shared.title || 'Shared Practice Set'}
        passPlans={passPlans}
        upiId={process.env.NEXT_PUBLIC_UPI_ID || ''}
        upiPayeeName={process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock'}
        backHref="/practice"
        backLabel="Back to Practice Builder"
      />
    );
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
