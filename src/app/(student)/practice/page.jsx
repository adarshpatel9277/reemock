import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments } from '@/lib/access';
import { getCachedMockTestsByFilter, getExams } from '@/lib/cachedData';
import { buildQuestionExamLookup, fetchAllPaginated } from '@/lib/questionSharing';
import { withTimeout } from '@/lib/async';
import CustomPracticeClient from '@/components/CustomPracticeClient';

export const dynamic = 'force-dynamic';

export default async function PracticePage({ searchParams }) {
  const [resolvedSearch, supabase, user] = await Promise.all([
    searchParams,
    createClient(),
    getCachedUser(),
  ]);
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const enrollments = user ? await getActiveEnrollments(supabase, user.id) : [];
  const hasAllAccess = enrollments.some(
    (item) => item.batches?.plan_type === 'all_access_pass'
  );
  const activeBatchIds = new Set(enrollments.map((item) => item.batch_id));

  const [exams, tests, lookup] = await Promise.all([
    getExams(),
    getCachedMockTestsByFilter({ limit: 250 }),
    buildQuestionExamLookup(db).catch(() => ({ examIdsByQuestion: new Map() })),
  ]);

  const qLookup = lookup || { examIdsByQuestion: new Map() };

  const accessibleTests = tests.filter((t) => {
    if (t.is_free) return true;
    if (!user) return false;
    if (hasAllAccess) return true;
    return Boolean(t.batch_id && activeBatchIds.has(t.batch_id));
  });
  const accessibleTestIds = new Set(accessibleTests.map((t) => t.id));

  let questionMeta = [];
  const metaRes = await withTimeout(
    fetchAllPaginated((from, to) =>
      db.from('questions').select('id, test_id, section_name, chapter_name').range(from, to)
    ),
    6000,
    { data: [] }
  );

  (metaRes?.data ?? []).forEach((row) => {
    if (row.test_id && !accessibleTestIds.has(row.test_id)) return;
    const mappedExams = Array.from(qLookup.examIdsByQuestion.get(row.id) ?? []);
    questionMeta.push({
      id: row.id,
      examIds: mappedExams,
      section: row.section_name || 'General',
      chapter: row.chapter_name || '',
    });
  });

  const initialFilters = {
    examId: resolvedSearch?.exam ? String(resolvedSearch.exam) : 'all',
    section: resolvedSearch?.section ? String(resolvedSearch.section) : 'all',
    chapter: resolvedSearch?.chapter ? String(resolvedSearch.chapter) : 'all',
    difficulty: resolvedSearch?.difficulty
      ? String(resolvedSearch.difficulty)
      : 'all',
    pool: resolvedSearch?.pool ? String(resolvedSearch.pool) : 'all',
    count: resolvedSearch?.count ? Number(resolvedSearch.count) || 10 : 10,
  };

  return (
    <CustomPracticeClient
      exams={exams}
      questionMeta={questionMeta}
      isLoggedIn={Boolean(user)}
      initialFilters={initialFilters}
    />
  );
}
