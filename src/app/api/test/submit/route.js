import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { getActiveEnrollments, hasContentAccess } from '@/lib/access';
import {
  canAccessTarget,
  getCategoryPassKey,
  getCoursePassKey,
} from '@/lib/pass-access';
import { getUserAccessState } from '@/lib/server-access';
import { fetchQuestionsForTest } from '@/lib/questionSharing';
import { enqueueWrongQuestionsForUser } from '@/lib/memoryRescue';
import { scoreTestSubmission } from '@/lib/scoring';
import {
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
  safeErrorResponse,
} from '@/lib/security';

const GRACE_WINDOW_SECONDS = 60;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IN_FLIGHT_SUBMITS = new Set();

export async function POST(request) {
  let flightKey = null;
  try {
    const [supabase, body] = await Promise.all([
      createClient(),
      request.json().catch(() => null),
    ]);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return safeErrorResponse('Unauthorized', 401);
    }

    const limited = checkRateLimit(request, {
      key: 'test-submit',
      limit: 20,
      windowMs: 60_000,
      userId: user.id,
    });
    if (limited) return limited;

    const { testId, startedAt, timeSpentSeconds, answers } = body ?? {};
    if (!testId || !UUID_RE.test(String(testId)) || !Array.isArray(answers)) {
      return safeErrorResponse('Invalid submission payload.', 400);
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const parsedStartedMs = startedAt ? Date.parse(String(startedAt)) : NaN;
    const hasValidStartedAt =
      Number.isFinite(parsedStartedMs) && parsedStartedMs <= nowMs + GRACE_WINDOW_SECONDS * 1000;
    const safeStartedMs = hasValidStartedAt
      ? Math.min(parsedStartedMs, nowMs)
      : nowMs;
    const serverStartedAt = new Date(safeStartedMs).toISOString();

    // Prevent concurrent duplicate submits for the exact same session
    flightKey = `${user.id}:${testId}:${serverStartedAt}`;
    if (IN_FLIGHT_SUBMITS.has(flightKey)) {
      flightKey = null;
      return safeErrorResponse('Submission already in progress. Please wait.', 409);
    }
    IN_FLIGHT_SUBMITS.add(flightKey);

    const TEST_META_SELECT =
      'id, is_free, batch_id, is_published, duration_minutes, positive_marks, negative_marks, exams(exam_categories(slug)), university_subjects(university_semesters(university_courses(slug)))';

    const [
      profileRes,
      testRes,
      accessState,
      activeEnrollments,
      existingAttemptRes,
    ] = await Promise.all([
      db
        .from('profiles')
        .select('is_suspended')
        .eq('id', user.id)
        .maybeSingle(),
      db.from('mock_tests').select(TEST_META_SELECT).eq('id', testId).maybeSingle(),
      getUserAccessState(supabase, user),
      getActiveEnrollments(supabase, user.id),
      hasValidStartedAt
        ? db
            .from('test_attempts')
            .select('id, score, accuracy')
            .eq('user_id', user.id)
            .eq('test_id', testId)
            .eq('status', 'submitted')
            .eq('started_at', serverStartedAt)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (profileRes.data?.is_suspended) {
      return safeErrorResponse('Account suspended. Contact support for help.', 403);
    }

    // Idempotent retry handling (Control 06): return saved result instead of recalculating twice
    if (existingAttemptRes?.data?.id) {
      return NextResponse.json(
        {
          attemptId: existingAttemptRes.data.id,
          score: Number(existingAttemptRes.data.score),
          accuracy: Number(existingAttemptRes.data.accuracy),
          alreadySubmitted: true,
        },
        { headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    let test = testRes.data;
    if (testRes.error) {
      const retry = await db
        .from('mock_tests')
        .select('id, is_free, batch_id, is_published, duration_minutes, positive_marks, negative_marks')
        .eq('id', testId)
        .maybeSingle();
      test = retry.data ?? null;
    }

    if (!test || !test.is_published) {
      return safeErrorResponse('Test not found.', 404);
    }

    const embeddedCourseSlug =
      test.university_subjects?.university_semesters?.university_courses?.slug || '';
    const embeddedCategorySlug = test.exams?.exam_categories?.slug || '';
    const requiredPassKey = embeddedCourseSlug
      ? getCoursePassKey(embeddedCourseSlug)
      : embeddedCategorySlug
        ? getCategoryPassKey(embeddedCategorySlug)
        : null;

    const passAllowed = canAccessTarget(accessState, requiredPassKey).allowed;
    const directBatchAllowed = Boolean(
      test.batch_id &&
        hasContentAccess(activeEnrollments, {
          is_free: false,
          batch_id: test.batch_id,
        })
    );

    if (!passAllowed && !directBatchAllowed) {
      return safeErrorResponse('Access denied. An active pass or trial is required.', 403);
    }

    // Server-side deadline verification (Control 05): allow small 60s network grace window
    const durationMinutes = Number(test.duration_minutes) || 0;
    const serverElapsedSec = Math.max(0, Math.floor((nowMs - safeStartedMs) / 1000));
    if (durationMinutes > 0 && hasValidStartedAt) {
      const maxAllowedSec = durationMinutes * 60 + GRACE_WINDOW_SECONDS;
      if (serverElapsedSec > maxAllowedSec) {
        return NextResponse.json(
          {
            error: 'Test submission window has expired.',
            code: 'ATTEMPT_EXPIRED',
          },
          { status: 409, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
    }

    // Fetch authoritative answer key + option bounds strictly server-side
    const questions = await fetchQuestionsForTest(
      db,
      testId,
      'id, correct_option, question_order, options_en, options_hi'
    );

    if (!Array.isArray(questions)) {
      return safeErrorResponse('Failed to load test answer key.', 500);
    }

    const scored = scoreTestSubmission({
      questions,
      answers,
      positiveMarks: test.positive_marks ?? 1,
      negativeMarks: test.negative_marks ?? 0,
    });

    if (scored.invalidOption) {
      return safeErrorResponse(
        'Invalid answer option submitted for one or more questions.',
        400
      );
    }

    const clientReportedSec = Number.isFinite(Number(timeSpentSeconds))
      ? Math.max(0, Math.floor(Number(timeSpentSeconds)))
      : 0;
    const cappedTimeSec =
      durationMinutes > 0
        ? Math.min(durationMinutes * 60 + GRACE_WINDOW_SECONDS, Math.max(clientReportedSec, serverElapsedSec))
        : Math.max(clientReportedSec, serverElapsedSec);

    const { data: attempt, error: attemptError } = await db
      .from('test_attempts')
      .insert({
        user_id: user.id,
        test_id: testId,
        status: 'submitted',
        started_at: serverStartedAt,
        submitted_at: nowIso,
        time_spent_seconds: cappedTimeSec,
        score: scored.score,
        correct_count: scored.correctCount,
        wrong_count: scored.wrongCount,
        unattempted_count: scored.unattemptedCount,
        accuracy: scored.accuracy,
      })
      .select('id')
      .single();

    if (attemptError || !attempt) {
      return safeErrorResponse('Failed to save test attempt.', 500);
    }

    if (scored.answerRows.length > 0) {
      const rowsWithAttempt = scored.answerRows.map((row) => ({
        ...row,
        attempt_id: attempt.id,
      }));
      const { error: answersError } = await db
        .from('attempt_answers')
        .insert(rowsWithAttempt);

      if (answersError) {
        return safeErrorResponse('Failed to save submitted answers.', 500);
      }
    }

    if (scored.wrongQuestionIds.length > 0) {
      await enqueueWrongQuestionsForUser(db, user.id, scored.wrongQuestionIds);
    }

    return NextResponse.json(
      {
        attemptId: attempt.id,
        score: scored.score,
        accuracy: scored.accuracy,
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return safeErrorResponse('Unexpected error submitting test.', 500);
  } finally {
    if (flightKey) IN_FLIGHT_SUBMITS.delete(flightKey);
  }
}
