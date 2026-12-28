import { redirect } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import {
  getExams,
  getExamSubjects,
  getUniversityCourses,
} from '@/lib/cachedData';
import { withTimeout } from '@/lib/async';
import BattleLobbyClient from '@/components/BattleLobbyClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '1v1 Mock Battle',
  description:
    'Challenge friends in real-time 1v1 or group mock test battles with live progress tracking and bilingual solutions.',
};

export default async function BattleLobbyPage() {
  const [supabase, user] = await Promise.all([
    createClient(),
    getCachedUser(),
  ]);

  if (!user) {
    redirect('/login?next=/battle');
  }

  const db = hasServiceRoleKey() ? createAdminClient() : supabase;

  const [exams, courses, examSubjects, recentSettled] = await Promise.all([
    getExams(),
    getUniversityCourses(),
    getExamSubjects(),
    withTimeout(
      db
        .from('battle_participants')
        .select(
          'score, accuracy, is_finished, joined_at, battle_rooms(id, room_code, title, status, question_ids, duration_seconds, created_at)'
        )
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false })
        .limit(5),
      6000,
      { data: [] }
    ),
  ]);

  const recentRows = recentSettled?.data ?? [];

  const recentBattles = recentRows
    .map((r) => {
      const room = r?.battle_rooms;
      if (!room?.room_code) return null;
      return {
        roomCode: room.room_code,
        title: room.title || 'Battle Room',
        status: room.status || 'waiting',
        questionCount: Array.isArray(room.question_ids)
          ? room.question_ids.length
          : 15,
        score: Number(r.score || 0),
        accuracy: Number(r.accuracy || 0),
        isFinished: Boolean(r.is_finished),
        createdAt: room.created_at,
      };
    })
    .filter(Boolean);

  return (
    <BattleLobbyClient
      exams={exams}
      courses={courses}
      examSubjects={examSubjects}
      recentBattles={recentBattles}
    />
  );
}
