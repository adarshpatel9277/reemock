import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminUsersClient from '@/components/AdminUsersClient';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/users');
  }
  if (role !== 'admin') {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [profilesRes, enrollmentsRes, batchesRes] = await Promise.all([
    db
      .from('profiles')
      .select(
        'id, full_name, avatar_url, target_exam, phone, role, trial_used, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(500),
    db
      .from('user_enrollments')
      .select('id, user_id, batch_id, starts_at, expires_at, batches(id, title, plan_type)')
      .order('expires_at', { ascending: false }),
    db
      .from('batches')
      .select('id, title, plan_type, validity_days')
      .order('plan_type', { ascending: false }),
  ]);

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
  (enrollmentsRes.data ?? []).forEach((e) => {
    if (!enrollmentsByUser[e.user_id]) {
      enrollmentsByUser[e.user_id] = [];
    }
    enrollmentsByUser[e.user_id].push(e);
  });

  const mergedIds = new Set([
    ...(profilesRes.data ?? []).map((p) => p.id),
    ...Object.keys(authUsersMap),
  ]);
  const profileById = Object.fromEntries(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );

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
      role: (p?.role || 'student').toLowerCase(),
      trial_used: Boolean(p?.trial_used),
      created_at: p?.created_at || authUser?.created_at || null,
      enrollments: enrollmentsByUser[uid] ?? [],
    };
  });

  return (
    <AdminUsersClient
      initialUsers={users}
      batches={batchesRes.data ?? []}
      currentUserId={user.id}
    />
  );
}
