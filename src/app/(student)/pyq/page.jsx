import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { getSiteSettings } from '@/lib/siteSettings';
import { withTimeout } from '@/lib/async';
import PyqLibraryClient from '@/components/PyqLibraryClient';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';

export const dynamic = 'force-dynamic';

export default async function PyqPage() {
  const [settings, supabase, user] = await Promise.all([
    getSiteSettings(),
    createClient(),
    getCachedUser(),
  ]);

  if (settings.feature_flags?.pyq_library_enabled === false) {
    return <FeatureDisabledNotice title="PYQ & Study Library" />;
  }

  const [enrollmentsSettled, examsSettled, materialsSettled, testsSettled] =
    await Promise.allSettled([
      getActiveEnrollments(supabase, user?.id),
      withTimeout(
        supabase
          .from('exams')
          .select('id, name, slug')
          .eq('is_active', true)
          .order('name', { ascending: true }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        supabase
          .from('pyq_materials')
          .select(
            'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, is_free, exams(name)'
          )
          .order('year', { ascending: false }),
        8000,
        { data: [], error: null }
      ),
      withTimeout(
        supabase
          .from('mock_tests')
          .select(
            'id, exam_id, batch_id, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
          )
          .eq('is_published', true)
          .order('created_at', { ascending: false }),
        8000,
        { data: [], error: null }
      ),
    ]);

  const activeEnrollments =
    enrollmentsSettled.status === 'fulfilled' &&
    Array.isArray(enrollmentsSettled.value)
      ? enrollmentsSettled.value
      : [];
  const examsRes =
    examsSettled.status === 'fulfilled'
      ? examsSettled.value
      : { data: [], error: null };
  const materialsRes =
    materialsSettled.status === 'fulfilled'
      ? materialsSettled.value
      : { data: [], error: null };
  const testsRes =
    testsSettled.status === 'fulfilled'
      ? testsSettled.value
      : { data: [], error: null };

  let examsData = examsRes?.data ?? [];
  let materialsData = materialsRes?.data ?? [];
  let testsData = testsRes?.data ?? [];

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  if (
    fallback &&
    (examsRes?.error || materialsRes?.error || testsRes?.error)
  ) {
    const [e2, m2, t2] = await Promise.allSettled([
      examsRes?.error
        ? withTimeout(
            fallback
              .from('exams')
              .select('id, name, slug')
              .eq('is_active', true)
              .order('name', { ascending: true }),
            6000,
            examsRes
          )
        : Promise.resolve(examsRes),
      materialsRes?.error
        ? withTimeout(
            fallback
              .from('pyq_materials')
              .select(
                'id, exam_id, batch_id, title, year, shift, subject, chapter_name, material_type, is_free, exams(name)'
              )
              .order('year', { ascending: false }),
            6000,
            materialsRes
          )
        : Promise.resolve(materialsRes),
      testsRes?.error
        ? withTimeout(
            fallback
              .from('mock_tests')
              .select(
                'id, exam_id, batch_id, title, test_type, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
              )
              .eq('is_published', true)
              .order('created_at', { ascending: false }),
            6000,
            testsRes
          )
        : Promise.resolve(testsRes),
    ]);
    examsData =
      e2.status === 'fulfilled' ? e2.value?.data ?? examsData : examsData;
    materialsData =
      m2.status === 'fulfilled'
        ? m2.value?.data ?? materialsData
        : materialsData;
    testsData =
      t2.status === 'fulfilled' ? t2.value?.data ?? testsData : testsData;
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
    const qRes = await withTimeout(
      qClient
        .from('questions')
        .select(
          'id, test_id, section_name, chapter_name, topic_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
        )
        .in('test_id', unlockedIds)
        .order('question_order', { ascending: true })
        .limit(200),
      6000,
      { data: [] }
    );

    practiceQuestions = (qRes?.data ?? []).map((q) => {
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
