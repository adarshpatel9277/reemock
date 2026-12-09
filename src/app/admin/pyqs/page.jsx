import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminPyqClient from '@/components/AdminPyqClient';

export const dynamic = 'force-dynamic';

export default async function AdminPyqsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, batchesRes, materialsRes] = await Promise.all([
    db.from('exams').select('id, name').order('name', { ascending: true }),
    db
      .from('batches')
      .select('id, title')
      .order('title', { ascending: true }),
    db
      .from('pyq_materials')
      .select(
        'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, created_at, exams(name)'
      )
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
