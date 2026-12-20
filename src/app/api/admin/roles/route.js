import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';
import {
  canModifyTargetUser,
  isAdminOrOwner,
  normalizeRole,
} from '@/lib/rbac';
import { logAdminAction } from '@/lib/auditLog';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const ALLOWED_TARGET_ROLES = ['owner', 'admin', 'editor', 'reviewer', 'student'];

async function findAuthUserByEmail(admin, normalizedEmail) {
  let page = 1;
  const perPage = 1000;

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      throw new Error(error.message);
    }
    const users = data?.users ?? [];
    const match = users.find(
      (u) => u.email && u.email.trim().toLowerCase() === normalizedEmail
    );
    if (match) return match;
    if (users.length < perPage) break;
    page += 1;
  }

  return null;
}

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const callerRole = normalizeRole(await getUserRole(supabase, user.id));
    if (!isAdminOrOwner(callerRole)) {
      return safeErrorResponse('Forbidden', 403);
    }

    const limited = checkRateLimit(request, {
      key: 'admin-roles',
      limit: 20,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    if (!hasServiceRoleKey()) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is required to manage user roles.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const nextRole = normalizeRole(body?.role);

    if (!email || !ALLOWED_TARGET_ROLES.includes(nextRole)) {
      return NextResponse.json(
        { error: 'Valid email and role are required.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const targetUser = await findAuthUserByEmail(admin, email);

    if (!targetUser) {
      return NextResponse.json(
        { error: `No registered account found for ${email}.` },
        { status: 404 }
      );
    }

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id, role, full_name')
      .eq('id', targetUser.id)
      .maybeSingle();

    const currentRole = existingProfile?.role || 'student';
    const perm = canModifyTargetUser({
      actorRole: callerRole,
      actorId: user.id,
      targetRole: currentRole,
      targetId: targetUser.id,
      nextRole,
    });

    if (!perm.allowed) {
      return NextResponse.json({ error: perm.reason }, { status: 400 });
    }

    if (existingProfile) {
      const { error: updateErr } = await admin
        .from('profiles')
        .update({ role: nextRole })
        .eq('id', targetUser.id);
      if (updateErr) {
        return safeErrorResponse('Failed to update user role.', 500);
      }
    } else {
      const { error: insertErr } = await admin.from('profiles').insert({
        id: targetUser.id,
        full_name: targetUser.user_metadata?.full_name || null,
        role: nextRole,
      });
      if (insertErr) {
        return safeErrorResponse('Failed to create profile for role update.', 500);
      }
    }

    await logAdminAction(admin, {
      actorId: user.id,
      actorRole: callerRole,
      action: 'role_updated',
      entityType: 'profile',
      entityId: targetUser.id,
      summary: `Changed role of ${email} to ${nextRole}`,
    });

    return NextResponse.json({
      member: {
        id: targetUser.id,
        email: targetUser.email,
        full_name:
          existingProfile?.full_name ||
          targetUser.user_metadata?.full_name ||
          'Team Member',
        role: nextRole,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update role.' },
      { status: 500 }
    );
  }
}
