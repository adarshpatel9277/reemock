'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  Hash,
  Play,
  Swords,
  Users,
} from 'lucide-react';
import {
  BATTLE_LENGTH_OPTIONS,
  normalizeRoomCode,
} from '@/lib/battleRules';
import { useAccess } from '@/components/AccessProvider';

export default function BattleLobbyClient({
  exams = [],
  courses = [],
  examSubjects = [],
  recentBattles = [],
}) {
  const router = useRouter();
  const { openPaywall } = useAccess();

  const [examSlug, setExamSlug] = useState('all');
  const [subject, setSubject] = useState('all');
  const [battleCount, setBattleCount] = useState(15);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  const selectedExamObj = useMemo(
    () => exams.find((e) => e.slug === examSlug) || null,
    [exams, examSlug]
  );

  const selectedCourseObj = useMemo(() => {
    if (!examSlug.startsWith('university:')) return null;
    const slug = examSlug.replace(/^university:/, '');
    return courses.find((c) => c.slug === slug) || null;
  }, [courses, examSlug]);

  const subjectOptions = useMemo(() => {
    const filtered = selectedExamObj
      ? examSubjects.filter((s) => s.exam_id === selectedExamObj.id)
      : examSubjects;
    return Array.from(
      new Set(filtered.map((s) => String(s.name || '').trim()).filter(Boolean))
    ).sort();
  }, [examSubjects, selectedExamObj]);

  async function handleCreateRoom(e) {
    e.preventDefault();
    if (creating) return;
    setCreateError('');
    setCreating(true);

    try {
      const lengthOpt =
        BATTLE_LENGTH_OPTIONS.find((o) => o.count === battleCount) ||
        BATTLE_LENGTH_OPTIONS[1];
      const baseLabel =
        examSlug === 'all'
          ? 'All Exams Mixed'
          : selectedExamObj?.name ||
            selectedCourseObj?.short_code ||
            selectedCourseObj?.name ||
            'Mock Battle';

      const roomTitle = `${baseLabel}${
        subject !== 'all' ? ` • ${subject}` : ''
      } (${lengthOpt.count} Qs)`;

      const res = await fetch('/api/battle/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examSlug,
          subject,
          count: lengthOpt.count,
          durationSeconds: lengthOpt.durationSeconds,
          title: roomTitle,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: baseLabel,
        });
        setCreating(false);
        return;
      }
      if (!res.ok || !data?.roomCode) {
        throw new Error(data?.error || 'Could not create battle room.');
      }

      router.push(`/battle/${data.roomCode}`);
    } catch (err) {
      setCreateError(err.message || 'Failed to create battle room.');
      setCreating(false);
    }
  }

  function handleJoinRoom(e) {
    e.preventDefault();
    const cleaned = normalizeRoomCode(joinCode);
    if (cleaned.length < 4) {
      setJoinError('Enter a valid 6-character room code (e.g. K7M9P2).');
      return;
    }
    setJoinError('');
    router.push(`/battle/${cleaned}`);
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
          <Swords className="h-3.5 w-3.5" />
          <span>1V1 &amp; GROUP LIVE CHALLENGE</span>
        </div>
        <h1 className="mt-2.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          Mock Battle Room
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create a live question room, share the invite link with a friend on
          WhatsApp, race head-to-head on the exact same questions, and compare
          scores in real time.
        </p>
      </div>

      {/* Two-Card Light-Mode Lobby */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Card 1: Create Battle Room */}
        <form
          onSubmit={handleCreateRoom}
          className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs lg:col-span-7"
        >
          <div className="space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF6B00]">
                <Swords className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0E1324]">
                  Create Battle Room
                </h2>
                <p className="text-xs text-slate-500">
                  Pick your exam, optional subject, and sprint length.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1324]">
                Select Exam / Course
              </label>
              <select
                value={examSlug}
                onChange={(e) => {
                  setExamSlug(e.target.value);
                  setSubject('all');
                }}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="all">All Exams Mixed</option>
                {exams.length > 0 && (
                  <optgroup label="Competitive Exams (+2 / -0.5)">
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.slug}>
                        {ex.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {courses.length > 0 && (
                  <optgroup label="University Courses (+1 / 0 Neg)">
                    {courses.map((c) => (
                      <option key={c.id} value={`university:${c.slug}`}>
                        {c.short_code || c.name} — {c.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1324]">
                Subject Filter (Optional)
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="all">All Subjects</option>
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1324]">
                Battle Length
              </label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {BATTLE_LENGTH_OPTIONS.map((opt) => {
                  const active = opt.count === battleCount;
                  return (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setBattleCount(opt.count)}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        active
                          ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00] shadow-xs'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {createError && (
              <p className="text-xs font-semibold text-rose-600">
                {createError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            <span>
              {creating ? 'Creating Battle Room...' : 'Create Battle Room →'}
            </span>
          </button>
        </form>

        {/* Card 2: Join Friend's Room */}
        <form
          onSubmit={handleJoinRoom}
          className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs lg:col-span-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3F8FF] text-[#0E1324]">
                <Users className="h-5 w-5 text-[#FF6B00]" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0E1324]">
                  Join Friend&apos;s Room
                </h2>
                <p className="text-xs text-slate-500">
                  Enter the 6-character code shared by your friend.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1324]">
                6-Character Room Code
              </label>
              <div className="relative">
                <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(normalizeRoomCode(e.target.value))
                  }
                  placeholder="E.g. K7M9P2"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-10 pr-4 font-mono text-xl font-extrabold uppercase tracking-widest text-[#0E1324] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </div>
              {joinError && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {joinError}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0E1324] px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            <span>Join Battle →</span>
          </button>
        </form>
      </div>

      {/* Your Recent Battles */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0E1324]">
            <Clock className="h-4 w-4 text-[#FF6B00]" />
            <span>Your Recent Battles</span>
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Last {recentBattles.length} rooms
          </span>
        </div>

        {recentBattles.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No battles yet. Create a room above and send the invite link to a
            friend!
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {recentBattles.map((b) => {
              const badgeClass =
                b.status === 'active'
                  ? 'bg-orange-100 text-[#FF6B00]'
                  : b.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-[#F3F8FF] text-[#0E1324]';
              const badgeLabel =
                b.status === 'active'
                  ? 'Live'
                  : b.status === 'completed'
                    ? 'Completed'
                    : 'Waiting';

              return (
                <Link
                  key={b.roomCode}
                  href={`/battle/${b.roomCode}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-[#F8FAFC] sm:px-2 sm:rounded-xl"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#0E1324] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                        {b.roomCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {b.questionCount} Qs
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-[#0E1324]">
                      {b.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {b.isFinished && (
                      <span className="font-bold text-[#0E1324]">
                        Score: {b.score} ({b.accuracy}%)
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-bold text-[#FF6B00]">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
