import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserAccessState } from '@/lib/server-access';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const state = user
    ? await getUserAccessState(supabase, user)
    : {
        authenticated: false,
        isTrialActive: false,
        trialExpired: false,
        trialBannerDismissed: false,
        hoursLeft: 0,
        minutesLeft: 0,
        label: '',
        activePassKeys: [],
      };

  return NextResponse.json(state, {
    headers: {
      'Cache-Control': 'no-store, private',
    },
  });
}
