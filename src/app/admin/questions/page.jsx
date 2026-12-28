import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole, normalizeRole } from '@/lib/rbac';
import AdminQuestionsBankClient from '@/components/AdminQuestionsBankClient';

export const dynamic = 'force-dynamic';

const ADMIN_QUESTION_COLUMNS =
  'id, test_id, question_order, section_name, chapter_name, topic_name, subject, topic, subtopic, difficulty, status, reviewer_comment, tags, passage_en, passage_hi, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, shortcut_en, shortcut_hi, formula, common_mistake_en, common_mistake_hi, estimated_seconds, image_url, video_solution_url, is_pyq, pyq_year, pyq_stage, pyq_shift, pyq_authenticity, mock_tests(id, title, exam_id)';

const ADMIN_QUESTION_FALLBACK_COLUMNS =
  'id, test_id, question_order, section_name, chapter_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url, mock_tests(id, title, exam_id)';

export default async function AdminQuestionsBankPage({ searchParams }) {
  const [resolvedSearch, { user, role }] = await Promise.all([
    searchParams,
    getCachedUserProfile(),
  ]);

  if (!user) redirect('/login?next=/admin/questions');
  if (!isStaffRole(role)) redirect('/dashboard');

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const initialStatusFilter = String(resolvedSearch?.status || 'all');
  const initialQuery = String(resolvedSearch?.q || '');

  const [examsRes, taxRes, firstPageResInitial, totalMappingsRes] =
    await Promise.all([
      db.from('exams').select('id, name, slug').order('name', { ascending: true }),
      db
        .from('questions')
        .select('section_name, chapter_name')
        .limit(500),
      db
        .from('questions')
        .select(ADMIN_QUESTION_COLUMNS, { count: 'exact' })
        .order('question_order', { ascending: true })
        .range(0, 24),
      db.from('question_exam_map').select('id', { count: 'exact', head: true }),
    ]);

  let firstPageRes = firstPageResInitial;
  if (firstPageRes.error) {
    firstPageRes = await db
      .from('questions')
      .select(ADMIN_QUESTION_FALLBACK_COLUMNS, { count: 'exact' })
      .order('question_order', { ascending: true })
      .range(0, 24);
  }

  const pageRows = firstPageRes.data ?? [];
  const pageIds = pageRows.map((row) => row.id).filter(Boolean);
  const examIdsByQuestion = new Map();

  // Fetch mappings strictly for the 25 visible question IDs instead of scanning 20,000 rows.
  if (pageIds.length > 0) {
    const { data: mapRows } = await db
      .from('question_exam_map')
      .select('question_id, exam_id')
      .in('question_id', pageIds);
    (mapRows ?? []).forEach((m) => {
      if (!m?.question_id || !m?.exam_id) return;
      if (!examIdsByQuestion.has(m.question_id)) {
        examIdsByQuestion.set(m.question_id, new Set());
      }
      examIdsByQuestion.get(m.question_id).add(m.exam_id);
    });
  }

  pageRows.forEach((row) => {
    const legacyExamId = row.mock_tests?.exam_id;
    if (legacyExamId) {
      if (!examIdsByQuestion.has(row.id)) {
        examIdsByQuestion.set(row.id, new Set());
      }
      examIdsByQuestion.get(row.id).add(legacyExamId);
    }
  });

  const subjectsSet = new Set();
  const topicsSet = new Set();
  (taxRes.data ?? []).forEach((row) => {
    if (row.section_name) subjectsSet.add(row.section_name);
    if (row.chapter_name) topicsSet.add(row.chapter_name);
  });

  const initialRows = pageRows.map((row) => ({
    ...row,
    mapped_exam_ids: Array.from(examIdsByQuestion.get(row.id) ?? []),
    subject: row.subject || row.section_name || 'General',
    topic: row.topic || row.chapter_name || '',
    subtopic: row.subtopic || row.topic_name || '',
    status: row.status || 'published',
    difficulty: row.difficulty || 'moderate',
  }));

  const totalCount = firstPageRes.count ?? initialRows.length;

  return (
    <AdminQuestionsBankClient
      exams={examsRes.data ?? []}
      subjects={Array.from(subjectsSet).sort()}
      topics={Array.from(topicsSet).sort()}
      initialData={{
        questions: initialRows,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / 25)),
        totalMappings: totalMappingsRes.count ?? 0,
      }}
      initialStatusFilter={initialStatusFilter}
      initialQuery={initialQuery}
      userRole={normalizeRole(role)}
    />
  );
}
