import { createClient, getCachedUserProfile, getCachedUserStreak } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { withTimeout } from '@/lib/async';
import NavbarClient from '@/components/NavbarClient';

export default async function Navbar({ useServerAuth = false }) {
  // Keep public routes cookieless & ISR-cacheable; hydrate auth from AuthContext on the client.
  if (!useServerAuth) {
    return <NavbarClient useClientAuth={true} />;
  }

  const [{ user, profile, role }, { streakDays, completedToday }] =
    await Promise.all([getCachedUserProfile(), getCachedUserStreak()]);

  let memoryRescueDueCount = 0;
  if (user?.id) {
    try {
      const db = hasServiceRoleKey() ? createAdminClient() : await createClient();
      const dueRes = await withTimeout(
        db
          .from('memory_rescues')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_mastered', false)
          .lte('next_review_at', new Date().toISOString()),
        4000,
        { count: 0 }
      );
      memoryRescueDueCount = Number(dueRes?.count ?? 0);
    } catch {
      memoryRescueDueCount = 0;
    }
  }

  const userName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    '';
  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    '';

  return (
    <NavbarClient
      useClientAuth={false}
      isLoggedIn={Boolean(user)}
      role={role}
      streakDays={streakDays}
      streakCompletedToday={completedToday}
      userName={userName}
      avatarUrl={avatarUrl}
      targetExam={profile?.target_exam || ''}
      memoryRescueDueCount={memoryRescueDueCount}
    />
  );
}
