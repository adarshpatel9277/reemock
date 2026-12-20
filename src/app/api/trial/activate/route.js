import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';
import { computeTrialStatus } from '@/lib/pass-access';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

function pickEarliestIso(a, b) {
  const msA = a ? Date.parse(a) : NaN;
  const msB = b ? Date.parse(b) : NaN;
  const validA = Number.isFinite(msA);
  const validB = Number.isFinite(msB);
  if (validA && validB) return new Date(Math.min(msA, msB)).toISOString();
  if (validA) return new Date(msA).toISOString();
  if (validB) return new Date(msB).toISOString();
  return null;
}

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
      .select('id, trial_used, trial_started_at')
      .eq('id', user.id)
      .maybeSingle();

    if (profileErr) {
      return safeErrorResponse('Failed to check trial eligibility.', 500);
    }

    const trialStartIso = pickEarliestIso(
      profile?.trial_started_at,
      user.created_at
    );
    const trialStatus = computeTrialStatus(trialStartIso);
    if (trialStatus.trialExpired || !trialStatus.isTrialActive) {
      return safeErrorResponse(
        'Your one-time 24-hour free trial has already ended.',
        403
      );
    }

    if (profile?.trial_used === true) {
      return safeErrorResponse('Free trial already used.', 400);
    }

    // Atomically claim trial_used=true BEFORE granting enrollment to prevent double-POST races.
    let claimed = false;
    if (profile) {
      const updatePayload = profile.trial_started_at
        ? { trial_used: true }
        : { trial_used: true, trial_started_at: trialStartIso || user.created_at };
      const { data: claimRow, error: claimErr } = await admin
        .from('profiles')
        .update(updatePayload)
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
        .insert({
          id: user.id,
          trial_used: true,
          trial_started_at: trialStartIso || user.created_at,
        });
      if (insertErr) {
        return safeErrorResponse('Free trial already used.', 400);
      }
      claimed = true;
    }

    try {
      const passBatch = await ensureAllAccessBatch(admin);
      const remainingHours = Math.max(1, trialStatus.hoursLeft);
      const expiresAt = await extendUserEnrollmentByHours(
        admin,
        user.id,
        passBatch.id,
        remainingHours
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
