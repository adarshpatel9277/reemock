'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  Clock,
  HelpCircle,
  Play,
  Radio,
  Trophy,
} from 'lucide-react';

function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return '00d 00h 00m 00s';
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(days)}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export default function LiveTestsClient({ liveTests }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState('all');

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { liveNow, upcoming, completed } = useMemo(() => {
    const liveList = [];
    const upcomingList = [];
    const completedList = [];

    liveTests.forEach((t) => {
      const startMs = t.live_starts_at
        ? new Date(t.live_starts_at).getTime()
        : null;
      const endMs = t.live_ends_at ? new Date(t.live_ends_at).getTime() : null;

      if (startMs && nowMs < startMs) {
        upcomingList.push(t);
      } else if (endMs && nowMs > endMs) {
        completedList.push(t);
      } else {
        liveList.push(t);
      }
    });

    return {
      liveNow: liveList,
      upcoming: upcomingList,
      completed: completedList,
    };
  }, [liveTests, nowMs]);

  const showLive = tab === 'all' || tab === 'live';
  const showUpcoming = tab === 'all' || tab === 'upcoming';
  const showCompleted = tab === 'all' || tab === 'completed';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            All-India Live Tests
          </span>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Scheduled Live Mock Tests
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compete simultaneously with aspirants nationwide and climb the
            real All-India Leaderboard.
          </p>
        </div>

        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/20"
        >
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>View Global Leaderboard</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { key: 'all', label: `All (${liveTests.length})` },
          { key: 'live', label: `LIVE NOW (${liveNow.length})` },
          { key: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { key: 'completed', label: `Completed (${completed.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              tab === item.key
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {liveTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
          No All-India Live Tests scheduled right now. Check back soon or
          practice from Mock Tests!
        </div>
      ) : (
        <div className="space-y-10">
          {/* LIVE NOW */}
          {showLive && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
                <span>LIVE NOW ({liveNow.length})</span>
              </h2>
              {liveNow.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {liveNow.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between rounded-2xl border border-emerald-500/50 bg-gradient-to-b from-emerald-950/30 to-slate-900 p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                            LIVE NOW
                          </span>
                          <span className="text-xs text-slate-400">
                            {t.is_free ? 'FREE' : 'PREMIUM'}
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-white">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs font-medium text-indigo-300">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                            {t.questionCount} Qs
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-cyan-400" />
                            {t.duration_minutes} min
                          </span>
                        </div>
                        {t.live_ends_at && (
                          <p className="mt-2 text-[11px] text-amber-300">
                            Ends in: {formatCountdown(t.live_ends_at, nowMs)}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/test/${t.id}`}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                      >
                        <Play className="h-4 w-4" />
                        <span>Attempt Live Test</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-800 p-5 text-xs text-slate-400">
                  No tests are currently live at this exact moment.
                </p>
              )}
            </section>
          )}

          {/* Upcoming */}
          {showUpcoming && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <CalendarClock className="h-5 w-5 text-indigo-400" />
                <span>Upcoming ({upcoming.length})</span>
              </h2>
              {upcoming.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                    >
                      <div>
                        <span className="rounded-md bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                          UPCOMING
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-white">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs font-medium text-indigo-300">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-3 flex gap-4 text-xs text-slate-400">
                          <span>{t.questionCount} Qs</span>
                          <span>{t.duration_minutes} min</span>
                        </div>
                        <div className="mt-4 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-3">
                          <p className="text-[11px] uppercase tracking-wider text-indigo-300">
                            Starts In
                          </p>
                          <p className="mt-0.5 font-mono text-base font-bold text-white">
                            {formatCountdown(t.live_starts_at, nowMs)}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/test/${t.id}`}
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>View Waiting Room</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-800 p-5 text-xs text-slate-400">
                  No upcoming live tests scheduled right now.
                </p>
              )}
            </section>
          )}

          {/* Completed Live Tests */}
          {showCompleted && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Trophy className="h-5 w-5 text-amber-400" />
                <span>Completed Live Tests ({completed.length})</span>
              </h2>
              {completed.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {completed.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                    >
                      <div>
                        <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                          COMPLETED LIVE WINDOW
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-white">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs text-indigo-300">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-3 flex gap-4 text-xs text-slate-400">
                          <span>{t.questionCount} Qs</span>
                          <span>{t.duration_minutes} min</span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-2">
                        <Link
                          href="/leaderboard"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          <span>View Real AIR Leaderboard</span>
                        </Link>
                        <Link
                          href={`/test/${t.id}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                        >
                          <span>Practice Now</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-800 p-5 text-xs text-slate-400">
                  No completed live tests yet.
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
