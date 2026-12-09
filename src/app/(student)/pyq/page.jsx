import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { getSiteSettings } from '@/lib/siteSettings';
import PyqLibraryClient from '@/components/PyqLibraryClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';

export const dynamic = 'force-dynamic';

export default async function PyqPage() {
  const settings = await getSiteSettings();
  if (settings.feature_flags?.pyq_library_enabled === false) {
    return <FeatureDisabledNotice title="PYQ & Study Library" />;
  }

  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  const [activeEnrollments, examsRes, materialsRes, testsRes] =
    await Promise.all([
      getActiveEnrollments(supabase, user?.id),
      supabase
        .from('exams')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('name', { ascending: true }),
      supabase
        .from('pyq_materials')
        .select(
          'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, exams(name)'
        )
        .order('year', { ascending: false }),
      supabase
        .from('mock_tests')
        .select(
          'id, exam_id, batch_id, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
        )
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ]);

  let examsData = examsRes.data ?? [];
  let materialsData = materialsRes.data ?? [];
  let testsData = testsRes.data ?? [];

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  if (
    fallback &&
    (examsRes.error || materialsRes.error || testsRes.error)
  ) {
    const [e2, m2, t2] = await Promise.all([
      examsRes.error
        ? fallback
            .from('exams')
            .select('id, name, slug')
            .eq('is_active', true)
            .order('name', { ascending: true })
        : Promise.resolve(examsRes),
      materialsRes.error
        ? fallback
            .from('pyq_materials')
            .select(
              'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, pdf_url, is_free, exams(name)'
            )
            .order('year', { ascending: false })
        : Promise.resolve(materialsRes),
      testsRes.error
        ? fallback
            .from('mock_tests')
            .select(
              'id, exam_id, batch_id, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
            )
            .eq('is_published', true)
            .order('created_at', { ascending: false })
        : Promise.resolve(testsRes),
    ]);
    examsData = e2.data ?? [];
    materialsData = m2.data ?? [];
    testsData = t2.data ?? [];
  }

  const materials = materialsData.map((item) => {
    const unlocked = hasContentAccess(activeEnrollments, {
      is_free: item.is_free,
      batch_id: item.batch_id,
    });
    return {
      id: item.id,
      exam_id: item.exam_id,
      examName: item.exams?.name ?? '',
      title: item.title,
      year: item.year,
      shift: item.shift,
      subject: item.subject,
      chapter_name: item.chapter_name ?? '',
      material_type: item.material_type || 'pyq',
      is_free: item.is_free,
      unlocked,
    };
  });

  const pyqMocks = testsData
    .filter((t) => t.test_type === 'pyq_mock')
    .map((test) => ({
      id: test.id,
      exam_id: test.exam_id,
      examName: test.exams?.name ?? '',
      title: test.title,
      year: test.year,
      shift: test.shift,
      duration_minutes: test.duration_minutes,
      positive_marks: test.positive_marks,
      negative_marks: test.negative_marks,
      is_free: test.is_free,
      unlocked: hasContentAccess(activeEnrollments, {
        is_free: test.is_free,
        batch_id: test.batch_id,
      }),
    }));

  // Load Chapter-Wise Practice questions strictly from tests the user has access to
  const unlockedTestsById = new Map();
  testsData.forEach((t) => {
    if (
      hasContentAccess(activeEnrollments, {
        is_free: t.is_free,
        batch_id: t.batch_id,
      })
    ) {
      unlockedTestsById.set(t.id, t);
    }
  });

  let practiceQuestions = [];
  const unlockedIds = Array.from(unlockedTestsById.keys());
  if (unlockedIds.length > 0) {
    const qClient = fallback ?? supabase;
    const { data: qRows } = await qClient
      .from('questions')
      .select(
        'id, test_id, section_name, chapter_name, topic_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
      )
      .in('test_id', unlockedIds)
      .order('question_order', { ascending: true })
      .limit(300);

    practiceQuestions = (qRows ?? []).map((q) => {
      const parent = unlockedTestsById.get(q.test_id);
      return {
        ...q,
        exam_id: parent?.exam_id ?? null,
        examName: parent?.exams?.name ?? '',
        testTitle: parent?.title ?? '',
      };
    });
  }

  return (
    <PyqLibraryClient
      exams={examsData}
      materials={materials}
      pyqMocks={pyqMocks}
      practiceQuestions={practiceQuestions}
    />
  );
}
