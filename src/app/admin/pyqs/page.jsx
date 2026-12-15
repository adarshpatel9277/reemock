import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import AdminPyqClient from '@/components/AdminPyqClient';

export const dynamic = 'force-dynamic';

export default async function AdminPyqsPage() {
  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [examsRes, testsRes] = await Promise.all([
    db.from('exams').select('id, name').order('name', { ascending: true }),
    db
      .from('mock_tests')
      .select(
        'id, exam_id, university_subject_id, title, test_type, year, shift, duration_minutes, is_free, is_published, exams(name), mock_test_questions(count)'
      )
      .order('year', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(400),
  ]);

  const allTests = (testsRes.data ?? []).map((t) => ({
    ...t,
    questionCount: Array.isArray(t.mock_test_questions)
      ? Number(t.mock_test_questions[0]?.count ?? 0)
      : 0,
  }));

  const pyqPapers = allTests.filter((t) => t.test_type === 'pyq_mock');
  const untaggedTests = allTests.filter((t) => t.test_type !== 'pyq_mock');

  return (
    <AdminPyqClient
      exams={examsRes.data ?? []}
      initialPapers={pyqPapers}
      candidateTests={untaggedTests}
    />
  );
}
