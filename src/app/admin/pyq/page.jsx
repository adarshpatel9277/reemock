import { createClient } from '@/lib/supabase/server';
import AdminPyqClient from '@/components/AdminPyqClient';

export const dynamic = 'force-dynamic';

export default async function AdminPyqPage() {
  const supabase = await createClient();

  const [examsRes, batchesRes, materialsRes] = await Promise.all([
    supabase.from('exams').select('id, name').order('name', { ascending: true }),
    supabase
      .from('batches')
      .select('id, title')
      .order('title', { ascending: true }),
    supabase
      .from('pyq_materials')
      .select('*, exams(name)')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminPyqClient
      exams={examsRes.data ?? []}
      batches={batchesRes.data ?? []}
      initialMaterials={materialsRes.data ?? []}
    />
  );
}
