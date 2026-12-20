import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const REWARD_DAYS = 7;

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return safeErrorResponse('Unauthorized', 401);
    }

    const limited = checkRateLimit(request, {
      key: 'referral-claim',
      limit: 10,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    const body = await request.json();
    const normalizedCode = String(body?.refCode || '')
      .trim()
      .toUpperCase();

    if (!normalizedCode) {
      return NextResponse.json(
        { error: 'Please enter a valid referral code.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const [{ data: myProfile }, { data: referrer }] = await Promise.all([
      admin
        .from('profiles')
        .select('id, referred_by')
        .eq('id', user.id)
        .maybeSingle(),
      admin
        .from('profiles')
        .select('id, full_name, referral_code')
        .eq('referral_code', normalizedCode)
        .maybeSingle(),
    ]);

    if (myProfile?.referred_by) {
      return NextResponse.json(
        { error: 'A referral code has already been applied to your account.' },
        { status: 400 }
      );
    }

    if (!referrer) {
      return NextResponse.json(
        { error: 'Invalid referral code.' },
        { status: 404 }
      );
    }

    if (referrer.id === user.id) {
      return NextResponse.json(
        { error: 'You cannot refer yourself.' },
        { status: 400 }
      );
    }

    const { data: existingReferral } = await admin
      .from('referrals')
      .select('id')
      .eq('referred_user_id', user.id)
      .maybeSingle();

    if (existingReferral) {
      return NextResponse.json(
        { error: 'Referral reward has already been claimed.' },
        { status: 400 }
      );
    }

    const { error: profileUpdErr } = await admin.from('profiles').upsert({
      id: user.id,
      referred_by: referrer.id,
    });

    if (profileUpdErr) {
      return safeErrorResponse('Failed to apply referral code.', 500);
    }

    const { error: refInsertErr } = await admin.from('referrals').insert({
      referrer_id: referrer.id,
      referred_user_id: user.id,
      reward_days: REWARD_DAYS,
      status: 'rewarded',
    });

    if (refInsertErr) {
      return safeErrorResponse('Failed to record referral reward.', 500);
    }

    const passBatch = await ensureAllAccessBatch(admin);
    const rewardHours = REWARD_DAYS * 24;

    await Promise.all([
      extendUserEnrollmentByHours(admin, referrer.id, passBatch.id, rewardHours),
      extendUserEnrollmentByHours(admin, user.id, passBatch.id, rewardHours),
    ]);

    return NextResponse.json(
      {
        claimed: true,
        rewardDays: REWARD_DAYS,
        message: `Referral applied! +${REWARD_DAYS} days All-Access Pass unlocked for both you and ${
          referrer.full_name || 'your friend'
        }.`,
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse('Failed to claim referral code.', 500);
  }
}
