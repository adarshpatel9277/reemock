import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ensureAllAccessBatch,
  extendUserEnrollmentByHours,
} from '@/lib/enrollments';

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
      return NextResponse.json(
        { error: profileErr.message || 'Failed to check trial eligibility' },
        { status: 500 }
      );
    }

    if (profile?.trial_used === true) {
      return NextResponse.json(
        { error: 'Free trial already used' },
        { status: 400 }
      );
    }

    const passBatch = await ensureAllAccessBatch(admin);
    const expiresAt = await extendUserEnrollmentByHours(
      admin,
      user.id,
      passBatch.id,
      24
    );

    const { error: updateErr } = await admin.from('profiles').upsert({
      id: user.id,
      trial_used: true,
    });

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || 'Failed to mark trial as used' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      activated: true,
      expiresAt,
      message: '24-Hour Free All-Access Pass activated!',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to activate free trial' },
      { status: 500 }
    );
  }
}
