import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import PyqLibraryClient from '@/components/PyqLibraryClient';

export const dynamic = 'force-dynamic';

export default async function PyqPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  const [activeEnrollments, examsRes, materialsRes, mocksRes] =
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
          'id, exam_id, batch_id, title, year, shift, subject, pdf_url, is_free, exams(name)'
        )
        .order('year', { ascending: false }),
      supabase
        .from('mock_tests')
        .select(
          'id, exam_id, batch_id, title, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
        )
        .eq('test_type', 'pyq_mock')
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ]);

  let examsData = examsRes.data ?? [];
  let materialsData = materialsRes.data ?? [];
  let mocksData = mocksRes.data ?? [];

  const fallback = hasServiceRoleKey() ? createAdminClient() : null;
  if (
    fallback &&
    (examsRes.error || materialsRes.error || mocksRes.error)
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
              'id, exam_id, batch_id, title, year, shift, subject, pdf_url, is_free, exams(name)'
            )
            .order('year', { ascending: false })
        : Promise.resolve(materialsRes),
      mocksRes.error
        ? fallback
            .from('mock_tests')
            .select(
              'id, exam_id, batch_id, title, year, shift, duration_minutes, positive_marks, negative_marks, is_free, exams(name)'
            )
            .eq('test_type', 'pyq_mock')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
        : Promise.resolve(mocksRes),
    ]);
    examsData = e2.data ?? [];
    materialsData = m2.data ?? [];
    mocksData = t2.data ?? [];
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
      is_free: item.is_free,
      unlocked,
      pdf_url: unlocked ? item.pdf_url : null,
    };
  });

  const pyqMocks = mocksData.map((test) => ({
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

  return (
    <PyqLibraryClient
      exams={examsData}
      materials={materials}
      pyqMocks={pyqMocks}
    />
  );
}
