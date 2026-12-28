import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner, normalizeRole } from '@/lib/rbac';
import {
  ADMIN_USERS_PAGE_SIZE,
  fetchAdminUsersPage,
} from '@/lib/adminUsers';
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

  const [usersPage, batchesRes] = await Promise.all([
    fetchAdminUsersPage(db, {
      page: 1,
      pageSize: ADMIN_USERS_PAGE_SIZE,
      q: '',
      activity: 'all',
      role: 'all',
    }),
    db
      .from('batches')
      .select('id, title, plan_type, validity_days')
      .order('plan_type', { ascending: false }),
  ]);

  return (
    <AdminUsersClient
      initialUsers={usersPage.users}
      initialTotalCount={usersPage.totalCount}
      initialTotalPages={usersPage.totalPages}
      batches={batchesRes.data ?? []}
      currentUserId={user.id}
      currentUserRole={normalizeRole(role)}
    />
  );
}
