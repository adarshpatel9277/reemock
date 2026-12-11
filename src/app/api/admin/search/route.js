import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { isAdminOrOwner } from '@/lib/rbac';

/**
 * Global Admin Search across Exams, Mock Tests, Questions, and Students (#6).
 */
export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const q = String(searchParams.get('q') || '').trim();
    if (q.length < 2) {
      return NextResponse.json({
        exams: [],
        mocks: [],
        questions: [],
        students: [],
      });
    }

    const pattern = `%${q}%`;
    const canSearchUsers = isAdminOrOwner(auth.normalizedRole);

    const [examsRes, mocksRes, questionsRes, studentsRes] =
      await Promise.allSettled([
        auth.db
          .from('exams')
          .select('id, name, slug')
          .ilike('name', pattern)
          .limit(5),
        auth.db
          .from('mock_tests')
          .select('id, title, test_type, exams(name)')
          .ilike('title', pattern)
          .limit(5),
        auth.db
          .from('questions')
          .select('id, section_name, topic, chapter_name, question_en')
          .ilike('question_en', pattern)
          .limit(5),
        canSearchUsers
          ? auth.db
              .from('profiles')
              .select('id, full_name, role, target_exam')
              .ilike('full_name', pattern)
              .limit(5)
          : Promise.resolve({ data: [] }),
      ]);

    return NextResponse.json({
      exams:
        examsRes.status === 'fulfilled' && !examsRes.value?.error
          ? examsRes.value.data ?? []
          : [],
      mocks:
        mocksRes.status === 'fulfilled' && !mocksRes.value?.error
          ? mocksRes.value.data ?? []
          : [],
      questions:
        questionsRes.status === 'fulfilled' && !questionsRes.value?.error
          ? questionsRes.value.data ?? []
          : [],
      students:
        studentsRes.status === 'fulfilled' && !studentsRes.value?.error
          ? studentsRes.value.data ?? []
          : [],
    });
  } catch {
    return NextResponse.json({
      exams: [],
      mocks: [],
      questions: [],
      students: [],
    });
  }
}
