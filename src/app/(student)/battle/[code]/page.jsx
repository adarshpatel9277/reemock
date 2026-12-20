import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { createClient, getCachedUserProfile } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { normalizeRoomCode } from '@/lib/battleRules';
import { hydrateBattleRoomState } from '@/lib/battleRoom';
import { canAccessTargetOrAny } from '@/lib/pass-access';
import {
  getActivePassPlans,
  getUserAccessState,
  resolveRequiredPassKeyForBattle,
} from '@/lib/server-access';
import BattleArenaClient from '@/components/BattleArenaClient';
import LockedMockGate from '@/components/LockedMockGate';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { code } = await params;
  const cleanCode = normalizeRoomCode(code);
  return {
    title: `Battle Room ${cleanCode || ''} | ReeMock`,
  };
}

export default async function BattleRoomPage({ params }) {
  const { code } = await params;
  const cleanCode = normalizeRoomCode(code);

  const { user, profile } = await getCachedUserProfile();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/battle/${cleanCode}`)}`);
  }

  const supabase = await createClient();
  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [roomMetaRes, accessState] = await Promise.all([
    db
      .from('battle_rooms')
      .select('id, title, exam_slug, status')
      .eq('room_code', cleanCode)
      .maybeSingle(),
    getUserAccessState(supabase, user),
  ]);

  if (roomMetaRes.data) {
    const requiredPassKey = await resolveRequiredPassKeyForBattle(
      db,
      roomMetaRes.data.exam_slug
    );
    const accessDecision = canAccessTargetOrAny(accessState, requiredPassKey);
    if (!accessDecision.allowed) {
      const passPlans = await getActivePassPlans(db);
      return (
        <LockedMockGate
          testTitle={roomMetaRes.data.title || `Battle Room ${cleanCode}`}
          requiredPassKey={requiredPassKey}
          targetTitle={roomMetaRes.data.title || 'Battle Mode'}
          passPlans={passPlans}
          upiId={process.env.NEXT_PUBLIC_UPI_ID || ''}
          upiPayeeName={process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || 'ReeMock'}
          backHref="/battle"
          backLabel="Back to Battle Lobby"
        />
      );
    }
  }

  const displayName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Challenger';

  const state = await hydrateBattleRoomState(
    db,
    cleanCode,
    { id: user.id, displayName },
    { autoJoin: true }
  );

  if (state.notFound) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B00]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#0E1324]">
          Battle Room Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Room code <span className="font-mono font-bold">{cleanCode}</span>{' '}
          does not exist or may have expired.
        </p>
        <Link
          href="/battle"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Battle Lobby</span>
        </Link>
      </div>
    );
  }

  if (state.roomFull) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-xs">
        <h1 className="text-xl font-extrabold text-[#0E1324]">
          Battle Room Is Full
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Room <span className="font-mono font-bold">{cleanCode}</span> has
          reached the maximum of 10 challengers.
        </p>
        <Link
          href="/battle"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Create Your Own Room</span>
        </Link>
      </div>
    );
  }

  return (
    <BattleArenaClient
      initialRoom={state.room}
      initialParticipants={state.participants}
      initialQuestions={state.questions}
      marking={state.marking}
      currentUserId={user.id}
    />
  );
}
