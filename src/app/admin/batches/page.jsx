import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import AdminBatchesClient from '@/components/AdminBatchesClient';

export const dynamic = 'force-dynamic';

export default async function AdminBatchesPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/batches');
  }
  if (!isAdminOrOwner(role)) {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, batchesRes] = await Promise.all([
    db.from('exams').select('id, name').order('name', { ascending: true }),
    db
      .from('batches')
      .select('*, exams(name)')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminBatchesClient
      exams={examsRes.data ?? []}
      initialBatches={batchesRes.data ?? []}
    />
  );
}
