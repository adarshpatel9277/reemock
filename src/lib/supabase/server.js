import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

const PROFILE_SELECT_FULL =
  'role, full_name, avatar_url, target_exam, phone, preferred_lang, referral_code, referred_by, trial_used, created_at';
const PROFILE_SELECT_CORE =
  'role, full_name, preferred_lang, referral_code, referred_by, trial_used, created_at';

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
  const first = await client
    .from('profiles')
    .select(PROFILE_SELECT_FULL)
    .eq('id', userId)
    .maybeSingle();

  if (!first.error) {
    return { data: first.data ?? null, error: null };
  }

  // Fallback to core columns if newer profile columns aren't migrated yet
  const fallback = await client
    .from('profiles')
    .select(PROFILE_SELECT_CORE)
    .eq('id', userId)
    .maybeSingle();

  return {
    data: fallback.data ?? null,
    error: fallback.error ?? null,
  };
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
