import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import MocksCatalogClient from '@/components/MocksCatalogClient';

export const dynamic = 'force-dynamic';

export default async function MocksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [activeEnrollments, categoriesRes, examsRes, testsRes] =
    await Promise.all([
      getActiveEnrollments(supabase, user?.id),
      supabase
        .from('exam_categories')
        .select('id, name, slug, display_order')
        .order('display_order', { ascending: true }),
      supabase
        .from('exams')
        .select('id, category_id, name, slug')
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('mock_tests')
        .select(
          'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, is_published, created_at, exams(id, name, slug, category_id, exam_categories(id, name, slug))'
        )
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ]);

  const fallbackClient = hasServiceRoleKey() ? createAdminClient() : null;

  let rawTests = testsRes.data ?? [];
  let testsError = testsRes.error?.message ?? null;

  if (testsRes.error && fallbackClient) {
    const retry = await fallbackClient
      .from('mock_tests')
      .select(
        'id, exam_id, batch_id, title, test_type, duration_minutes, positive_marks, negative_marks, year, shift, is_free, is_published, created_at, exams(id, name, slug, category_id, exam_categories(id, name, slug))'
      )
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    rawTests = retry.data ?? [];
    testsError = retry.error?.message ?? null;
  }

  let categories = categoriesRes.data ?? [];
  if (categoriesRes.error && fallbackClient) {
    const retry = await fallbackClient
      .from('exam_categories')
      .select('id, name, slug, display_order')
      .order('display_order', { ascending: true });
    categories = retry.data ?? [];
  }

  let exams = examsRes.data ?? [];
  if (examsRes.error && fallbackClient) {
    const retry = await fallbackClient
      .from('exams')
      .select('id, category_id, name, slug')
      .eq('is_active', true)
      .order('name', { ascending: true });
    exams = retry.data ?? [];
  }

  const countClient = fallbackClient ?? supabase;
  const questionCounts = await Promise.all(
    rawTests.map((t) =>
      countClient
        .from('questions')
        .select('*', { count: 'exact', head: true })
        .eq('test_id', t.id)
    )
  );

  const enrichedTests = rawTests.map((test, idx) => ({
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
    questionCount: questionCounts[idx]?.count ?? 0,
    unlocked: hasContentAccess(activeEnrollments, {
      is_free: test.is_free,
      batch_id: test.batch_id,
    }),
  }));

  return (
    <MocksCatalogClient
      categories={categories}
      exams={exams}
      tests={enrichedTests}
      queryError={testsError}
    />
  );
}
