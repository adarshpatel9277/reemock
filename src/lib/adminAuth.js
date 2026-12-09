import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
  isStaffRole,
} from '@/lib/supabase/admin';

/**
 * Authenticates an admin or staff API request and returns `{ user, role, db }`.
 */
export async function requireAdminApi({ allowTeacher = false } = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const role = await getUserRole(supabase, user.id);
  const permitted = allowTeacher ? isStaffRole(role) : role === 'admin';
  if (!permitted) {
    return {
      error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return {
    user,
    role,
    db: hasServiceRoleKey() ? createAdminClient() : supabase,
  };
}
