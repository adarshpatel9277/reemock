import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isAdminOrOwner } from '@/lib/rbac';
import {
  buildCompetitiveSlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';
import AdminTestsClient from '@/components/AdminTestsClient';

export const dynamic = 'force-dynamic';

export default async function AdminMocksPage() {
  const [{ role }, supabase] = await Promise.all([
    getCachedUserProfile(),
    createClient(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes, subjRes, batchRes, testRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select('id, category_id, name, slug, is_active, pattern_json')
      .eq('is_active', true)
      .order('name', { ascending: true }),
    db
      .from('exam_subjects')
      .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
      .order('sort_order', { ascending: true }),
    db
      .from('batches')
      .select('id, title, plan_type')
      .order('title', { ascending: true }),
    db
      .from('mock_tests')
      .select('*, exams(name)')
      .is('university_subject_id', null)
      .order('created_at', { ascending: false }),
  ]);

  const rawExams = examRes.data ?? [];
  const rawCategories = (catRes.data ?? []).filter((cat) =>
    rawExams.some((ex) => ex.category_id === cat.id)
  );
  const rawSubjects = subjRes.data ?? [];
  const rawTests = testRes.data ?? [];

  const qCounts = await getQuestionCountsByTestId(
    db,
    rawTests.map((t) => t.id)
  );
  const initialSlotsIndex = buildCompetitiveSlotsIndex(
    rawTests,
    rawSubjects,
    qCounts
  );

  return (
    <AdminTestsClient
      initialCategories={rawCategories}
      initialExams={rawExams}
      initialExamSubjects={rawSubjects}
      initialSlotsIndex={initialSlotsIndex}
      initialBatches={batchRes.data ?? []}
      initialTests={rawTests}
      isAdmin={isAdminOrOwner(role)}
    />
  );
}
