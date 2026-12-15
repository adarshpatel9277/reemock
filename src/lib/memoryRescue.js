import { withTimeout } from '@/lib/async';
import { computeIstPracticeStreak } from '@/lib/analytics';
import {
  addDaysIso,
  getIntervalLabel,
  getNextRescueState,
  RESCUE_INTERVALS,
} from '@/lib/memoryRescueRules';

export { getIntervalLabel, getNextRescueState, RESCUE_INTERVALS };

/**
 * Upserts wrongly answered question IDs into public.memory_rescues for a user.
 * Resets spaced-repetition progress on conflict so repeated mistakes are re-drilled.
 */
export async function enqueueWrongQuestionsForUser(
  db,
  userId,
  questionIds,
  { reviewImmediately = false } = {}
) {
  if (!db || !userId || !Array.isArray(questionIds) || questionIds.length === 0) {
    return { enqueued: 0 };
  }

  const uniqueIds = Array.from(
    new Set(questionIds.map((id) => String(id || '').trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) return { enqueued: 0 };

  const now = new Date();
  const nextReviewAt = reviewImmediately
    ? now.toISOString()
    : addDaysIso(now, 1);

  const rows = uniqueIds.map((qid) => ({
    user_id: userId,
    question_id: qid,
    consecutive_correct: 0,
    interval_stage: 1,
    is_mastered: false,
    next_review_at: nextReviewAt,
  }));

  try {
    const { error } = await withTimeout(
      db
        .from('memory_rescues')
        .upsert(rows, { onConflict: 'user_id,question_id' }),
      6000,
      { error: { message: 'Timed out enqueueing memory rescues' } }
    );
    if (error) return { enqueued: 0, error: error.message };
    return { enqueued: rows.length };
  } catch {
    return { enqueued: 0 };
  }
}

/**
 * Seeds up to `limit` recent wrong questions from test_attempts / attempt_answers
 * when a user has 0 rows in memory_rescues yet.
 */
export async function backfillMemoryRescuesIfEmpty(db, userId, limit = 15) {
  if (!db || !userId) return { backfilled: 0 };

  try {
    const { count, error: countErr } = await withTimeout(
      db
        .from('memory_rescues')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId),
      5000,
      { count: null, error: { message: 'Timed out checking rescues' } }
    );

    if (countErr || (count ?? 0) > 0) {
      return { backfilled: 0 };
    }

    const { data: attempts } = await withTimeout(
      db
        .from('test_attempts')
        .select('id, submitted_at')
        .eq('user_id', userId)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false })
        .limit(40),
      6000,
      { data: [] }
    );

    if (!Array.isArray(attempts) || attempts.length === 0) {
      return { backfilled: 0 };
    }

    const attemptOrder = new Map(attempts.map((a, idx) => [a.id, idx]));
    const { data: answers } = await withTimeout(
      db
        .from('attempt_answers')
        .select('attempt_id, question_id, selected_option, questions(id, correct_option)')
        .in(
          'attempt_id',
          attempts.map((a) => a.id)
        ),
      6000,
      { data: [] }
    );

    const sorted = [...(answers ?? [])].sort((a, b) => {
      const ia = attemptOrder.get(a.attempt_id) ?? Number.MAX_SAFE_INTEGER;
      const ib = attemptOrder.get(b.attempt_id) ?? Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });

    const seen = new Set();
    const recentWrongIds = [];

    for (const row of sorted) {
      const q = row?.questions;
      if (!q?.id || seen.has(q.id)) continue;
      if (row.selected_option === null || row.selected_option === undefined) {
        continue;
      }
      seen.add(q.id);
      if (Number(row.selected_option) !== Number(q.correct_option)) {
        recentWrongIds.push(q.id);
        if (recentWrongIds.length >= limit) break;
      }
    }

    if (recentWrongIds.length === 0) return { backfilled: 0 };
    const res = await enqueueWrongQuestionsForUser(db, userId, recentWrongIds, {
      reviewImmediately: true,
    });
    return { backfilled: res.enqueued || 0 };
  } catch {
    return { backfilled: 0 };
  }
}

/**
 * Computes due count, mastered count, and review activity timestamps for a user.
 */
export async function getMemoryRescueSummary(
  db,
  userId,
  { autoBackfill = true } = {}
) {
  if (!db || !userId) {
    return {
      dueCount: 0,
      masteredCount: 0,
      totalCount: 0,
      reviewTimestamps: [],
    };
  }

  try {
    if (autoBackfill) {
      await backfillMemoryRescuesIfEmpty(db, userId, 15);
    }

    const nowIso = new Date().toISOString();
    const [dueSettled, masteredSettled, totalSettled, reviewedSettled] =
      await Promise.allSettled([
        withTimeout(
          db
            .from('memory_rescues')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_mastered', false)
            .lte('next_review_at', nowIso),
          5000,
          { count: 0 }
        ),
        withTimeout(
          db
            .from('memory_rescues')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_mastered', true),
          5000,
          { count: 0 }
        ),
        withTimeout(
          db
            .from('memory_rescues')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId),
          5000,
          { count: 0 }
        ),
        withTimeout(
          db
            .from('memory_rescues')
            .select('last_reviewed_at')
            .eq('user_id', userId)
            .not('last_reviewed_at', 'is', null)
            .order('last_reviewed_at', { ascending: false })
            .limit(90),
          5000,
          { data: [] }
        ),
      ]);

    const dueCount =
      dueSettled.status === 'fulfilled' ? Number(dueSettled.value?.count ?? 0) : 0;
    const masteredCount =
      masteredSettled.status === 'fulfilled'
        ? Number(masteredSettled.value?.count ?? 0)
        : 0;
    const totalCount =
      totalSettled.status === 'fulfilled'
        ? Number(totalSettled.value?.count ?? 0)
        : 0;
    const reviewTimestamps =
      reviewedSettled.status === 'fulfilled'
        ? (reviewedSettled.value?.data ?? [])
            .map((r) => r.last_reviewed_at)
            .filter(Boolean)
        : [];

    return { dueCount, masteredCount, totalCount, reviewTimestamps };
  } catch {
    return {
      dueCount: 0,
      masteredCount: 0,
      totalCount: 0,
      reviewTimestamps: [],
    };
  }
}

/**
 * Fetches today's due Memory Rescue sprint cards (up to `limit`, default 5)
 * hydrated with bilingual question details.
 */
export async function fetchDueMemoryRescueCards(db, userId, limit = 5) {
  if (!db || !userId) return [];

  try {
    const nowIso = new Date().toISOString();
    const { data: rescueRows, error } = await withTimeout(
      db
        .from('memory_rescues')
        .select(
          'id, user_id, question_id, consecutive_correct, interval_stage, is_mastered, next_review_at, last_reviewed_at'
        )
        .eq('user_id', userId)
        .eq('is_mastered', false)
        .lte('next_review_at', nowIso)
        .order('next_review_at', { ascending: true })
        .limit(limit),
      6000,
      { data: [], error: null }
    );

    if (error || !Array.isArray(rescueRows) || rescueRows.length === 0) {
      return [];
    }

    const qIds = rescueRows.map((r) => r.question_id).filter(Boolean);
    const { data: qRows } = await withTimeout(
      db
        .from('questions')
        .select(
          'id, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, subject, topic, section_name, chapter_name'
        )
        .in('id', qIds),
      6000,
      { data: [] }
    );

    const qById = new Map((qRows ?? []).map((q) => [String(q.id), q]));

    return rescueRows
      .map((r) => {
        const q = qById.get(String(r.question_id));
        if (!q) return null;
        return {
          rescueId: r.id,
          questionId: String(r.question_id),
          consecutiveCorrect: Number(r.consecutive_correct || 0),
          intervalStage: Number(r.interval_stage || 1),
          nextReviewAt: r.next_review_at,
          questionEn: q.question_en || '',
          questionHi: q.question_hi || '',
          optionsEn: Array.isArray(q.options_en) ? q.options_en : [],
          optionsHi: Array.isArray(q.options_hi) ? q.options_hi : [],
          subject: q.subject || q.section_name || 'General Practice',
          topic: q.topic || q.chapter_name || '',
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Computes combined IST practice streak across test_attempts and memory_rescues.
 */
export async function computeCombinedUserStreak(
  db,
  userId,
  existingSubmittedAt = null,
  existingReviewTs = null
) {
  if (!db || !userId) return 0;

  try {
    let submittedDates = existingSubmittedAt;
    let reviewDates = existingReviewTs;

    if (!Array.isArray(submittedDates) || !Array.isArray(reviewDates)) {
      const [attRes, revRes] = await Promise.all([
        Array.isArray(submittedDates)
          ? Promise.resolve({ data: null })
          : withTimeout(
              db
                .from('test_attempts')
                .select('submitted_at')
                .eq('user_id', userId)
                .eq('status', 'submitted')
                .order('submitted_at', { ascending: false })
                .limit(90),
              5000,
              { data: [] }
            ),
        Array.isArray(reviewDates)
          ? Promise.resolve({ data: null })
          : withTimeout(
              db
                .from('memory_rescues')
                .select('last_reviewed_at')
                .eq('user_id', userId)
                .not('last_reviewed_at', 'is', null)
                .order('last_reviewed_at', { ascending: false })
                .limit(90),
              5000,
              { data: [] }
            ),
      ]);

      if (!Array.isArray(submittedDates)) {
        submittedDates = (attRes?.data ?? []).map((a) => a.submitted_at);
      }
      if (!Array.isArray(reviewDates)) {
        reviewDates = (revRes?.data ?? []).map((r) => r.last_reviewed_at);
      }
    }

    return computeIstPracticeStreak([
      ...(submittedDates || []),
      ...(reviewDates || []),
    ]);
  } catch {
    return 0;
  }
}
