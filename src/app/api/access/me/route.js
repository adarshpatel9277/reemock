import { NextResponse } from 'next/server';
import {
  createClient,
  getCachedUserProfile,
  getCachedUserStreak,
} from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getUserAccessState } from '@/lib/server-access';
import { withTimeout } from '@/lib/async';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createClient();
  const { user, profile, role } = await getCachedUserProfile();

  if (!user) {
    return NextResponse.json(
      {
        authenticated: false,
        isTrialActive: false,
        trialExpired: false,
        trialBannerDismissed: false,
        hoursLeft: 0,
        minutesLeft: 0,
        label: '',
        activePassKeys: [],
        profile: null,
        streak: { streakDays: 0, completedToday: false },
        memoryRescueDueCount: 0,
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    );
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;
  const nowIso = new Date().toISOString();

  // Reuse already-fetched profile/role and run a single head:true due count instead of 4 redundant queries.
  const [accessState, streak, dueRes] = await Promise.all([
    getUserAccessState(supabase, user, {
      existingProfile: profile,
      existingRole: role,
    }),
    getCachedUserStreak(),
    withTimeout(
      db
        .from('memory_rescues')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_mastered', false)
        .lte('next_review_at', nowIso),
      4000,
      { count: 0 }
    ),
  ]);

  const minimalProfile = {
    id: user.id,
    role: role || null,
    full_name:
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      '',
    avatar_url:
      profile?.avatar_url ||
      user.user_metadata?.avatar_url ||
      user.user_metadata?.picture ||
      '',
    target_exam: profile?.target_exam || '',
    preferred_lang:
      profile?.preferred_language || profile?.preferred_lang || 'en',
    onboarding_completed: profile?.onboarding_completed,
    referred_by: Boolean(profile?.referred_by),
    trial_banner_dismissed: Boolean(profile?.trial_banner_dismissed),
  };

  return NextResponse.json(
    {
      ...accessState,
      user: {
        id: user.id,
        email: user.email || '',
      },
      profile: minimalProfile,
      streak,
      memoryRescueDueCount: Number(dueRes?.count ?? 0),
    },
    {
      headers: {
        'Cache-Control': 'no-store, private',
      },
    }
  );
}
