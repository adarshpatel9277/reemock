import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';

const ALLOWED_TARGET_ROLES = ['teacher', 'student'];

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

    const callerRole = await getUserRole(supabase, user.id);
    if (callerRole !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!hasServiceRoleKey()) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is required to manage user roles.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const nextRole = String(body?.role || '').trim().toLowerCase();

    if (!email || !ALLOWED_TARGET_ROLES.includes(nextRole)) {
      return NextResponse.json(
        { error: 'Valid email and role (teacher or student) are required.' },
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

    if (targetUser.id === user.id) {
      return NextResponse.json(
        { error: 'You cannot change your own admin role.' },
        { status: 400 }
      );
    }

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id, role, full_name')
      .eq('id', targetUser.id)
      .maybeSingle();

    const currentRole = existingProfile?.role
      ? String(existingProfile.role).trim().toLowerCase()
      : 'student';

    if (currentRole === 'admin') {
      return NextResponse.json(
        { error: 'Full admin accounts cannot be downgraded from this panel.' },
        { status: 400 }
      );
    }

    if (existingProfile) {
      const { error: updateErr } = await admin
        .from('profiles')
        .update({ role: nextRole })
        .eq('id', targetUser.id);
      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 500 });
      }
    } else {
      const { error: insertErr } = await admin.from('profiles').insert({
        id: targetUser.id,
        full_name: targetUser.user_metadata?.full_name || null,
        role: nextRole,
      });
      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }
    }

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
