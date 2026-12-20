import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile, error: profileErr } = await admin
      .from('profiles')
      .select('id, trial_used')
      .eq('id', user.id)
      .maybeSingle();

    if (profileErr) {
      return safeErrorResponse('Failed to check trial eligibility.', 500);
    }

    if (profile?.trial_used === true) {
      return safeErrorResponse('Free trial already used.', 400);
    }

    // Atomically claim trial_used=true BEFORE granting enrollment to prevent double-POST races.
    let claimed = false;
    if (profile) {
      const { data: claimRow, error: claimErr } = await admin
        .from('profiles')
        .update({ trial_used: true })
        .eq('id', user.id)
        .eq('trial_used', false)
        .select('id')
        .maybeSingle();
      if (claimErr || !claimRow) {
        return safeErrorResponse('Free trial already used.', 400);
      }
      claimed = true;
    } else {
      const { error: insertErr } = await admin
        .from('profiles')
        .insert({ id: user.id, trial_used: true });
      if (insertErr) {
        return safeErrorResponse('Free trial already used.', 400);
      }
      claimed = true;
    }

    try {
      const passBatch = await ensureAllAccessBatch(admin);
      const expiresAt = await extendUserEnrollmentByHours(
        admin,
        user.id,
        passBatch.id,
        24
      );
      return NextResponse.json(
        {
          activated: true,
          expiresAt,
          message: '24-Hour Free All-Access Pass activated!',
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    } catch {
      if (claimed) {
        await admin
          .from('profiles')
          .update({ trial_used: false })
          .eq('id', user.id);
      }
      return safeErrorResponse('Failed to activate free trial.', 500);
    }
  } catch {
    return safeErrorResponse('Failed to activate free trial.', 500);
  }
}
