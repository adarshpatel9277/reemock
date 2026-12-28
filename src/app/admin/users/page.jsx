import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner, normalizeRole } from '@/lib/rbac';
import AdminUsersClient from '@/components/AdminUsersClient';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/users');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [profilesRes, enrollmentsRes, batchesRes, attemptsRes, reportsRes] =
    await Promise.allSettled([
      db
        .from('profiles')
        .select(
          'id, full_name, avatar_url, target_exam, phone, role, is_suspended, suspended_reason, trial_used, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(1000),
      db
        .from('user_enrollments')
        .select(
          'id, user_id, batch_id, starts_at, expires_at, batches(id, title, plan_type)'
        )
        .order('expires_at', { ascending: false })
        .limit(1000),
      db
        .from('batches')
        .select('id, title, plan_type, validity_days')
        .order('plan_type', { ascending: false }),
      db.from('test_attempts').select('user_id').limit(1000),
      db.from('question_reports').select('user_id').limit(1000),
    ]);

  const profileRows =
    profilesRes.status === 'fulfilled' ? profilesRes.value?.data ?? [] : [];
  const enrollmentRows =
    enrollmentsRes.status === 'fulfilled'
      ? enrollmentsRes.value?.data ?? []
      : [];
  const batchesRows =
    batchesRes.status === 'fulfilled' ? batchesRes.value?.data ?? [] : [];
  const attemptRows =
    attemptsRes.status === 'fulfilled' ? attemptsRes.value?.data ?? [] : [];
  const reportRows =
    reportsRes.status === 'fulfilled' ? reportsRes.value?.data ?? [] : [];

  const attemptCountByUser = {};
  attemptRows.forEach((a) => {
    if (a.user_id) {
      attemptCountByUser[a.user_id] = (attemptCountByUser[a.user_id] || 0) + 1;
    }
  });

  const reportCountByUser = {};
  reportRows.forEach((r) => {
    if (r.user_id) {
      reportCountByUser[r.user_id] = (reportCountByUser[r.user_id] || 0) + 1;
    }
  });

  const emailById = {};
  const authUsersMap = {};
  if (hasServiceRoleKey()) {
    try {
      const { data: usersPage } = await db.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      (usersPage?.users ?? []).forEach((u) => {
        emailById[u.id] = u.email || '';
        authUsersMap[u.id] = u;
      });
    } catch {
      // Ignore auth listUsers error
    }
  }

  const enrollmentsByUser = {};
  enrollmentRows.forEach((e) => {
    if (!enrollmentsByUser[e.user_id]) {
      enrollmentsByUser[e.user_id] = [];
    }
    enrollmentsByUser[e.user_id].push(e);
  });

  const mergedIds = new Set([
    ...profileRows.map((p) => p.id),
    ...Object.keys(authUsersMap),
  ]);
  const profileById = Object.fromEntries(profileRows.map((p) => [p.id, p]));

  const users = Array.from(mergedIds).map((uid) => {
    const p = profileById[uid];
    const authUser = authUsersMap[uid];
    return {
      id: uid,
      email: emailById[uid] || '',
      full_name:
        p?.full_name ||
        authUser?.user_metadata?.full_name ||
        authUser?.user_metadata?.name ||
        'Aspirant',
      avatar_url:
        p?.avatar_url || authUser?.user_metadata?.avatar_url || null,
      target_exam: p?.target_exam || '',
      phone: p?.phone || '',
      role: normalizeRole(p?.role || 'student'),
      is_suspended: Boolean(p?.is_suspended),
      suspended_reason: p?.suspended_reason || '',
      trial_used: Boolean(p?.trial_used),
      created_at: p?.created_at || authUser?.created_at || null,
      enrollments: enrollmentsByUser[uid] ?? [],
      attemptsCount: attemptCountByUser[uid] || 0,
      reportsCount: reportCountByUser[uid] || 0,
    };
  });

  return (
    <AdminUsersClient
      initialUsers={users}
      batches={batchesRows}
      currentUserId={user.id}
      currentUserRole={normalizeRole(role)}
    />
  );
}
