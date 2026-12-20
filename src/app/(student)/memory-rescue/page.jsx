import { redirect } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  backfillMemoryRescuesIfEmpty,
  computeCombinedUserStreak,
  fetchDueMemoryRescueCards,
  getMemoryRescueSummary,
} from '@/lib/memoryRescue';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import { getActivePassPlans, getUserAccessState } from '@/lib/server-access';
import MemoryRescueClient from '@/components/MemoryRescueClient';
import LockedMockGate from '@/components/LockedMockGate';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Memory Rescue — 5-Minute Spaced Repetition | ReeMock',
  description:
    'Review your past exam mistakes in focused 5-card spaced-repetition sprints (Day 1 → Day 3 → Day 7 → Day 21).',
};

export default async function MemoryRescuePage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  if (!user) {
    redirect('/login?next=/memory-rescue');
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const accessState = await getUserAccessState(supabase, user);
  const accessDecision = canAccessTargetOrAny(accessState, null);
  if (!accessDecision.allowed) {
    const passPlans = await getActivePassPlans(db);
    return (
      <LockedMockGate
        testTitle="Memory Rescue"
        requiredPassKey={null}
        targetTitle="Memory Rescue"
        passPlans={passPlans}
        upiId={process.env.NEXT_PUBLIC_UPI_ID || ''}
        upiPayeeName={process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock'}
        backHref="/dashboard"
        backLabel="Back to Dashboard"
      />
    );
  }

  await backfillMemoryRescuesIfEmpty(db, user.id, 15);

  const [cards, summary, streakDays] = await Promise.all([
    fetchDueMemoryRescueCards(db, user.id, 5),
    getMemoryRescueSummary(db, user.id, { autoBackfill: false }),
    computeCombinedUserStreak(db, user.id),
  ]);

  return (
    <MemoryRescueClient
      initialCards={cards}
      initialDueCount={summary.dueCount}
      initialMasteredCount={summary.masteredCount}
      initialStreakDays={streakDays}
    />
  );
}
