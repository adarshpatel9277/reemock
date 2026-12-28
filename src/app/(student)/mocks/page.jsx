import { createClient, getCachedUser } from '@/lib/supabase/server';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import {
  getCachedMockTestsByFilter,
  getExamCategories,
  getExams,
} from '@/lib/cachedData';
import { withTimeout } from '@/lib/async';
import MocksCatalogClient from '@/components/MocksCatalogClient';

export const revalidate = 3600;

export default async function MocksPage({ searchParams }) {
  const [supabase, user, resolvedSearch] = await Promise.all([
    createClient(),
    getCachedUser(),
    searchParams,
  ]);
  const initialQuery = resolvedSearch?.q ? String(resolvedSearch.q).trim() : '';

  const [activeEnrollments, categories, exams, rawTests, inProgressSettled] =
    await Promise.all([
      user ? getActiveEnrollments(supabase, user.id) : Promise.resolve([]),
      getExamCategories(),
      getExams(),
      getCachedMockTestsByFilter({
        isUniversity: false,
        includeQuestionCount: true,
        includeExamMeta: true,
        limit: 200,
      }),
      user
        ? withTimeout(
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
        : Promise.resolve({ data: null }),
    ]);

  const enrichedTests = (rawTests ?? []).map((test) => ({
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

  const serverInProgress = inProgressSettled?.data ?? null;

  return (
    <MocksCatalogClient
      categories={categories}
      exams={exams}
      tests={enrichedTests}
      initialQuery={initialQuery}
      queryError={null}
      serverInProgress={serverInProgress}
    />
  );
}
