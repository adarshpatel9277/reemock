import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import {
  ADMIN_USERS_PAGE_SIZE,
  fetchAdminUsersPage,
} from '@/lib/adminUsers';
import { extendUserEnrollmentByHours } from '@/lib/enrollments';
import {
  ALL_ROLES,
  canModifyTargetUser,
  normalizeRole,
} from '@/lib/rbac';
import { runWithColumnFallback } from '@/lib/dbSafe';
import { logAdminAction } from '@/lib/auditLog';
import { checkRateLimit, PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const pageSize = Math.min(
      ADMIN_USERS_PAGE_SIZE,
      Math.max(1, Number(searchParams.get('pageSize') || ADMIN_USERS_PAGE_SIZE))
    );
    const q = String(searchParams.get('q') || '').trim();
    const activity = String(searchParams.get('activity') || 'all');
    const role = String(searchParams.get('role') || 'all');

    const result = await fetchAdminUsersPage(auth.db, {
      page,
      pageSize,
      q,
      activity,
      role,
    });

    return NextResponse.json(result, { headers: PRIVATE_NO_STORE_HEADERS });
  } catch {
    return safeErrorResponse('Failed to load users.', 500);
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const limited = checkRateLimit(request, {
      key: 'admin-users-patch',
      limit: 40,
      windowMs: 60_000,
      userId: auth.user.id,
    });
    if (limited) return limited;

    const body = await request.json();
    const targetUserId = body?.userId;
    const action = body?.action;

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'userId is required.' },
        { status: 400 }
      );
    }

    const { data: existingProfile } = await auth.db
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', targetUserId)
      .maybeSingle();

    const targetCurrentRole = existingProfile?.role || 'student';

    if (action === 'reset_trial') {
      return safeErrorResponse(
        'One-time 24-hour free trials cannot be reset or re-granted.',
        403
      );
    }

    if (action === 'suspend' || action === 'restore') {
      const perm = canModifyTargetUser({
        actorRole: auth.normalizedRole,
        actorId: auth.user.id,
        targetRole: targetCurrentRole,
        targetId: targetUserId,
      });
      if (!perm.allowed) {
        return NextResponse.json({ error: perm.reason }, { status: 400 });
      }
      if (targetUserId === auth.user.id) {
        return NextResponse.json(
          { error: 'You cannot suspend your own account.' },
          { status: 400 }
        );
      }

      const suspending = action === 'suspend';
      const patch = {
        is_suspended: suspending,
        suspended_at: suspending ? new Date().toISOString() : null,
        suspended_reason: suspending
          ? String(body?.reason || 'Suspended by administrator').trim()
          : null,
      };

      const { data, error } = await runWithColumnFallback(patch, (safePatch) =>
        auth.db
          .from('profiles')
          .update(safePatch)
          .eq('id', targetUserId)
          .select('*')
          .single()
      );

      if (error) {
        return safeErrorResponse('Failed to update user status.', 500);
      }

      await logAdminAction(auth.db, {
        actorId: auth.user.id,
        actorRole: auth.normalizedRole,
        action: suspending ? 'user_suspended' : 'user_restored',
        entityType: 'profile',
        entityId: targetUserId,
        summary: `${suspending ? 'Suspended' : 'Restored'} account for ${
          existingProfile?.full_name || targetUserId
        }`,
      });

      revalidatePath('/admin/users');
      return NextResponse.json({ profile: data });
    }

    const nextRole = normalizeRole(body?.role);
    if (!ALL_ROLES.includes(nextRole)) {
      return NextResponse.json(
        {
          error:
            'Role must be owner, admin, editor, reviewer, or student.',
        },
        { status: 400 }
      );
    }

    const perm = canModifyTargetUser({
      actorRole: auth.normalizedRole,
      actorId: auth.user.id,
      targetRole: targetCurrentRole,
      targetId: targetUserId,
      nextRole,
    });
    if (!perm.allowed) {
      return NextResponse.json({ error: perm.reason }, { status: 400 });
    }

    const { data, error } = await auth.db
      .from('profiles')
      .upsert({
        id: targetUserId,
        role: nextRole,
      })
      .select('*')
      .single();

    if (error) {
      return safeErrorResponse('Failed to update user role.', 500);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'role_changed',
      entityType: 'profile',
      entityId: targetUserId,
      summary: `Changed role for ${
        existingProfile?.full_name || targetUserId
      } from ${targetCurrentRole} to ${nextRole}`,
    });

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

    const limited = checkRateLimit(request, {
      key: 'admin-users-patch',
      limit: 40,
      windowMs: 60_000,
      userId: auth.user.id,
    });
    if (limited) return limited;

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

    const days =
      validityDays > 0 ? validityDays : Number(batch.validity_days || 180);
    await extendUserEnrollmentByHours(auth.db, userId, batch.id, days * 24);

    const { data: enrollment } = await auth.db
      .from('user_enrollments')
      .select(
        'id, user_id, batch_id, starts_at, expires_at, batches(id, title, plan_type)'
      )
      .eq('user_id', userId)
      .eq('batch_id', batch.id)
      .maybeSingle();

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'enrollment_granted',
      entityType: 'user_enrollment',
      entityId: enrollment?.id || batch.id,
      summary: `Granted batch "${batch.title}" (${days} days) to user ${userId}`,
    });

    revalidatePath('/admin/users');
    return NextResponse.json({ enrollment }, { status: 201 });
  } catch {
    return safeErrorResponse('Failed to enroll user.', 500);
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: false });
    if (auth.error) return auth.error;

    const limited = checkRateLimit(request, {
      key: 'admin-users-patch',
      limit: 40,
      windowMs: 60_000,
      userId: auth.user.id,
    });
    if (limited) return limited;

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
      return safeErrorResponse('Failed to revoke enrollment.', 500);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'enrollment_revoked',
      entityType: 'user_enrollment',
      entityId: enrollmentId,
      summary: `Revoked enrollment ${enrollmentId}`,
    });

    revalidatePath('/admin/users');
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to revoke enrollment.' },
      { status: 500 }
    );
  }
}
