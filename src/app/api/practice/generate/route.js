import { NextResponse } from 'next/server';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments } from '@/lib/access';

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const examId = body?.examId || 'all';
    const section = body?.section || 'all';
    const chapter = body?.chapter || 'all';
    const requestedCount = Math.min(50, Math.max(1, Number(body?.count) || 10));

    const [supabase, user] = await Promise.all([
      createClient(),
      getCachedUser(),
    ]);

    const enrollments = user ? await getActiveEnrollments(supabase, user.id) : [];
    const hasAllAccess = enrollments.some(
      (item) => item.batches?.plan_type === 'all_access_pass'
    );
    const activeBatchIds = new Set(enrollments.map((item) => item.batch_id));

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    let testsQuery = db
      .from('mock_tests')
      .select('id, exam_id, batch_id, is_free, exams(name)')
      .eq('is_published', true);

    if (examId && examId !== 'all') {
      testsQuery = testsQuery.eq('exam_id', examId);
    }

    const { data: candidateTests, error: testsErr } = await testsQuery;
    if (testsErr) {
      return NextResponse.json({ error: testsErr.message }, { status: 500 });
    }

    const accessibleTests = (candidateTests ?? []).filter((t) => {
      if (t.is_free) return true;
      if (!user) return false;
      if (hasAllAccess) return true;
      return Boolean(t.batch_id && activeBatchIds.has(t.batch_id));
    });

    if (accessibleTests.length === 0) {
      return NextResponse.json({
        questions: [],
        availableCount: 0,
        returnedCount: 0,
        message:
          'No accessible published mock tests matched your selected exam. Try All Exams or unlock batches.',
      });
    }

    const testIds = accessibleTests.map((t) => t.id);
    const examNameByTestId = Object.fromEntries(
      accessibleTests.map((t) => [t.id, t.exams?.name || 'Exam'])
    );

    let qQuery = db
      .from('questions')
      .select(
        'id, test_id, section_name, chapter_name, topic_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, video_solution_url'
      )
      .in('test_id', testIds);

    if (section && section !== 'all') {
      qQuery = qQuery.eq('section_name', section);
    }
    if (chapter && chapter !== 'all') {
      qQuery = qQuery.eq('chapter_name', chapter);
    }

    const { data: rows, error: qErr } = await qQuery;
    if (qErr) {
      return NextResponse.json({ error: qErr.message }, { status: 500 });
    }

    const pool = (rows ?? []).map((row) => ({
      ...row,
      exam_name: examNameByTestId[row.test_id] || 'Exam',
    }));
    const availableCount = pool.length;
    const selected = shuffleArray(pool).slice(0, requestedCount);

    return NextResponse.json({
      questions: selected,
      availableCount,
      returnedCount: selected.length,
      message:
        availableCount === 0
          ? 'No questions found matching this Exam, Section, and Chapter combination.'
          : availableCount < requestedCount
            ? `Found ${availableCount} matching questions (requested ${requestedCount}). Loaded all ${availableCount} for practice.`
            : `Loaded ${selected.length} practice questions.`,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to generate custom practice set.' },
      { status: 500 }
    );
  }
}
