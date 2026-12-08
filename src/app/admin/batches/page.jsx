import { createClient } from '@/lib/supabase/server';
import AdminBatchesClient from '@/components/AdminBatchesClient';

export const dynamic = 'force-dynamic';

export default async function AdminBatchesPage() {
  const supabase = await createClient();

  const [examsRes, batchesRes] = await Promise.all([
    supabase.from('exams').select('id, name').order('name', { ascending: true }),
    supabase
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
