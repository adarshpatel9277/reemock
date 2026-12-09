import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export function hasServiceRoleKey() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes('your-project-ref') &&
      !key.includes('your-supabase-service-role-key')
  );
}

export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export function isStaffRole(role) {
  const normalized = role ? String(role).trim().toLowerCase() : '';
  return normalized === 'admin' || normalized === 'teacher';
}

export async function getUserRole(supabase, userId) {
  if (!userId) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data?.role) {
      return String(data.role).trim().toLowerCase();
    }
  } catch {
    // Fall back to service-role lookup below if configured
  }

  if (!hasServiceRoleKey()) {
    return null;
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data?.role) {
      return String(data.role).trim().toLowerCase();
    }
  } catch {
    return null;
  }

  return null;
}
