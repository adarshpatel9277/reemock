import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import { getUserAccessState } from '@/lib/server-access';
import {
  backfillMemoryRescuesIfEmpty,
  computeCombinedUserStreak,
  enqueueWrongQuestionsForUser,
  fetchDueMemoryRescueCards,
  getMemoryRescueSummary,
  getNextRescueState,
} from '@/lib/memoryRescue';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const accessState = await getUserAccessState(supabase, user);
    if (!canAccessTargetOrAny(accessState, null).allowed) {
      return NextResponse.json(
        { error: 'PASS_REQUIRED', requiredPassKey: null },
        { status: 403 }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    await backfillMemoryRescuesIfEmpty(db, user.id, 15);

    const [cards, summary, streakDays] = await Promise.all([
      fetchDueMemoryRescueCards(db, user.id, 5),
      getMemoryRescueSummary(db, user.id, { autoBackfill: false }),
      computeCombinedUserStreak(db, user.id),
    ]);

    return NextResponse.json({
      cards,
      dueCount: summary.dueCount,
      masteredCount: summary.masteredCount,
      streakDays,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load memory rescue cards.' },
      { status: 500 }
    );
  }
}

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

    const accessState = await getUserAccessState(supabase, user);
    if (!canAccessTargetOrAny(accessState, null).allowed) {
      return NextResponse.json(
        { error: 'PASS_REQUIRED', requiredPassKey: null },
        { status: 403 }
      );
    }

    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const action = String(body?.action || '').trim();

    if (action === 'enqueue') {
      const questionIds = Array.isArray(body?.questionIds)
        ? body.questionIds
        : [];
      const res = await enqueueWrongQuestionsForUser(db, user.id, questionIds, {
        reviewImmediately: Boolean(body?.reviewImmediately),
      });
      return NextResponse.json({ enqueued: res.enqueued || 0 });
    }

    if (action === 'review') {
      const accessState = await getUserAccessState(supabase, user);
      if (!canAccessTargetOrAny(accessState, null).allowed) {
        return NextResponse.json(
          { error: 'PASS_REQUIRED', requiredPassKey: null },
          { status: 403 }
        );
      }

      const rescueId = String(body?.rescueId || '').trim();
      const selectedOption =
        body?.selectedOption !== null && body?.selectedOption !== undefined
          ? Number(body.selectedOption)
          : null;

      if (!rescueId || selectedOption === null || Number.isNaN(selectedOption)) {
        return NextResponse.json(
          { error: 'rescueId and selectedOption are required.' },
          { status: 400 }
        );
      }

      const { data: rescueRow, error: rescueErr } = await db
        .from('memory_rescues')
        .select('id, user_id, question_id, consecutive_correct, interval_stage')
        .eq('id', rescueId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (rescueErr || !rescueRow) {
        return NextResponse.json(
          { error: 'Memory Rescue card not found.' },
          { status: 404 }
        );
      }

      const { data: questionRow, error: qErr } = await db
        .from('questions')
        .select('id, correct_option, explanation_en, explanation_hi')
        .eq('id', rescueRow.question_id)
        .maybeSingle();

      if (qErr || !questionRow) {
        return NextResponse.json(
          { error: 'Question not found.' },
          { status: 404 }
        );
      }

      const correctOption = Number(questionRow.correct_option);
      const isCorrect = selectedOption === correctOption;

      const nextState = getNextRescueState({
        consecutiveCorrect: rescueRow.consecutive_correct,
        intervalStage: rescueRow.interval_stage,
        isCorrect,
      });

      const { error: updateErr } = await db
        .from('memory_rescues')
        .update(nextState)
        .eq('id', rescueRow.id)
        .eq('user_id', user.id);

      if (updateErr) {
        return NextResponse.json(
          { error: updateErr.message || 'Failed to save card progress.' },
          { status: 500 }
        );
      }

      const [summary, streakDays] = await Promise.all([
        getMemoryRescueSummary(db, user.id, { autoBackfill: false }),
        computeCombinedUserStreak(db, user.id),
      ]);

      return NextResponse.json({
        isCorrect,
        correctOption,
        explanationEn: questionRow.explanation_en || '',
        explanationHi: questionRow.explanation_hi || '',
        updatedCard: nextState,
        dueCount: summary.dueCount,
        masteredCount: summary.masteredCount,
        streakDays,
      });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error handling memory rescue.' },
      { status: 500 }
    );
  }
}
