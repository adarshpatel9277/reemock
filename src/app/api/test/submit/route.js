import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import { fetchQuestionsForTest } from '@/lib/questionSharing';
import { enqueueWrongQuestionsForUser } from '@/lib/memoryRescue';

export async function POST(request) {
  try {
    const [supabase, body] = await Promise.all([
      createClient(),
      request.json().catch(() => null),
    ]);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { testId, startedAt, timeSpentSeconds, answers } = body ?? {};
    if (!testId || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'Invalid submission payload' },
        { status: 400 }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    // Fetch suspension status, test rules, answer key, and user enrollments in parallel
    const [profileRes, testRes, questions, activeEnrollments] =
      await Promise.all([
        db
          .from('profiles')
          .select('is_suspended')
          .eq('id', user.id)
          .maybeSingle(),
        db
          .from('mock_tests')
          .select(
            'id, is_free, batch_id, is_published, positive_marks, negative_marks'
          )
          .eq('id', testId)
          .maybeSingle(),
        fetchQuestionsForTest(db, testId, 'id, correct_option, question_order'),
        getActiveEnrollments(supabase, user.id),
      ]);

    if (profileRes.data?.is_suspended) {
      return NextResponse.json(
        { error: 'Account suspended. Contact support for help.' },
        { status: 403 }
      );
    }

    const test = testRes.data;
    if (testRes.error || !test || !test.is_published) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const allowed = hasContentAccess(activeEnrollments, {
      is_free: test.is_free,
      batch_id: test.batch_id,
    });

    if (!allowed) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    if (!Array.isArray(questions)) {
      return NextResponse.json(
        { error: 'Failed to load test answer key' },
        { status: 500 }
      );
    }

    const answerByQuestionId = new Map();
    answers.forEach((ans) => {
      if (ans?.question_id) {
        answerByQuestionId.set(ans.question_id, ans);
      }
    });

    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    const wrongQuestionIds = [];

    const positiveMarks = Number(test.positive_marks ?? 1);
    const negativeMarks = Number(test.negative_marks ?? 0);

    const answerRows = questions.map((q) => {
      const submitted = answerByQuestionId.get(q.id);
      const selected =
        submitted?.selected_option !== null &&
        submitted?.selected_option !== undefined
          ? Number(submitted.selected_option)
          : null;

      if (selected === null || Number.isNaN(selected)) {
        unattemptedCount += 1;
      } else if (selected === q.correct_option) {
        correctCount += 1;
      } else {
        wrongCount += 1;
        wrongQuestionIds.push(q.id);
      }

      return {
        question_id: q.id,
        selected_option: selected,
        is_marked_for_review: Boolean(submitted?.is_marked_for_review),
        time_spent_seconds: Math.max(
          0,
          Math.floor(Number(submitted?.time_spent_seconds ?? 0))
        ),
      };
    });

    const score = Number(
      (correctCount * positiveMarks - wrongCount * negativeMarks).toFixed(2)
    );
    const attemptedTotal = correctCount + wrongCount;
    const accuracy =
      attemptedTotal > 0
        ? Number(((correctCount / attemptedTotal) * 100).toFixed(2))
        : 0;

    // Insert attempt row using verified user.id
    const { data: attempt, error: attemptError } = await db
      .from('test_attempts')
      .insert({
        user_id: user.id,
        test_id: testId,
        status: 'submitted',
        started_at: startedAt || new Date().toISOString(),
        submitted_at: new Date().toISOString(),
        time_spent_seconds: Math.max(
          0,
          Math.floor(Number(timeSpentSeconds ?? 0))
        ),
        score,
        correct_count: correctCount,
        wrong_count: wrongCount,
        unattempted_count: unattemptedCount,
        accuracy,
      })
      .select('id')
      .single();

    if (attemptError || !attempt) {
      return NextResponse.json(
        { error: attemptError?.message || 'Failed to save test attempt' },
        { status: 500 }
      );
    }

    // Single bulk insert for all answer rows (zero row-by-row loops)
    if (answerRows.length > 0) {
      const rowsWithAttempt = answerRows.map((row) => ({
        ...row,
        attempt_id: attempt.id,
      }));
      const { error: answersError } = await db
        .from('attempt_answers')
        .insert(rowsWithAttempt);

      if (answersError) {
        return NextResponse.json(
          { error: answersError.message || 'Failed to save answers' },
          { status: 500 }
        );
      }
    }

    if (wrongQuestionIds.length > 0) {
      await enqueueWrongQuestionsForUser(db, user.id, wrongQuestionIds);
    }

    return NextResponse.json({
      attemptId: attempt.id,
      score,
      accuracy,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error submitting test' },
      { status: 500 }
    );
  }
}
