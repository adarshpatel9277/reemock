import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminTestsClient from '@/components/AdminTestsClient';

export const dynamic = 'force-dynamic';

export default async function AdminTestsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes, batchRes, testRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select('id, category_id, name, slug, is_active')
      .order('name', { ascending: true }),
    db
      .from('batches')
      .select('id, title, plan_type')
      .order('title', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, cutoff_marks, year, shift, is_free, is_published, is_live, live_starts_at, live_ends_at, is_daily_quiz, exams(name)'
      )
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
