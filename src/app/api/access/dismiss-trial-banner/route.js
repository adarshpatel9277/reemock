import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const limited = checkRateLimit(request, {
      key: 'dismiss-trial-banner',
      limit: 20,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const { error } = await db
      .from('profiles')
      .upsert(
        { id: user.id, trial_banner_dismissed: true },
        { onConflict: 'id' }
      );

    if (error) {
      return safeErrorResponse('Could not dismiss trial banner.', 500);
    }

    revalidatePath('/dashboard');
    revalidatePath('/batches');

    return NextResponse.json(
      { ok: true, trialBannerDismissed: true },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse('Could not dismiss trial banner.', 500);
  }
}
