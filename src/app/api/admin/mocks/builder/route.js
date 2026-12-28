import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { runWithColumnFallback } from '@/lib/dbSafe';
import { buildQuestionExamLookup } from '@/lib/questionSharing';
import { logAdminAction } from '@/lib/auditLog';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * GET /api/admin/mocks/builder: Query Question Bank via `question_exam_map` (#17)
 * for Auto-Pick count preview or Manual Pick list (#12).
 */
export async function GET(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const examId = searchParams.get('examId') || 'all';
    const subject = searchParams.get('subject') || 'all';
    const topic = searchParams.get('topic') || 'all';
    const difficulty = searchParams.get('difficulty') || 'all';
    const q = String(searchParams.get('q') || '').trim();
    const limit = Math.min(200, Math.max(10, Number(searchParams.get('limit') || 60)));

    const lookup = await buildQuestionExamLookup(auth.db);

    let examQuestionIds = null;
    if (examId && examId !== 'all') {
      examQuestionIds = Array.from(lookup.questionIdsByExam.get(examId) ?? []);
      if (examQuestionIds.length === 0) {
        return NextResponse.json({ questions: [], availableCount: 0 });
      }
    }

    let query = auth.db
      .from('questions')
      .select(
        'id, section_name, chapter_name, question_en, options_en, difficulty, status',
        { count: 'exact' }
      )
      .neq('status', 'archived');

    if (examQuestionIds) {
      query = query.in('id', examQuestionIds.slice(0, 500));
    }
    if (subject && subject !== 'all') {
      query = query.eq('section_name', subject);
    }
    if (topic && topic !== 'all') {
      query = query.eq('chapter_name', topic);
    }
    if (difficulty && difficulty !== 'all') {
      query = query.eq('difficulty', difficulty);
    }
    if (q) {
      query = query.ilike('question_en', `%${q}%`);
    }

    let res = await query.limit(limit);
    if (res.error) {
      // Fallback if status/difficulty columns aren't migrated yet
      let basic = auth.db
        .from('questions')
        .select('id, section_name, chapter_name, question_en, options_en', {
          count: 'exact',
        });
      if (examQuestionIds) basic = basic.in('id', examQuestionIds.slice(0, 500));
      if (subject && subject !== 'all') basic = basic.eq('section_name', subject);
      if (topic && topic !== 'all') basic = basic.eq('chapter_name', topic);
      if (q) basic = basic.ilike('question_en', `%${q}%`);
      res = await basic.limit(limit);
    }

    if (res.error) {
      return NextResponse.json({ error: res.error.message }, { status: 500 });
    }

    const rows = (res.data ?? []).map((item) => ({
      ...item,
      mapped_exam_ids: Array.from(lookup.examIdsByQuestion.get(item.id) ?? []),
    }));

    return NextResponse.json({
      questions: rows,
      availableCount: res.count ?? rows.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to inspect question pool.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/mocks/builder: Creates mock test + links shared Bank questions via `mock_test_questions` (#12, #17).
 */
export async function POST(request) {
  try {
    const auth = await requireAdminApi({ allowTeacher: true });
    if (auth.error) return auth.error;

    const body = await request.json();
    const basics = body?.basics || {};
    const rules = body?.rules || {};
    let questionIds = Array.isArray(body?.questionIds) ? body.questionIds : [];

    // Support server-side Auto-Pick if pickMode === 'auto'
    if (body?.pickMode === 'auto' && body?.autoFilter) {
      const f = body.autoFilter;
      const lookup = await buildQuestionExamLookup(auth.db);
      let poolIds = null;
      if (f.examId && f.examId !== 'all') {
        poolIds = Array.from(lookup.questionIdsByExam.get(f.examId) ?? []);
        if (poolIds.length === 0) {
          return NextResponse.json(
            { error: 'Zero questions found mapped to selected exam filter.' },
            { status: 400 }
          );
        }
      }
      let q = auth.db.from('questions').select('id').limit(500);
      if (poolIds) q = q.in('id', poolIds.slice(0, 500));
      if (f.subject && f.subject !== 'all') q = q.eq('section_name', f.subject);
      if (f.topic && f.topic !== 'all') q = q.eq('chapter_name', f.topic);
      if (f.difficulty && f.difficulty !== 'all')
        q = q.eq('difficulty', f.difficulty);
      const { data: poolRows } = await q;
      const count = Math.max(1, Number(f.count || 20));
      questionIds = shuffleArray((poolRows ?? []).map((r) => r.id)).slice(
        0,
        count
      );
    }

    questionIds = Array.from(new Set(questionIds.filter(Boolean)));
    if (questionIds.length === 0) {
      return NextResponse.json(
        { error: 'Please pick or auto-generate at least 1 question.' },
        { status: 400 }
      );
    }

    const title = String(basics.title || '').trim();
    if (!title) {
      return NextResponse.json(
        { error: 'Mock test title is required.' },
        { status: 400 }
      );
    }

    const testPayload = {
      exam_id: basics.exam_id || null,
      batch_id: basics.batch_id || null,
      title,
      test_type: basics.test_type || 'full_mock',
      subject_name: basics.subject_name || null,
      topic_name: basics.topic_name || null,
      duration_minutes: Math.max(1, Number(basics.duration_minutes) || 60),
      total_marks: basics.total_marks ? Number(basics.total_marks) : null,
      positive_marks: Number(basics.positive_marks) || 1,
      negative_marks: Number(basics.negative_marks) || 0,
      cutoff_marks:
        basics.cutoff_marks !== '' && basics.cutoff_marks !== null
          ? Number(basics.cutoff_marks)
          : null,
      is_free: basics.is_free !== false,
      is_published: basics.is_published !== false,
      is_live: basics.test_type === 'live',
      is_daily_quiz: basics.test_type === 'daily_quiz',
      sectional_timing_enabled: Boolean(rules.sectional_timing_enabled),
      sectional_locking_enabled: Boolean(rules.sectional_locking_enabled),
      section_durations: rules.section_durations || {},
      shuffle_questions: Boolean(rules.shuffle_questions),
      shuffle_options: Boolean(rules.shuffle_options),
    };

    const { data: createdTest, error: testErr } = await runWithColumnFallback(
      testPayload,
      (safePayload) =>
        auth.db.from('mock_tests').insert(safePayload).select('*').single()
    );

    if (testErr || !createdTest) {
      return NextResponse.json(
        { error: testErr?.message || 'Could not create mock test.' },
        { status: 500 }
      );
    }

    // Link shared questions cleanly without duplicating `public.questions` (#17)
    const linkRows = questionIds.map((qId, idx) => ({
      test_id: createdTest.id,
      question_id: qId,
      question_order: idx + 1,
    }));

    const linkRes = await auth.db.from('mock_test_questions').insert(linkRows);
    if (linkRes.error) {
      // Fallback: if migration hasn't created mock_test_questions yet, copy-link test_id ONLY on unattached questions
      await auth.db
        .from('questions')
        .update({ test_id: createdTest.id })
        .in('id', questionIds)
        .is('test_id', null);
    }

    await logAdminAction(auth.db, {
      actorId: auth.user.id,
      actorRole: auth.normalizedRole,
      action: 'mock_built_wizard',
      entityType: 'mock_test',
      entityId: createdTest.id,
      summary: `Built mock test "${createdTest.title}" with ${questionIds.length} shared question(s)`,
    });

    revalidateTag('mock-tests', { expire: 0 });
    revalidatePath('/');
    revalidatePath('/mocks');
    revalidatePath('/tests/sectional');
    revalidatePath('/tests/topic-wise');
    revalidatePath('/admin/mocks');

    return NextResponse.json(
      {
        test: createdTest,
        questionCount: questionIds.length,
        testUrl: `/test/${createdTest.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Smart Mock Builder failed.' },
      { status: 500 }
    );
  }
}
