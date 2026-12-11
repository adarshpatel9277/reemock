import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments } from '@/lib/access';
import { withTimeout } from '@/lib/async';
import CustomPracticeClient from '@/components/CustomPracticeClient';

export const dynamic = 'force-dynamic';

export default async function PracticeBuilderPage() {
  const [supabase, user] = await Promise.all([createClient(), getCachedUser()]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const enrollments = user ? await getActiveEnrollments(supabase, user.id) : [];
  const hasAllAccess = enrollments.some(
    (item) => item.batches?.plan_type === 'all_access_pass'
  );
  const activeBatchIds = new Set(enrollments.map((item) => item.batch_id));

  const [examsRes, testsRes] = await Promise.allSettled([
    withTimeout(
      db
        .from('exams')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('name', { ascending: true }),
      6000,
      { data: [] }
    ),
    withTimeout(
      db
        .from('mock_tests')
        .select('id, exam_id, batch_id, is_free')
        .eq('is_published', true),
      6000,
      { data: [] }
    ),
  ]);

  const exams =
    examsRes.status === 'fulfilled' ? examsRes.value?.data ?? [] : [];
  const tests =
    testsRes.status === 'fulfilled' ? testsRes.value?.data ?? [] : [];

  const accessibleTests = tests.filter((t) => {
    if (t.is_free) return true;
    if (!user) return false;
    if (hasAllAccess) return true;
    return Boolean(t.batch_id && activeBatchIds.has(t.batch_id));
  });

  const testExamById = Object.fromEntries(
    accessibleTests.map((t) => [t.id, t.exam_id])
  );
  const accessibleTestIds = accessibleTests.map((t) => t.id);

  let questionMeta = [];
  if (accessibleTestIds.length > 0) {
    const metaRes = await withTimeout(
      db
        .from('questions')
        .select('test_id, section_name, chapter_name')
        .in('test_id', accessibleTestIds)
        .limit(2000),
      6000,
      { data: [] }
    );
    questionMeta = (metaRes?.data ?? []).map((row) => ({
      examId: testExamById[row.test_id] || '',
      section: row.section_name || 'General',
      chapter: row.chapter_name || '',
    }));
  }

  return (
    <CustomPracticeClient
      exams={exams}
      questionMeta={questionMeta}
      isLoggedIn={Boolean(user)}
    />
  );
}
