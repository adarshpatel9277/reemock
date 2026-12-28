import { hasServiceRoleKey } from '@/lib/supabase/admin';
import { normalizeRole } from '@/lib/rbac';
import { resolveAvatarSrc } from '@/lib/avatarPresets';

export const ADMIN_USERS_PAGE_SIZE = 25;

export async function fetchAdminUsersPage(
  db,
  {
    page = 1,
    pageSize = ADMIN_USERS_PAGE_SIZE,
    q = '',
    activity = 'all',
    role = 'all',
  } = {}
) {
  const safeSize = Math.min(25, Math.max(1, Number(pageSize) || ADMIN_USERS_PAGE_SIZE));
  const safePage = Math.max(1, Number(page) || 1);
  const trimmedQ = String(q || '').trim();
  const from = (safePage - 1) * safeSize;
  const to = from + safeSize - 1;

  // Map auth emails once via a single Auth API call (avoids N+1 getUserById calls).
  const emailById = {};
  const matchingEmailIds = [];
  if (hasServiceRoleKey()) {
    try {
      const { data: usersPage } = await db.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const qLower = trimmedQ.toLowerCase();
      (usersPage?.users ?? []).forEach((u) => {
        const email = u.email || '';
        emailById[u.id] = email;
        if (qLower && email.toLowerCase().includes(qLower)) {
          matchingEmailIds.push(u.id);
        }
      });
    } catch {
      // Ignore auth listing errors
    }
  }

  let profileQuery = db
    .from('profiles')
    .select(
      'id, full_name, avatar_url, target_exam, phone, role, is_suspended, suspended_reason, trial_used, created_at',
      { count: 'exact' }
    );

  if (activity === 'active') {
    profileQuery = profileQuery.or('is_suspended.is.null,is_suspended.eq.false');
  } else if (activity === 'suspended') {
    profileQuery = profileQuery.eq('is_suspended', true);
  } else if (activity === 'staff') {
    profileQuery = profileQuery.in('role', ['owner', 'admin', 'editor', 'reviewer', 'teacher']);
  }

  if (role && role !== 'all') {
    profileQuery = profileQuery.eq('role', role);
  }

  if (trimmedQ) {
    const safePattern = trimmedQ.replace(/[(),]/g, ' ');
    const parts = [
      `full_name.ilike.%${safePattern}%`,
      `target_exam.ilike.%${safePattern}%`,
      `phone.ilike.%${safePattern}%`,
    ];
    if (matchingEmailIds.length > 0) {
      parts.push(`id.in.(${matchingEmailIds.slice(0, 50).join(',')})`);
    }
    profileQuery = profileQuery.or(parts.join(','));
  }

  const profilesRes = await profileQuery
    .order('created_at', { ascending: false })
    .range(from, to);

  const profileRows = !profilesRes.error ? profilesRes.data ?? [] : [];
  const totalCount = !profilesRes.error
    ? Number(profilesRes.count ?? profileRows.length)
    : 0;
  const pageIds = profileRows.map((p) => p.id).filter(Boolean);

  let enrollmentRows = [];
  if (pageIds.length > 0) {
    const { data: enRows } = await db
      .from('user_enrollments')
      .select(
        'id, user_id, batch_id, starts_at, expires_at, batches(id, title, plan_type)'
      )
      .in('user_id', pageIds)
      .order('expires_at', { ascending: false });
    enrollmentRows = enRows ?? [];
  }

  const enrollmentsByUser = {};
  enrollmentRows.forEach((e) => {
    if (!enrollmentsByUser[e.user_id]) {
      enrollmentsByUser[e.user_id] = [];
    }
    enrollmentsByUser[e.user_id].push(e);
  });

  const users = profileRows.map((p) => ({
    id: p.id,
    email: emailById[p.id] || '',
    full_name: p.full_name || 'Aspirant',
    avatar_url: resolveAvatarSrc(p.avatar_url),
    target_exam: p.target_exam || '',
    phone: p.phone || '',
    role: normalizeRole(p.role || 'student'),
    is_suspended: Boolean(p.is_suspended),
    suspended_reason: p.suspended_reason || '',
    trial_used: Boolean(p.trial_used),
    created_at: p.created_at || null,
    enrollments: enrollmentsByUser[p.id] ?? [],
  }));

  return {
    users,
    totalCount,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
  };
}
