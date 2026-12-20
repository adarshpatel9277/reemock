import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { computeIstPracticeStreak, toIstDateKey } from '@/lib/analytics';

const PROFILE_SELECT_FULL =
  'id, role, full_name, avatar_url, target_exam, phone, preferred_lang, preferred_language, onboarding_completed, target_track, target_categories, target_course, target_semester, referral_code, referred_by, trial_used, trial_started_at, trial_banner_dismissed, created_at';
const PROFILE_SELECT_CORE =
  'id, role, full_name, preferred_lang, created_at';

export const createClient = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component where cookies are read-only
          }
        },
      },
    }
  );
});

export const getCachedUser = cache(async () => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return data?.user ?? null;
  } catch {
    return null;
  }
});

async function fetchProfileSafely(client, userId) {
  try {
    const first = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!first.error) {
      return { data: first.data ?? null, error: null };
    }
  } catch {
    // Fall back below
  }

  try {
    const second = await client
      .from('profiles')
      .select(PROFILE_SELECT_FULL)
      .eq('id', userId)
      .maybeSingle();

    if (!second.error) {
      return { data: second.data ?? null, error: null };
    }
  } catch {
    // Fall back below
  }

  try {
    const fallback = await client
      .from('profiles')
      .select(PROFILE_SELECT_CORE)
      .eq('id', userId)
      .maybeSingle();

    return {
      data: fallback.data ?? null,
      error: fallback.error ?? null,
    };
  } catch (err) {
    return {
      data: null,
      error: { message: err?.message || 'Profile fetch failed' },
    };
  }
}

export const getCachedUserProfile = cache(async () => {
  const user = await getCachedUser();
  if (!user) {
    return { user: null, profile: null, role: null, queryError: null };
  }

  let profile = null;
  let queryError = null;

  try {
    const supabase = await createClient();
    const { data: userProfile, error: userProfileErr } =
      await fetchProfileSafely(supabase, user.id);

    profile = userProfile ?? null;
    if (userProfileErr) {
      queryError = userProfileErr.message;
    }
  } catch (err) {
    queryError = err.message;
  }

  if ((!profile || !profile.role || queryError) && hasServiceRoleKey()) {
    try {
      const admin = createAdminClient();
      const { data: adminProfile, error: adminErr } =
        await fetchProfileSafely(admin, user.id);

      if (adminProfile) {
        profile = adminProfile;
        queryError = null;
      } else if (adminErr) {
        queryError = queryError
          ? `${queryError} | Admin fallback: ${adminErr.message}`
          : adminErr.message;
      }
    } catch (err) {
      queryError = queryError
        ? `${queryError} | Admin fallback: ${err.message}`
        : err.message;
    }
  }

  const role = profile?.role
    ? String(profile.role).trim().toLowerCase()
    : null;

  return { user, profile, role, queryError };
});

export const getCachedUserStreak = cache(async () => {
  const user = await getCachedUser();
  if (!user) {
    return { streakDays: 0, completedToday: false };
  }

  try {
    const supabase = await createClient();
    const rescueDb = hasServiceRoleKey() ? createAdminClient() : supabase;

    const [attemptsSettled, rescuesSettled] = await Promise.allSettled([
      supabase
        .from('test_attempts')
        .select('submitted_at')
        .eq('user_id', user.id)
        .eq('status', 'submitted')
        .not('submitted_at', 'is', null)
        .order('submitted_at', { ascending: false })
        .limit(60),
      rescueDb
        .from('memory_rescues')
        .select('last_reviewed_at')
        .eq('user_id', user.id)
        .not('last_reviewed_at', 'is', null)
        .order('last_reviewed_at', { ascending: false })
        .limit(60),
    ]);

    const attemptDates =
      attemptsSettled.status === 'fulfilled' &&
      !attemptsSettled.value?.error &&
      Array.isArray(attemptsSettled.value?.data)
        ? attemptsSettled.value.data.map((row) => row.submitted_at).filter(Boolean)
        : [];

    const rescueDates =
      rescuesSettled.status === 'fulfilled' &&
      !rescuesSettled.value?.error &&
      Array.isArray(rescuesSettled.value?.data)
        ? rescuesSettled.value.data
            .map((row) => row.last_reviewed_at)
            .filter(Boolean)
        : [];

    const timestamps = [...attemptDates, ...rescueDates];
    const streakDays = computeIstPracticeStreak(timestamps);
    const todayKey = toIstDateKey(new Date());
    const completedToday = timestamps.some((ts) => toIstDateKey(ts) === todayKey);
    return { streakDays, completedToday };
  } catch {
    return { streakDays: 0, completedToday: false };
  }
});
