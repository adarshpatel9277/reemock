import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole, normalizeRole } from '@/lib/rbac';
import AdminBulkImportClient from '@/components/AdminBulkImportClient';

export const dynamic = 'force-dynamic';

export default async function AdminQuestionsImportPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/questions/import');
  if (!isStaffRole(role)) redirect('/dashboard');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const { data: exams } = await db
    .from('exams')
    .select('id, name, slug')
    .order('name', { ascending: true });

  return (
    <AdminBulkImportClient
      exams={exams ?? []}
      userRole={normalizeRole(role)}
    />
  );
}
