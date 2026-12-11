import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createAdminClient,
  getUserRole,
  hasServiceRoleKey,
} from '@/lib/supabase/admin';
import { isAdminOrOwner, isStaffRole, normalizeRole } from '@/lib/rbac';

/**
 * Authenticates an admin or staff API request and returns `{ user, role, normalizedRole, db }`.
 */
export async function requireAdminApi({
  allowTeacher = false,
  allowedRoles = null,
} = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const rawRole = await getUserRole(supabase, user.id);
  const role = rawRole ? String(rawRole).trim().toLowerCase() : null;
  const normRole = normalizeRole(role);

  let permitted = false;
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    permitted =
      allowedRoles.includes(role) || allowedRoles.includes(normRole);
  } else {
    permitted = allowTeacher ? isStaffRole(role) : isAdminOrOwner(role);
  }

  if (!permitted) {
    return {
      error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return {
    user,
    role,
    normalizedRole: normRole,
    db: hasServiceRoleKey() ? createAdminClient() : supabase,
  };
}
