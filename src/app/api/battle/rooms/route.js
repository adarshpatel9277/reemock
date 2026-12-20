import { NextResponse } from 'next/server';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { BATTLE_LENGTH_OPTIONS } from '@/lib/battleRules';
import { createBattleRoomRecord } from '@/lib/battleRoom';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import {
  getUserAccessState,
  resolveRequiredPassKeyForBattle,
} from '@/lib/server-access';
import { PRIVATE_NO_STORE_HEADERS, safeErrorResponse } from '@/lib/security';

export async function POST(request) {
  try {
    const [{ user, profile }, body] = await Promise.all([
      getCachedUserProfile(),
      request.json().catch(() => null),
    ]);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requestedCount = Number(body?.count) || 15;
    const preset =
      BATTLE_LENGTH_OPTIONS.find((o) => o.count === requestedCount) ||
      BATTLE_LENGTH_OPTIONS[1];

    const supabase = await createClient();
    const db = hasServiceRoleKey() ? createAdminClient() : supabase;
    const examSlug = String(body?.examSlug || 'all').trim();

    const [accessState, requiredPassKey] = await Promise.all([
      getUserAccessState(supabase, user),
      resolveRequiredPassKeyForBattle(db, examSlug),
    ]);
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

    const result = await createBattleRoomRecord(db, {
      userId: user.id,
      displayName,
      examSlug,
      subject: String(body?.subject || 'all').trim(),
      count: preset.count,
      durationSeconds: Number(body?.durationSeconds) || preset.durationSeconds,
      title: String(body?.title || '').trim(),
    });

    if (result.error || !result.room) {
      return safeErrorResponse(
        result.error || 'Could not create battle room.',
        result.notFound ? 404 : 500
      );
    }

    return NextResponse.json(
      {
        roomCode: result.room.room_code,
        roomId: result.room.id,
        room: result.room,
        availableCount: result.availableCount,
        requestedCount: result.requestedCount,
        capped: Boolean(result.capped),
        notice: result.notice || null,
      },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error creating battle room.' },
      { status: 500 }
    );
  }
}
