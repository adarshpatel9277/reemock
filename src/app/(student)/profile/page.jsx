import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { computeCombinedUserStreak } from '@/lib/memoryRescue';
import { getGlobalLeaderboard } from '@/lib/cachedData';
import {
  DEFAULT_AVATAR,
  DEFAULT_BANNER,
  resolveAvatarSrc,
  resolveBannerPreset,
} from '@/lib/avatarPresets';
import ProfileClient from '@/components/ProfileClient';

export const dynamic = 'force-dynamic';

const PROFILE_UPSERT_SELECT =
  'id, full_name, avatar_url, target_exam, target_track, target_categories, target_course, target_semester, phone, preferred_lang, preferred_language, referral_code, created_at';

async function safeUpsertProfile(supabase, db, userId, payload) {
  const tryClients = db && db !== supabase ? [db, supabase] : [supabase];

  for (const client of tryClients) {
    try {
      const { data, error } = await client
        .from('profiles')
        .upsert({ id: userId, ...payload }, { onConflict: 'id' })
        .select(PROFILE_UPSERT_SELECT)
        .maybeSingle();

      if (!error && data) return data;
    } catch {
      // Retry without optional columns below
    }

    // Minimal safe fallback if avatar_url column doesn't exist yet
    try {
      const minimalPayload = { id: userId };
      if (payload.full_name) minimalPayload.full_name = payload.full_name;
      const { data, error } = await client
        .from('profiles')
        .upsert(minimalPayload, { onConflict: 'id' })
        .select('id, full_name, preferred_lang, created_at')
        .maybeSingle();

      if (!error && data) return data;
    } catch {
      // Continue safely
    }
  }

  return null;
}

async function safeFetchAttempts(supabase, userId) {
  try {
    const { data, error } = await supabase
      .from('test_attempts')
      .select('id, accuracy, submitted_at')
      .eq('user_id', userId)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: false })
      .limit(200);

    if (error) return [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function safeFetchLeaderboard() {
  return getGlobalLeaderboard();
}

export default async function ProfilePage() {
  const [supabase, { user, profile }] = await Promise.all([
    createClient(),
    getCachedUserProfile(),
  ]);

  if (!user) {
    redirect('/login?next=/profile');
  }

  const googleName = String(
    user.user_metadata?.full_name || user.user_metadata?.name || ''
  ).trim();
  const emailPrefix = String(user.email || '').split('@')[0] || 'Aspirant';
  const fallbackName = googleName || emailPrefix;

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  let syncedProfile = profile ? { ...profile } : null;

  if (!syncedProfile) {
    const created = await safeUpsertProfile(supabase, db, user.id, {
      full_name: fallbackName,
      avatar_url: DEFAULT_AVATAR,
    });
    syncedProfile = created || {
      id: user.id,
      full_name: fallbackName,
      avatar_url: DEFAULT_AVATAR,
    };
  } else {
    const patch = {};
    if (!syncedProfile.full_name && fallbackName) patch.full_name = fallbackName;
    if (!syncedProfile.avatar_url) {
      patch.avatar_url = DEFAULT_AVATAR;
    }

    if (Object.keys(patch).length > 0) {
      const updated = await safeUpsertProfile(supabase, db, user.id, patch);
      syncedProfile = updated
        ? { ...syncedProfile, ...updated }
        : { ...syncedProfile, ...patch };
    }
  }

  const [attempts, boardRows] = await Promise.all([
    safeFetchAttempts(supabase, user.id),
    safeFetchLeaderboard(),
  ]);

  const streakDays = await computeCombinedUserStreak(
    db,
    user.id,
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
        full_name: syncedProfile.full_name || fallbackName,
        avatar_url: resolveAvatarSrc(syncedProfile.avatar_url),
        banner_preset:
          resolveBannerPreset(
            syncedProfile.banner_preset || user.user_metadata?.banner_preset
          )?.key || DEFAULT_BANNER,
        target_exam: syncedProfile.target_exam || 'SSC CGL',
        target_track: syncedProfile.target_track || 'competitive',
        target_categories: Array.isArray(syncedProfile.target_categories)
          ? syncedProfile.target_categories
          : [],
        target_course: syncedProfile.target_course || '',
        target_semester: syncedProfile.target_semester || 1,
        phone: syncedProfile.phone || '',
        preferred_lang:
          syncedProfile.preferred_language || syncedProfile.preferred_lang || 'en',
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
