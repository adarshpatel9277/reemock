import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { extendUserEnrollmentByHours } from '@/lib/enrollments';

const VALID_ROLES = ['student', 'teacher', 'admin'];

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();
    const targetUserId = body?.userId;
    const action = body?.action;

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'userId is required.' },
        { status: 400 }
      );
    }

    if (action === 'reset_trial') {
      const { error } = await auth.db
        .from('profiles')
        .update({ trial_used: false })
        .eq('id', targetUserId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ trial_used: false });
    }

    const nextRole = String(body?.role || '')
      .trim()
      .toLowerCase();

    if (!VALID_ROLES.includes(nextRole)) {
      return NextResponse.json(
        { error: 'Role must be student, teacher, or admin.' },
        { status: 400 }
      );
    }

    if (targetUserId === auth.user.id && nextRole !== 'admin') {
      return NextResponse.json(
        { error: 'You cannot downgrade your own admin account.' },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from('profiles')
      .upsert({
        id: targetUserId,
        role: nextRole,
      })
      .select('id, full_name, role, target_exam, trial_used')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath('/admin/users');
    return NextResponse.json({ profile: data });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update user.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const body = await request.json();
    const userId = body?.userId;
    const batchId = body?.batchId;
    const validityDays = Number(body?.validityDays || 0);

    if (!userId || !batchId) {
      return NextResponse.json(
        { error: 'userId and batchId are required.' },
        { status: 400 }
      );
    }

    const { data: batch, error: batchErr } = await auth.db
      .from('batches')
      .select('id, title, plan_type, validity_days')
      .eq('id', batchId)
      .maybeSingle();

    if (batchErr || !batch) {
      return NextResponse.json(
        { error: batchErr?.message || 'Selected batch not found.' },
        { status: 404 }
      );
    }

    const days = validityDays > 0 ? validityDays : Number(batch.validity_days || 180);
    await extendUserEnrollmentByHours(auth.db, userId, batch.id, days * 24);

    const { data: enrollment } = await auth.db
      .from('user_enrollments')
      .select('id, user_id, batch_id, starts_at, expires_at, batches(id, title, plan_type)')
      .eq('user_id', userId)
      .eq('batch_id', batch.id)
      .maybeSingle();

    revalidatePath('/admin/users');
    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to enroll user.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    let enrollmentId = searchParams.get('enrollmentId');
    if (!enrollmentId) {
      try {
        const body = await request.json();
        enrollmentId = body?.enrollmentId;
      } catch {
        enrollmentId = null;
      }
    }

    if (!enrollmentId) {
      return NextResponse.json(
        { error: 'enrollmentId is required.' },
        { status: 400 }
      );
    }

    const { error } = await auth.db
      .from('user_enrollments')
      .delete()
      .eq('id', enrollmentId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath('/admin/users');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to revoke enrollment.' },
      { status: 500 }
    );
  }
}
