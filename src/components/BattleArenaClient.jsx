'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Languages,
  Play,
  RotateCcw,
  Share2,
  Swords,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  formatBattleTime,
  sortBattleParticipants,
} from '@/lib/battleRules';
import { exitFullscreenSafely } from '@/lib/fullscreen';
import { useAccess } from '@/components/AccessProvider';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function BattleArenaClient({
  initialRoom,
  initialParticipants = [],
  initialQuestions = [],
  marking = { positive: 2, negative: 0.5, label: '+2 / -0.5' },
  currentUserId,
}) {
  const router = useRouter();
  const { openPaywall } = useAccess();

  const [room, setRoom] = useState(initialRoom);
  const [participants, setParticipants] = useState(initialParticipants);
  const [questions, setQuestions] = useState(initialQuestions);

  // Local CBT answer state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [lang, setLang] = useState('en');
  const [remainingSec, setRemainingSec] = useState(
    Number(initialRoom?.duration_seconds) || 720
  );

  // UI action states
  const [copiedLink, setCopiedLink] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rematching, setRematching] = useState(false);
  const [showSolutions, setShowSolutions] = useState(false);
  const [actionError, setActionError] = useState('');

  const answersRef = useRef({});
  const progressTimerRef = useRef(null);
  const timeoutSubmittedRef = useRef(false);
  const submitRef = useRef(null);

  const me = useMemo(
    () => participants.find((p) => p.user_id === currentUserId) || null,
    [participants, currentUserId]
  );

  const isHost = room?.host_user_id === currentUserId;
  const totalQuestions = questions.length;

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch(`/api/battle/${room.room_code}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        if (res.status === 403) {
          const data = await res.json().catch(() => null);
          if (data?.error === 'PASS_REQUIRED') {
            openPaywall({
              requiredPassKey: data.requiredPassKey || null,
              targetTitle: room?.title || 'Battle Mode',
            });
          }
        }
        return;
      }
      const data = await res.json();
      if (data?.room) setRoom(data.room);
      if (Array.isArray(data?.participants)) {
        setParticipants(data.participants);
      }
      if (Array.isArray(data?.questions)) {
        setQuestions(data.questions);
      }
    } catch {
      // Ignore transient poll hiccup
    }
  }, [room.room_code, room?.title, openPaywall]);

  useEffect(() => {
    return () => {
      exitFullscreenSafely();
    };
  }, []);

  // Supabase Realtime subscription + 3-second fallback poll while room isn't completed
  useEffect(() => {
    if (room?.status === 'completed') return undefined;

    const supabase = createClient();
    const channel = supabase
      .channel(`battle-room-${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'battle_rooms',
          filter: `id=eq.${room.id}`,
        },
        () => {
          refreshState();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'battle_participants',
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          refreshState();
        }
      )
      .subscribe();

    const pollId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshState();
    }, 5000);

    return () => {
      window.clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [room.id, room?.status, refreshState]);

  async function handleSubmitBattle() {
    if (submitting || me?.is_finished) return;
    setSubmitting(true);
    setActionError('');

    try {
      const startedMs = room?.started_at
        ? new Date(room.started_at).getTime()
        : Date.now();
      const timeTakenSeconds = Math.max(
        1,
        Math.min(
          Number(room?.duration_seconds) || 720,
          Math.floor((Date.now() - startedMs) / 1000)
        )
      );

      const res = await fetch(`/api/battle/${room.room_code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          answers: answersRef.current,
          timeTakenSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not submit battle.');
      }
      if (data?.room) setRoom(data.room);
      if (Array.isArray(data?.participants)) {
        setParticipants(data.participants);
      }
      if (Array.isArray(data?.questions)) {
        setQuestions(data.questions);
      }
      exitFullscreenSafely();
    } catch (err) {
      setActionError(err.message || 'Submit failed. Please retry.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    submitRef.current = handleSubmitBattle;
  });

  // Countdown timer synced to started_at + duration_seconds during State 2
  useEffect(() => {
    if (room?.status !== 'active' || me?.is_finished) return undefined;

    const durationSec = Number(room.duration_seconds) || 720;
    const startedMs = room.started_at
      ? new Date(room.started_at).getTime()
      : Date.now();
    const endMs = startedMs + durationSec * 1000;

    const tick = () => {
      const left = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0 && !timeoutSubmittedRef.current) {
        timeoutSubmittedRef.current = true;
        submitRef.current?.();
      }
    };

    const initTimer = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
    };
  }, [room?.status, room?.started_at, room?.duration_seconds, me?.is_finished]);

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        window.clearTimeout(progressTimerRef.current);
      }
    };
  }, []);

  function getInviteUrl() {
    if (typeof window !== 'undefined' && window.location.origin) {
      return `${window.location.origin}/battle/${room.room_code}`;
    }
    return `https://reemock.vercel.app/battle/${room.room_code}`;
  }

  async function handleCopyInvite() {
    const url = getInviteUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  }

  function handleShareWhatsAppInvite() {
    const url = getInviteUrl();
    const msg = `Join my live ReeMock 1v1 Battle Room (${room.room_code}) — ${room.title}! Open here: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  async function handleHostStart() {
    if (!isHost || starting) return;
    setStarting(true);
    setActionError('');
    try {
      const res = await fetch(`/api/battle/${room.room_code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: room?.title || 'Battle Mode',
        });
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Could not start battle.');
      }
      if (data?.room) setRoom(data.room);
      if (Array.isArray(data?.participants)) {
        setParticipants(data.participants);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to start room.');
    } finally {
      setStarting(false);
    }
  }

  function scheduleProgressSync(nextAnswers) {
    const answeredCount = Object.values(nextAnswers).filter(
      (v) => v !== null && v !== undefined
    ).length;

    setParticipants((prev) =>
      prev.map((p) =>
        p.user_id === currentUserId ? { ...p, answered_count: answeredCount } : p
      )
    );

    if (progressTimerRef.current) window.clearTimeout(progressTimerRef.current);
    progressTimerRef.current = window.setTimeout(() => {
      fetch(`/api/battle/${room.room_code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'progress', answeredCount }),
      }).catch(() => {});
    }, 350);
  }

  function handleSelectOption(questionId, optIdx) {
    const next = { ...answersRef.current, [questionId]: optIdx };
    answersRef.current = next;
    setAnswers(next);
    scheduleProgressSync(next);
  }

  function handleClearAnswer(questionId) {
    const next = { ...answersRef.current };
    delete next[questionId];
    answersRef.current = next;
    setAnswers(next);
    scheduleProgressSync(next);
  }

  async function handleRematch() {
    if (rematching) return;
    setRematching(true);
    setActionError('');
    try {
      const res = await fetch('/api/battle/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examSlug: room.exam_slug || 'all',
          subject: room.subject || 'all',
          count: totalQuestions || 15,
          durationSeconds: room.duration_seconds || 720,
          title: room.title,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: room?.title || 'Battle Mode',
        });
        setRematching(false);
        return;
      }
      if (!res.ok || !data?.roomCode) {
        throw new Error(data?.error || 'Could not create rematch room.');
      }
      router.push(`/battle/${data.roomCode}`);
    } catch (err) {
      setActionError(err.message || 'Rematch creation failed.');
      setRematching(false);
    }
  }

  function handleShareResultWhatsApp(ranked) {
    const url = getInviteUrl();
    const winner = ranked[0];
    const myRank = ranked.findIndex((p) => p.user_id === currentUserId) + 1;
    const msg = `ReeMock Battle Result (${room.room_code}): ${winner?.display_name} scored ${winner?.score} (${winner?.accuracy}% accuracy). My Rank: #${myRank || 1}! Challenge me here: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  // ==================== STATE 1: WAITING ROOM ====================
  if (room?.status === 'waiting') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/battle"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#FF6B00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Lobby</span>
          </Link>
          <span className="rounded-md bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
            {totalQuestions} Qs &bull; {Math.round((room.duration_seconds || 720) / 60)} Min &bull; Marking {marking.label}
          </span>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs sm:p-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <Swords className="h-3.5 w-3.5" />
              <span>WAITING ROOM</span>
            </span>
            <h1 className="mt-2.5 text-xl font-extrabold text-[#0E1324] sm:text-2xl">
              {room.title}
            </h1>

            {/* Copyable 6-Digit Room Code */}
            <div className="mt-5 inline-flex flex-col items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-8 py-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Room Code
              </span>
              <span className="mt-1 select-all font-mono text-3xl font-extrabold tracking-widest text-[#0E1324]">
                {room.room_code}
              </span>
            </div>

            {/* Invite Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">Invite Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#FF6B00]" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShareWhatsAppInvite}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Share2 className="h-4 w-4" />
                <span>Share on WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Live Joined Challengers */}
          <div className="mt-7 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0E1324]">
                <Users className="h-4 w-4 text-[#FF6B00]" />
                <span>Joined Challengers ({participants.length}/10)</span>
              </h2>
              <span className="text-[11px] font-semibold text-emerald-700">
                Live sync active
              </span>
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {participants.map((p) => {
                const isMe = p.user_id === currentUserId;
                const isPlayerHost = p.user_id === room.host_user_id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-md border px-4 py-3 text-sm ${
                      isMe
                        ? 'border-[#FF6B00]/50 bg-[#FFF7ED]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="font-bold text-[#0E1324]">
                      {p.display_name}
                      {isMe ? ' (You)' : ''}
                    </span>
                    {isPlayerHost ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#0E1324] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Crown className="h-3 w-3 text-[#FF6B00]" /> Host
                      </span>
                    ) : (
                      <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        Ready
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {actionError && (
            <p className="mt-4 text-center text-xs font-semibold text-rose-600">
              {actionError}
            </p>
          )}

          {/* Host Start vs Guest Wait */}
          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            {isHost ? (
              <button
                type="button"
                disabled={starting}
                onClick={handleHostStart}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#FF6B00] px-7 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                <span>
                  {starting ? 'Starting Battle...' : 'Start Battle Now →'}
                </span>
              </button>
            ) : (
              <p className="inline-flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-xs font-bold text-slate-600">
                <Clock className="h-4 w-4 text-[#FF6B00]" />
                <span>Waiting for host to start the battle...</span>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== STATE 2: LIVE BATTLE CBT ====================
  if (room?.status === 'active' && !me?.is_finished) {
    const activeQ = questions[currentIdx] || null;
    const qText = activeQ
      ? lang === 'hi' && activeQ.question_hi
        ? activeQ.question_hi
        : activeQ.question_en || activeQ.question_hi
      : '';
    const qOpts = activeQ
      ? lang === 'hi' &&
        Array.isArray(activeQ.options_hi) &&
        activeQ.options_hi.some(Boolean)
        ? activeQ.options_hi
        : Array.isArray(activeQ.options_en)
          ? activeQ.options_en
          : []
      : [];
    const qPassage = activeQ
      ? lang === 'hi' && activeQ.passage_hi
        ? activeQ.passage_hi
        : activeQ.passage_en || activeQ.passage_hi
      : '';

    return (
      <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FFFFFF] text-[#0E1324]">
        {/* Top Battle Header */}
        <div className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#FFFFFF]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B00]">
                Room {room.room_code} &bull; {marking.label}
              </p>
              <h1 className="text-sm font-extrabold text-[#0E1324] sm:text-base">
                {room.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Active Battle EN / HI Toggle */}
              <div className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                <Languages className="ml-1.5 h-3.5 w-3.5 text-[#FF6B00]" />
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    lang === 'en'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('hi')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    lang === 'hi'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  हिन्दी
                </button>
              </div>

              <div
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-extrabold ${
                  remainingSec <= 60
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                }`}
              >
                <Clock className="h-4 w-4 text-[#FF6B00]" />
                <span>{formatBattleTime(remainingSec)}</span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitBattle}
                className="cursor-pointer rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Battle'}
              </button>
            </div>
          </div>

          {/* Live Opponent Progress Strip */}
          <div className="border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4">
              {participants.map((p) => {
                const count = p.is_finished
                  ? totalQuestions
                  : Number(p.answered_count || 0);
                const pct =
                  totalQuestions > 0
                    ? Math.min(100, Math.round((count / totalQuestions) * 100))
                    : 0;
                const isMe = p.user_id === currentUserId;
                return (
                  <div
                    key={p.id}
                    className="flex min-w-[160px] flex-1 items-center gap-2 text-xs"
                  >
                    <span className="truncate font-bold text-[#0E1324]">
                      {p.display_name}
                      {isMe ? ' (You)' : ''}:
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          p.is_finished ? 'bg-emerald-600' : 'bg-[#FF6B00]'
                        }`}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {p.is_finished ? 'Done' : `${count}/${totalQuestions}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main CBT Canvas + Question Navigator */}
        <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {activeQ ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs">
                  <span className="font-extrabold text-[#0E1324]">
                    Question {currentIdx + 1} of {totalQuestions}
                  </span>
                  <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 font-bold text-[#0E1324]">
                    {activeQ.subject || activeQ.section_name || 'General'}
                  </span>
                </div>

                {qPassage && (
                  <div className="mb-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-slate-700">
                    {qPassage}
                  </div>
                )}

                <h2 className="whitespace-pre-line text-base font-bold leading-relaxed text-[#0E1324] sm:text-lg">
                  {qText}
                </h2>

                <div className="mt-5 space-y-2.5">
                  {qOpts.map((optText, idx) => {
                    const selected = answers[activeQ.id] === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(activeQ.id, idx)}
                        className={`flex w-full cursor-pointer items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition ${
                          selected
                            ? 'border-[#FF6B00] bg-[#FFF7ED] font-semibold text-[#0E1324]'
                            : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0E1324] hover:border-[#FF6B00]/60 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                            selected
                              ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                          }`}
                        >
                          {OPTION_LETTERS[idx] || idx + 1}
                        </span>
                        <span className="leading-relaxed">{optText}</span>
                      </button>
                    );
                  })}
                </div>

                {actionError && (
                  <p className="mt-4 text-xs font-semibold text-rose-600">
                    {actionError}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0E1324] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearAnswer(activeQ.id)}
                      className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-slate-300"
                    >
                      Clear
                    </button>
                  </div>

                  {currentIdx + 1 < totalQuestions ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <span>Save &amp; Next</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitBattle}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-60"
                    >
                      <span>{submitting ? 'Submitting...' : 'Submit Battle'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Question Navigator Pills */}
          <div className="lg:col-span-4">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0E1324]">
                Question Navigator
              </h3>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const answered =
                    answers[q.id] !== undefined && answers[q.id] !== null;
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 cursor-pointer rounded-lg border text-xs font-bold transition ${
                        active
                          ? 'border-[#0E1324] bg-[#0E1324] text-white'
                          : answered
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                            : 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#FF6B00]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STATE 3: HEAD-TO-HEAD SCORECARD ====================
  const rankedParticipants = sortBattleParticipants(participants);
  const topWinner = rankedParticipants[0] || null;
  const anyStillPlaying = participants.some((p) => !p.is_finished);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Winner Banner */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                <Trophy className="h-3.5 w-3.5" />
                <span>BATTLE SCORECARD &bull; ROOM {room.room_code}</span>
              </span>
              {anyStillPlaying && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                  <Clock className="h-3 w-3 text-[#FF6B00]" />
                  <span>Waiting for opponents to finish...</span>
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#0E1324]">
              {topWinner
                ? `Winner: ${topWinner.display_name}${
                    topWinner.user_id === currentUserId ? ' (You)' : ''
                  }`
                : room.title}
            </h1>
            {topWinner && (
              <p className="mt-1 text-xs text-slate-600">
                Top Score: <strong>{topWinner.score}</strong> &bull; Accuracy:{' '}
                <strong>{topWinner.accuracy}%</strong> &bull; Marking:{' '}
                {marking.label}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleShareResultWhatsApp(rankedParticipants)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share Result on WhatsApp</span>
            </button>

            <button
              type="button"
              disabled={rematching}
              onClick={handleRematch}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{rematching ? 'Creating...' : 'Rematch (New Room)'}</span>
            </button>

            <Link
              href="/battle"
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0E1324] hover:border-[#0E1324]"
            >
              <span>Battle Lobby</span>
            </Link>
          </div>
        </div>

        {actionError && (
          <p className="mt-3 text-xs font-semibold text-rose-600">
            {actionError}
          </p>
        )}

        {/* Comparison Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3 font-bold">Rank</th>
                <th className="py-2.5 pr-3 font-bold">Player</th>
                <th className="py-2.5 pr-3 font-bold">Score</th>
                <th className="py-2.5 pr-3 font-bold">Correct / Wrong</th>
                <th className="py-2.5 pr-3 font-bold">Accuracy</th>
                <th className="py-2.5 pr-3 font-bold">Time Taken</th>
                <th className="py-2.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankedParticipants.map((p, idx) => {
                const isMe = p.user_id === currentUserId;
                return (
                  <tr
                    key={p.id}
                    className={isMe ? 'bg-[#FFF7ED]/70 font-semibold' : ''}
                  >
                    <td className="py-3 pr-3 font-extrabold text-[#0E1324]">
                      #{idx + 1}
                    </td>
                    <td className="py-3 pr-3 font-bold text-[#0E1324]">
                      {p.display_name}
                      {isMe ? ' (You)' : ''}
                    </td>
                    <td className="py-3 pr-3 font-extrabold text-[#FF6B00]">
                      {Number(p.score || 0)}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-bold text-emerald-700">
                        {p.correct_count}
                      </span>{' '}
                      /{' '}
                      <span className="font-bold text-rose-600">
                        {p.wrong_count}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-semibold">
                      {Number(p.accuracy || 0)}%
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs">
                      {p.is_finished
                        ? formatBattleTime(p.time_taken_seconds)
                        : '—'}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          p.is_finished
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#F3F8FF] text-[#0E1324]'
                        }`}
                      >
                        {p.is_finished ? 'Finished' : 'Playing...'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Bilingual Solution Review */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowSolutions((s) => !s)}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-extrabold text-[#0E1324] hover:text-[#FF6B00]"
          >
            {showSolutions ? (
              <ChevronUp className="h-4 w-4 text-[#FF6B00]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#FF6B00]" />
            )}
            <span>Bilingual Solution Review ({totalQuestions} Questions)</span>
          </button>

          {showSolutions && (
            <div className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <Languages className="ml-1.5 h-3.5 w-3.5 text-[#FF6B00]" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  lang === 'en' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  lang === 'hi' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                }`}
              >
                हिन्दी
              </button>
            </div>
          )}
        </div>

        {showSolutions && (
          <div className="mt-5 space-y-4">
            {questions.map((q, qIdx) => {
              const qText =
                lang === 'hi' && q.question_hi
                  ? q.question_hi
                  : q.question_en || q.question_hi;
              const opts =
                lang === 'hi' &&
                Array.isArray(q.options_hi) &&
                q.options_hi.some(Boolean)
                  ? q.options_hi
                  : Array.isArray(q.options_en)
                    ? q.options_en
                    : [];
              const exp =
                lang === 'hi' && q.explanation_hi
                  ? q.explanation_hi
                  : q.explanation_en || q.explanation_hi;
              const picked = answers[q.id];
              const correctOpt = Number(q.correct_option);

              return (
                <div
                  key={q.id}
                  className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0E1324]">
                      Question {qIdx + 1}
                    </span>
                    {picked === undefined || picked === null ? (
                      <span className="rounded bg-slate-200 px-2 py-0.5 font-bold text-slate-700">
                        Not Answered
                      </span>
                    ) : Number(picked) === correctOpt ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                        <XCircle className="h-3 w-3" /> Wrong
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm font-bold text-[#0E1324]">
                    {qText}
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {opts.map((optText, oIdx) => {
                      const isCorrect = oIdx === correctOpt;
                      const isWrongPick =
                        picked !== undefined &&
                        picked !== null &&
                        Number(picked) === oIdx &&
                        !isCorrect;

                      return (
                        <div
                          key={oIdx}
                          className={`rounded-lg border px-3 py-2 text-xs ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                              : isWrongPick
                                ? 'border-rose-300 bg-rose-50 font-semibold text-rose-800'
                                : 'border-[#E2E8F0] bg-white text-slate-700'
                          }`}
                        >
                          {OPTION_LETTERS[oIdx] || oIdx + 1}. {optText}
                        </div>
                      );
                    })}
                  </div>

                  {exp && (
                    <p className="mt-3 rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs leading-relaxed text-slate-700">
                      <strong className="text-[#0E1324]">Explanation:</strong>{' '}
                      {exp}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
