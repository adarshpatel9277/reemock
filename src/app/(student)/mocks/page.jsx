import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { withTimeout } from '@/lib/async';
import MocksCatalogClient from '@/components/MocksCatalogClient';

export const dynamic = 'force-dynamic';

const TEST_SELECT =
  'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, is_published, created_at, exams(id, name, slug, category_id, exam_categories(id, name, slug))';

export default async function MocksPage({ searchParams }) {
  const [supabase, user, resolvedSearch] = await Promise.all([
    createClient(),
    getCachedUser(),
    searchParams,
  ]);
  const initialQuery = resolvedSearch?.q ? String(resolvedSearch.q).trim() : '';

  const [enrollmentsSettled, categoriesSettled, examsSettled, testsSettled] =
    await Promise.allSettled([
      getActiveEnrollments(supabase, user?.id),
      withTimeout(
        supabase
          .from('exam_categories')
          .select('id, name, slug, display_order')
          .order('display_order', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        supabase
          .from('exams')
          .select('id, category_id, name, slug')
          .eq('is_active', true)
          .order('name', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        supabase
          .from('mock_tests')
          .select(`${TEST_SELECT}, questions(count), mock_test_questions(count)`)
          .eq('is_published', true)
          .is('university_subject_id', null)
          .order('created_at', { ascending: false }),
        8000,
        { data: [], error: { message: 'Timed out loading mock tests.' } }
      ),
    ]);

  const activeEnrollments =
    enrollmentsSettled.status === 'fulfilled' &&
    Array.isArray(enrollmentsSettled.value)
      ? enrollmentsSettled.value
      : [];
  const categoriesRes =
    categoriesSettled.status === 'fulfilled'
      ? categoriesSettled.value
      : { data: [], error: null };
  const examsRes =
    examsSettled.status === 'fulfilled'
      ? examsSettled.value
      : { data: [], error: null };
  const testsRes =
    testsSettled.status === 'fulfilled'
      ? testsSettled.value
      : { data: [], error: null };

  const fallbackClient = hasServiceRoleKey() ? createAdminClient() : null;

  let rawTests = testsRes.data ?? [];
  let testsError = testsRes.error?.message ?? null;
  let categories = categoriesRes.data ?? [];
  let exams = examsRes.data ?? [];

  if (
    fallbackClient &&
    (testsRes.error || categoriesRes.error || examsRes.error)
  ) {
    const [tRetry, cRetry, eRetry] = await Promise.all([
      testsRes.error
        ? fallbackClient
            .from('mock_tests')
            .select(`${TEST_SELECT}, questions(count), mock_test_questions(count)`)
            .eq('is_published', true)
            .is('university_subject_id', null)
            .order('created_at', { ascending: false })
        : Promise.resolve(testsRes),
      categoriesRes.error
        ? fallbackClient
            .from('exam_categories')
            .select('id, name, slug, display_order')
            .order('display_order', { ascending: true })
        : Promise.resolve(categoriesRes),
      examsRes.error
        ? fallbackClient
            .from('exams')
            .select('id, category_id, name, slug')
            .eq('is_active', true)
            .order('name', { ascending: true })
        : Promise.resolve(examsRes),
    ]);
    rawTests = tRetry.data ?? [];
    testsError = tRetry.error?.message ?? null;
    categories = cRetry.data ?? [];
    exams = eRetry.data ?? [];
  }

  // Fallback without embedded count if relationship count errored
  if (testsError) {
    const readClient = fallbackClient ?? supabase;
    const plainRes = await readClient
      .from('mock_tests')
      .select(TEST_SELECT)
      .eq('is_published', true)
      .is('university_subject_id', null)
      .order('created_at', { ascending: false });

    if (!plainRes.error) {
      rawTests = plainRes.data ?? [];
      testsError = null;
      const [counts, linkedCounts] = await Promise.all([
        Promise.all(
          rawTests.map((t) =>
            readClient
              .from('questions')
              .select('id', { count: 'exact', head: true })
              .eq('test_id', t.id)
          )
        ),
        Promise.all(
          rawTests.map((t) =>
            readClient
              .from('mock_test_questions')
              .select('question_id', { count: 'exact', head: true })
              .eq('test_id', t.id)
          )
        ),
      ]);
      rawTests = rawTests.map((t, i) => ({
        ...t,
        questions: [{ count: counts[i]?.count ?? 0 }],
        mock_test_questions: [{ count: linkedCounts[i]?.count ?? 0 }],
      }));
    }
  }

  const enrichedTests = rawTests.map((test) => ({
    id: test.id,
    exam_id: test.exam_id,
    batch_id: test.batch_id,
    title: test.title,
    test_type: test.test_type,
    duration_minutes: test.duration_minutes,
    positive_marks: test.positive_marks,
    negative_marks: test.negative_marks,
    year: test.year,
    shift: test.shift,
    is_free: test.is_free,
    examName: test.exams?.name ?? '',
    categoryId: test.exams?.category_id ?? test.exams?.exam_categories?.id ?? null,
    categoryName: test.exams?.exam_categories?.name ?? '',
    questionCount: Math.max(
      Array.isArray(test.questions) ? Number(test.questions[0]?.count ?? 0) : 0,
      Array.isArray(test.mock_test_questions)
        ? Number(test.mock_test_questions[0]?.count ?? 0)
        : 0
    ),
    unlocked: hasContentAccess(activeEnrollments, {
      is_free: test.is_free,
      batch_id: test.batch_id,
    }),
  }));

  const inProgressSettled = user
    ? await withTimeout(
        supabase
          .from('test_attempts')
          .select('id, test_id, started_at, mock_tests(id, title)')
          .eq('user_id', user.id)
          .eq('status', 'in_progress')
          .order('started_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        5000,
        { data: null }
      )
    : { data: null };
  const serverInProgress = inProgressSettled?.data ?? null;

  return (
    <MocksCatalogClient
      categories={categories}
      exams={exams}
      tests={enrichedTests}
      initialQuery={initialQuery}
      queryError={testsError}
      serverInProgress={serverInProgress}
    />
  );
}
