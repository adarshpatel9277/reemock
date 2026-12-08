import { createClient } from '@/lib/supabase/server';
import AdminTestsClient from '@/components/AdminTestsClient';

export const dynamic = 'force-dynamic';

export default async function AdminTestsPage() {
  const supabase = await createClient();

  const [catRes, examRes, batchRes, testRes] = await Promise.all([
    supabase
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    supabase
      .from('exams')
      .select('id, category_id, name, slug, is_active')
      .order('name', { ascending: true }),
    supabase
      .from('batches')
      .select('id, title, plan_type')
      .order('title', { ascending: true }),
    supabase
      .from('mock_tests')
      .select('id, exam_id, batch_id, title, test_type, duration_minutes, is_free, is_published, exams(name)')
      .order('created_at', { ascending: false }),
  ]);

  return (
    <AdminTestsClient
      initialCategories={catRes.data ?? []}
      initialExams={examRes.data ?? []}
      initialBatches={batchRes.data ?? []}
      initialTests={testRes.data ?? []}
    />
  );
}
