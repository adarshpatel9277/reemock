import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole, normalizeRole } from '@/lib/rbac';
import {
  buildCompetitiveSlotsIndex,
  getQuestionCountsByTestId,
} from '@/lib/catalogData';
import AdminBulkImportClient from '@/components/AdminBulkImportClient';

export const dynamic = 'force-dynamic';

export default async function AdminQuestionsImportPage() {
  const { user, role } = await getCachedUserProfile();
  if (!user) redirect('/login?next=/admin/questions/import');
  if (!isStaffRole(role)) redirect('/dashboard');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [catRes, examRes, subjRes, testRes] = await Promise.all([
    db
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true }),
    db
      .from('exams')
      .select('id, category_id, name, slug, is_active, pattern_json')
      .order('name', { ascending: true }),
    db
      .from('exam_subjects')
      .select('id, exam_id, name, slug, question_count, max_marks, sort_order')
      .order('sort_order', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, exam_id, exam_subject_id, slot_number, title, test_type, subject_name, duration_minutes, positive_marks, negative_marks, is_free, is_published, created_at, exams(name)'
      )
      .is('university_subject_id', null)
      .order('slot_number', { ascending: true })
      .limit(1000),
  ]);

  const rawCategories = catRes.data ?? [];
  const rawExams = examRes.data ?? [];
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
    <AdminBulkImportClient
      initialCategories={rawCategories}
      initialExams={rawExams}
      initialExamSubjects={rawSubjects}
      initialSlotsIndex={initialSlotsIndex}
      userRole={normalizeRole(role)}
    />
  );
}
