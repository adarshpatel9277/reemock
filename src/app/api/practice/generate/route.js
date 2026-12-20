import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { buildQuestionExamLookup } from '@/lib/questionSharing';
import { getActiveEnrollments } from '@/lib/access';
import {
  canAccessTarget,
  canAccessTargetOrAny,
  getCategoryPassKey,
  getCoursePassKey,
} from '@/lib/pass-access';
import { safeErrorResponse } from '@/lib/security';
import {
  getUserAccessState,
  resolveRequiredPassKeyForExamId,
} from '@/lib/server-access';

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
    const difficulty = body?.difficulty || 'all';
    const poolMode = body?.pool || 'all'; // all | wrong | unattempted | bookmarked
    const requestedCount = Math.min(50, Math.max(1, Number(body?.count) || 10));

    const [supabase, user] = await Promise.all([
      createClient(),
      getCachedUser(),
    ]);

    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to start a practice session.', code: 'LOGIN_REQUIRED' },
        { status: 401 }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const [profRes, accessState, requiredPassKey] = await Promise.all([
      supabase
        .from('profiles')
        .select('is_suspended')
        .eq('id', user.id)
        .maybeSingle(),
      getUserAccessState(supabase, user),
      resolveRequiredPassKeyForExamId(db, examId),
    ]);
    if (profRes.data?.is_suspended) {
      return NextResponse.json(
        {
          error:
            'Your account is currently suspended. Contact support for help.',
        },
        { status: 403 }
      );
    }

    const accessDecision = canAccessTargetOrAny(accessState, requiredPassKey);
    if (!accessDecision.allowed) {
      return NextResponse.json(
        { error: 'PASS_REQUIRED', requiredPassKey },
        { status: 403 }
      );
    }

    const enrollments = await getActiveEnrollments(supabase, user.id);
    const activeBatchIds = new Set(enrollments.map((item) => item.batch_id));

    // Smart pool filters (#21) for authenticated users
    let includeQuestionIds = null;
    let excludeAttemptedIds = null;

    if (poolMode !== 'all') {
      if (!user) {
        return NextResponse.json(
          { error: 'Please sign in to filter by your personal wrong, unattempted, or bookmarked pool.' },
          { status: 401 }
        );
      }
      if (poolMode === 'bookmarked') {
        const { data: bm } = await supabase
          .from('bookmarks')
          .select('question_id')
          .eq('user_id', user.id);
        includeQuestionIds = (bm ?? []).map((r) => r.question_id);
        if (includeQuestionIds.length === 0) {
          return NextResponse.json({
            questions: [],
            availableCount: 0,
            returnedCount: 0,
            message: 'You have no bookmarked questions yet.',
          });
        }
      } else if (poolMode === 'wrong' || poolMode === 'unattempted') {
        const { data: attempts } = await supabase
          .from('test_attempts')
          .select('id')
          .eq('user_id', user.id)
          .eq('status', 'submitted')
          .limit(200);
        const attIds = (attempts ?? []).map((a) => a.id);
        const attemptedSet = new Set();
        const wrongSet = new Set();

        if (attIds.length > 0) {
          const { data: ansRows } = await db
            .from('attempt_answers')
            .select('question_id, selected_option, questions(correct_option)')
            .in('attempt_id', attIds);
          (ansRows ?? []).forEach((row) => {
            if (!row.question_id) return;
            if (row.selected_option !== null && row.selected_option !== undefined) {
              attemptedSet.add(row.question_id);
              if (
                row.questions &&
                Number(row.selected_option) !== Number(row.questions.correct_option)
              ) {
                wrongSet.add(row.question_id);
              }
            }
          });
        }

        if (poolMode === 'wrong') {
          includeQuestionIds = Array.from(wrongSet);
          if (includeQuestionIds.length === 0) {
            return NextResponse.json({
              questions: [],
              availableCount: 0,
              returnedCount: 0,
              message: 'Great work — zero incorrect questions found in your recent attempts!',
            });
          }
        } else {
          excludeAttemptedIds = attemptedSet;
        }
      }
    }

    // Core #17: Combine question_exam_map + accessible mock_tests (strict per-category isolation)
    const [testsRes, examsRes, lookup] = await Promise.all([
      db
        .from('mock_tests')
        .select(
          'id, exam_id, batch_id, is_free, exams(name, exam_categories(slug)), university_subjects(university_semesters(university_courses(slug)))'
        )
        .eq('is_published', true),
      db.from('exams').select('id, exam_categories(slug)'),
      buildQuestionExamLookup(db),
    ]);

    if (testsRes.error) {
      return safeErrorResponse('Failed to load accessible tests.', 500);
    }

    const hasUnrestrictedAccess = Boolean(
      accessState.isAdmin ||
        accessState.hasLegacyAllAccess ||
        accessState.isTrialActive
    );

    const allowedExamIds = new Set();
    (examsRes.data ?? []).forEach((ex) => {
      const catKey = getCategoryPassKey(ex.exam_categories?.slug);
      if (canAccessTarget(accessState, catKey).allowed) {
        allowedExamIds.add(ex.id);
      }
    });

    const accessibleTests = (testsRes.data ?? []).filter((t) => {
      const uniCourseSlug =
        t.university_subjects?.university_semesters?.university_courses?.slug;
      const testPassKey = uniCourseSlug
        ? getCoursePassKey(uniCourseSlug)
        : getCategoryPassKey(t.exams?.exam_categories?.slug);
      if (canAccessTarget(accessState, testPassKey).allowed) return true;
      return Boolean(t.batch_id && activeBatchIds.has(t.batch_id));
    });

    const accessibleTestIds = new Set(accessibleTests.map((t) => t.id));
    const examNameByTestId = Object.fromEntries(
      accessibleTests.map((t) => [t.id, t.exams?.name || 'Exam'])
    );

    const mappedExamQIds =
      examId && examId !== 'all'
        ? lookup.questionIdsByExam.get(examId) ?? new Set()
        : null;

    let qQuery = db.from('questions').select('*').limit(1500);
    if (section && section !== 'all') qQuery = qQuery.eq('section_name', section);
    if (chapter && chapter !== 'all') qQuery = qQuery.eq('chapter_name', chapter);
    if (difficulty && difficulty !== 'all') qQuery = qQuery.eq('difficulty', difficulty);
    if (includeQuestionIds) qQuery = qQuery.in('id', includeQuestionIds.slice(0, 500));

    let rowsRes = await qQuery;
    if (rowsRes.error) {
      // Retry without optional difficulty filter if column not yet present
      let retryQ = db.from('questions').select('*').limit(1500);
      if (section && section !== 'all') retryQ = retryQ.eq('section_name', section);
      if (chapter && chapter !== 'all') retryQ = retryQ.eq('chapter_name', chapter);
      if (includeQuestionIds) retryQ = retryQ.in('id', includeQuestionIds.slice(0, 500));
      rowsRes = await retryQ;
    }

    if (rowsRes.error) {
      return safeErrorResponse('Failed to load practice questions.', 500);
    }

    const pool = (rowsRes.data ?? [])
      .filter((row) => {
        if (row.status === 'archived' || row.status === 'draft') return false;
        // Strict per-category isolation: never leak unrelated categories through test_id=null bank rows.
        if (row.test_id) {
          if (!accessibleTestIds.has(row.test_id)) return false;
        } else if (!hasUnrestrictedAccess) {
          const mappedExams = lookup.examIdsByQuestion.get(row.id) ?? new Set();
          const hasAllowedMapping = Array.from(mappedExams).some((id) =>
            allowedExamIds.has(id)
          );
          if (!hasAllowedMapping) return false;
        }
        // #17 Multi-Exam filter via question_exam_map
        if (mappedExamQIds && !mappedExamQIds.has(row.id)) return false;
        if (excludeAttemptedIds && excludeAttemptedIds.has(row.id)) return false;
        return true;
      })
      .map((row) => ({
        ...row,
        exam_name:
          (row.test_id && examNameByTestId[row.test_id]) || 'Multi-Exam Bank',
      }));

    const availableCount = pool.length;
    const selected = shuffleArray(pool).slice(0, requestedCount);

    return NextResponse.json({
      questions: selected,
      availableCount,
      returnedCount: selected.length,
      message:
        availableCount === 0
          ? 'No questions found matching your selected Exam, Subject, Chapter, and Smart Pool.'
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

export function generateShareCode() {
  return crypto.randomBytes(4).toString('hex');
}
