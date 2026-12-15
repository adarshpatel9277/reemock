import { redirect } from 'next/navigation';
import { createClient, getCachedUser } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';
import { withTimeout } from '@/lib/async';
import BattleLobbyClient from '@/components/BattleLobbyClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '1v1 Live Battle Room | ReeMock',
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

  const [examsSettled, coursesSettled, subjectsSettled, recentSettled] =
    await Promise.allSettled([
      withTimeout(
        db
          .from('exams')
          .select('id, name, slug')
          .eq('is_active', true)
          .order('name', { ascending: true }),
        6000,
        { data: [] }
      ),
      withTimeout(
        db
          .from('university_courses')
          .select('id, name, short_code, slug')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        6000,
        { data: [] }
      ),
      withTimeout(
        db
          .from('exam_subjects')
          .select('exam_id, name')
          .order('sort_order', { ascending: true }),
        6000,
        { data: [] }
      ),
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

  const exams =
    examsSettled.status === 'fulfilled' ? examsSettled.value?.data ?? [] : [];
  const courses =
    coursesSettled.status === 'fulfilled'
      ? coursesSettled.value?.data ?? []
      : [];
  const examSubjects =
    subjectsSettled.status === 'fulfilled'
      ? subjectsSettled.value?.data ?? []
      : [];
  const recentRows =
    recentSettled.status === 'fulfilled' ? recentSettled.value?.data ?? [] : [];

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
