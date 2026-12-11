import { redirect } from 'next/navigation';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { isStaffRole, normalizeRole } from '@/lib/rbac';
import { buildQuestionExamLookup } from '@/lib/questionSharing';
import AdminQuestionsBankClient from '@/components/AdminQuestionsBankClient';

export const dynamic = 'force-dynamic';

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

  const [examsRes, taxRes, firstPageRes, lookup] = await Promise.all([
    db.from('exams').select('id, name, slug').order('name', { ascending: true }),
    db
      .from('questions')
      .select('section_name, chapter_name')
      .limit(2000),
    db
      .from('questions')
      .select('*, mock_tests(id, title, exam_id)', { count: 'exact' })
      .order('question_order', { ascending: true })
      .range(0, 24),
    buildQuestionExamLookup(db),
  ]);

  const subjectsSet = new Set();
  const topicsSet = new Set();
  (taxRes.data ?? []).forEach((row) => {
    if (row.section_name) subjectsSet.add(row.section_name);
    if (row.chapter_name) topicsSet.add(row.chapter_name);
  });

  const initialRows = (firstPageRes.data ?? []).map((row) => ({
    ...row,
    mapped_exam_ids: Array.from(lookup.examIdsByQuestion.get(row.id) ?? []),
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
        totalMappings: lookup.totalMappings,
      }}
      initialStatusFilter={initialStatusFilter}
      initialQuery={initialQuery}
      userRole={normalizeRole(role)}
    />
  );
}
