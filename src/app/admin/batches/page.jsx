import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminBatchesClient from '@/components/AdminBatchesClient';

export const dynamic = 'force-dynamic';

export default async function AdminBatchesPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) {
    redirect('/login?next=/admin/batches');
  }
  if (role !== 'admin') {
    redirect('/admin');
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, batchesRes] = await Promise.all([
    db.from('exams').select('id, name').order('name', { ascending: true }),
    db
      .from('batches')
      .select(
        'id, exam_id, title, slug, plan_type, description, price_inr, validity_days, is_published, created_at, exams(name)'
      )
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminBatchesClient
      exams={examsRes.data ?? []}
      initialBatches={batchesRes.data ?? []}
    />
  );
}
