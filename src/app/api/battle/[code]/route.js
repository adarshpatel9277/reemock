import { NextResponse } from 'next/server';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  getBattleMarkingScheme,
  gradeBattleAnswers,
  normalizeRoomCode,
} from '@/lib/battleRules';
import { hydrateBattleRoomState } from '@/lib/battleRoom';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import {
  getUserAccessState,
  resolveRequiredPassKeyForBattle,
} from '@/lib/server-access';

export async function GET(_request, { params }) {
  try {
    const [{ code }, { user, profile }] = await Promise.all([
      params,
      getCachedUserProfile(),
    ]);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = await createClient();
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const cleanCode = normalizeRoomCode(code);

    const [roomMetaRes, accessState] = await Promise.all([
      db
        .from('battle_rooms')
        .select('id, exam_slug')
        .eq('room_code', cleanCode)
        .maybeSingle(),
      getUserAccessState(supabase, user),
    ]);
    if (!roomMetaRes.data) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }
    const requiredPassKey = await resolveRequiredPassKeyForBattle(
      db,
      roomMetaRes.data.exam_slug
    );
    if (!canAccessTargetOrAny(accessState, requiredPassKey).allowed) {
      return NextResponse.json(
        { error: 'PASS_REQUIRED', requiredPassKey },
        { status: 403 }
      );
    }

    const displayName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Challenger';

    const state = await hydrateBattleRoomState(
      db,
      code,
      { id: user.id, displayName },
      { autoJoin: false }
    );

    if (state.notFound) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    return NextResponse.json({
      room: state.room,
      participants: state.participants,
      questions: state.questions,
      marking: state.marking,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load battle state.' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const [{ code }, { user, profile }, body] = await Promise.all([
      params,
      getCachedUserProfile(),
      request.json().catch(() => null),
    ]);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const cleanCode = normalizeRoomCode(code);
    const supabase = await createClient();
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;

    const { data: room } = await db
      .from('battle_rooms')
      .select('*')
      .eq('room_code', cleanCode)
      .maybeSingle();

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const action = String(body?.action || '').trim();
    const displayName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Challenger';

    if (action === 'start') {
      const [accessState, requiredPassKey] = await Promise.all([
        getUserAccessState(supabase, user),
        resolveRequiredPassKeyForBattle(db, room.exam_slug),
      ]);
      if (!canAccessTargetOrAny(accessState, requiredPassKey).allowed) {
        return NextResponse.json(
          { error: 'PASS_REQUIRED', requiredPassKey },
          { status: 403 }
        );
      }

      if (room.host_user_id !== user.id) {
        return NextResponse.json(
          { error: 'Only the host can start the battle.' },
          { status: 403 }
        );
      }

      if (room.status === 'waiting') {
        const { error: startErr } = await db
          .from('battle_rooms')
          .update({
            status: 'active',
            started_at: new Date().toISOString(),
          })
          .eq('id', room.id);

        if (startErr) {
          return NextResponse.json(
            { error: startErr.message || 'Could not start battle.' },
            { status: 500 }
          );
        }
      }

      const state = await hydrateBattleRoomState(
        db,
        cleanCode,
        { id: user.id, displayName },
        { autoJoin: false }
      );
      return NextResponse.json(state);
    }

    if (action === 'progress') {
      const answeredCount = Math.max(0, Number(body?.answeredCount) || 0);
      await db
        .from('battle_participants')
        .update({ answered_count: answeredCount })
        .eq('room_id', room.id)
        .eq('user_id', user.id)
        .eq('is_finished', false);

      return NextResponse.json({ ok: true });
    }

    if (action === 'submit') {
      const { data: existingPart } = await db
        .from('battle_participants')
        .select('*')
        .eq('room_id', room.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!existingPart) {
        return NextResponse.json(
          { error: 'Not a participant in this room.' },
          { status: 403 }
        );
      }

      if (!existingPart.is_finished) {
        const qIds = Array.isArray(room.question_ids) ? room.question_ids : [];
        const { data: answerKeyRows } =
          qIds.length > 0
            ? await db
                .from('questions')
                .select('id, correct_option')
                .in('id', qIds)
            : { data: [] };

        const scheme = getBattleMarkingScheme(room.exam_slug);
        const graded = gradeBattleAnswers({
          questions: answerKeyRows ?? [],
          answersMap: body?.answers || {},
          positive: scheme.positive,
          negative: scheme.negative,
        });

        const startedMs = room.started_at
          ? new Date(room.started_at).getTime()
          : Date.now();
        const rawTimeSec = Math.max(
          1,
          Math.floor((Date.now() - startedMs) / 1000)
        );
        const cappedTimeSec = Math.min(
          Number(room.duration_seconds) || rawTimeSec,
          rawTimeSec
        );

        const { error: updateErr } = await db
          .from('battle_participants')
          .update({
            answered_count: graded.answeredCount,
            correct_count: graded.correctCount,
            wrong_count: graded.wrongCount,
            score: graded.score,
            accuracy: graded.accuracy,
            time_taken_seconds: Math.max(
              1,
              Number(body?.timeTakenSeconds) || cappedTimeSec
            ),
            is_finished: true,
            finished_at: new Date().toISOString(),
          })
          .eq('id', existingPart.id);

        if (updateErr) {
          return NextResponse.json(
            { error: updateErr.message || 'Failed to save battle score.' },
            { status: 500 }
          );
        }

        // Check whether all participants are now finished
        const { count: unfinishedCount } = await db
          .from('battle_participants')
          .select('id', { count: 'exact', head: true })
          .eq('room_id', room.id)
          .eq('is_finished', false);

        if ((unfinishedCount ?? 0) === 0 && room.status !== 'completed') {
          await db
            .from('battle_rooms')
            .update({ status: 'completed' })
            .eq('id', room.id);
        }
      }

      const state = await hydrateBattleRoomState(
        db,
        cleanCode,
        { id: user.id, displayName },
        { autoJoin: false }
      );
      return NextResponse.json(state);
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error updating battle room.' },
      { status: 500 }
    );
  }
}
