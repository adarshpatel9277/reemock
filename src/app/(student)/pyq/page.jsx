import { createClient } from '@/lib/supabase/server';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import PyqLibraryClient from '@/components/PyqLibraryClient';

export const dynamic = 'force-dynamic';

export default async function PyqPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  const materials = (materialsRes.data ?? []).map((item) => {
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

  const pyqMocks = (mocksRes.data ?? []).map((test) => ({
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
      exams={examsRes.data ?? []}
      materials={materials}
      pyqMocks={pyqMocks}
    />
  );
}
