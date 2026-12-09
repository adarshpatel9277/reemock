import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { computeIstPracticeStreak } from '@/lib/analytics';
import ProfileClient from '@/components/ProfileClient';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const [supabase, { user, profile }] = await Promise.all([
    createClient(),
    getCachedUserProfile(),
  ]);

  if (!user) {
    redirect('/login?next=/profile');
  }

  // Auto-sync Google name/avatar when currently empty without overwriting custom edits
  const googleName = String(
    user.user_metadata?.full_name || user.user_metadata?.name || ''
  ).trim();
  const googleAvatar = String(
    user.user_metadata?.avatar_url || user.user_metadata?.picture || ''
  ).trim();

  let syncedProfile = profile ? { ...profile } : {};
  const patch = {};
  if (!syncedProfile.full_name && googleName) patch.full_name = googleName;
  if (!syncedProfile.avatar_url && googleAvatar) patch.avatar_url = googleAvatar;

  if (Object.keys(patch).length > 0) {
    try {
      const db = hasServiceRoleKey() ? createAdminClient() : supabase;
      await db.from('profiles').upsert({ id: user.id, ...patch });
      syncedProfile = { ...syncedProfile, ...patch };
    } catch {
      // Safe fallback even if column migration is pending
    }
  }

  const [attemptsRes, leaderboardRes] = await Promise.all([
    supabase
      .from('test_attempts')
      .select('id, accuracy, submitted_at')
      .eq('user_id', user.id)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(200),
    supabase.rpc('get_global_leaderboard').catch(() => ({ data: [] })),
  ]);

  const attempts = attemptsRes.data ?? [];
  const streakDays = computeIstPracticeStreak(
    attempts.map((a) => a.submitted_at)
  );
  const testsAttempted = attempts.length;
  const avgAccuracy =
    testsAttempted > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Number(a.accuracy || 0), 0) /
            testsAttempted
        )
      : 0;

  const boardRows = Array.isArray(leaderboardRes?.data)
    ? leaderboardRes.data
    : [];
  const myRankRow = boardRows.find((r) => r?.is_current_user === true);
  const globalRank =
    testsAttempted > 0 && myRankRow?.rank ? Number(myRankRow.rank) : null;

  const providers = Array.isArray(user.app_metadata?.providers)
    ? user.app_metadata.providers
    : [user.app_metadata?.provider].filter(Boolean);
  const isEmailAccount = providers.includes('email') || providers.length === 0;

  const joinedDate = syncedProfile.created_at || user.created_at;
  const memberSince = joinedDate
    ? new Date(joinedDate).toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <ProfileClient
      userId={user.id}
      email={user.email || ''}
      emailVerified={Boolean(user.email_confirmed_at)}
      memberSince={memberSince}
      isEmailAccount={isEmailAccount}
      initialProfile={{
        full_name: syncedProfile.full_name || googleName || '',
        avatar_url: syncedProfile.avatar_url || googleAvatar || '',
        target_exam: syncedProfile.target_exam || 'SSC CGL',
        phone: syncedProfile.phone || '',
        preferred_lang: syncedProfile.preferred_lang || 'en',
        referral_code: syncedProfile.referral_code || '',
      }}
      stats={{
        streakDays,
        globalRank,
        testsAttempted,
        avgAccuracy,
      }}
    />
  );
}
