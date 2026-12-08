import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminBatchesClient from '@/components/AdminBatchesClient';

export const dynamic = 'force-dynamic';

export default async function AdminBatchesPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, batchesRes, couponsRes] = await Promise.all([
    db.from('exams').select('id, name').order('name', { ascending: true }),
    db
      .from('batches')
      .select('*, exams(name)')
      .order('created_at', { ascending: false }),
    db
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminBatchesClient
      exams={examsRes.data ?? []}
      initialBatches={batchesRes.data ?? []}
      initialCoupons={couponsRes.data ?? []}
    />
  );
}
