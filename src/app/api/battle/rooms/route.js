import { NextResponse } from 'next/server';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { BATTLE_LENGTH_OPTIONS } from '@/lib/battleRules';
import { createBattleRoomRecord } from '@/lib/battleRoom';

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

    const displayName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Challenger';

    const result = await createBattleRoomRecord(db, {
      userId: user.id,
      displayName,
      examSlug: String(body?.examSlug || 'all').trim(),
      subject: String(body?.subject || 'all').trim(),
      count: preset.count,
      durationSeconds: Number(body?.durationSeconds) || preset.durationSeconds,
      title: String(body?.title || '').trim(),
    });

    if (result.error || !result.room) {
      return NextResponse.json(
        { error: result.error || 'Could not create battle room.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        roomCode: result.room.room_code,
        roomId: result.room.id,
        room: result.room,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error creating battle room.' },
      { status: 500 }
    );
  }
}
