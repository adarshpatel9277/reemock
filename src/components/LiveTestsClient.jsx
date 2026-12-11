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
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            All-India Live Tests
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Scheduled Live Mock Tests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compete simultaneously with aspirants nationwide and climb the
            real All-India Leaderboard.
          </p>
        </div>

        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-[#FF6B00] transition hover:bg-orange-100"
        >
          <Trophy className="h-4 w-4" />
          <span>View Global Leaderboard</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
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
                ? 'bg-[#0E1324] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0E1324]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {liveTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <EmptyStateGraphic />
          <p className="mt-3 text-sm font-semibold text-[#0E1324]">
            No All-India Live Tests scheduled right now.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Check back soon or practice from Mock Tests!
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* LIVE NOW */}
          {showLive && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0E1324]">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500" />
                <span>LIVE NOW ({liveNow.length})</span>
              </h2>
              {liveNow.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {liveNow.map((t) => (
                    <div
                      key={t.id}
                      className="flex h-full flex-col justify-between rounded-2xl border border-emerald-300 bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                            LIVE NOW
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {t.is_free ? 'FREE' : 'PREMIUM'}
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-[#0E1324]">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs font-semibold text-[#FF6B00]">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
                            {t.questionCount} Qs
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                            {t.duration_minutes} min
                          </span>
                        </div>
                        {t.live_ends_at && (
                          <p className="mt-2 text-[11px] font-semibold text-amber-700">
                            Ends in: {formatCountdown(t.live_ends_at, nowMs)}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/test/${t.id}`}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <Play className="h-4 w-4" />
                        <span>Attempt Live Test</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-xs text-slate-500">
                  No tests are currently live at this exact moment.
                </p>
              )}
            </section>
          )}

          {/* Upcoming */}
          {showUpcoming && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0E1324]">
                <CalendarClock className="h-5 w-5 text-[#FF6B00]" />
                <span>Upcoming ({upcoming.length})</span>
              </h2>
              {upcoming.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((t) => (
                    <div
                      key={t.id}
                      className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div>
                        <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          UPCOMING
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-[#0E1324]">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs font-semibold text-[#FF6B00]">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-3 flex gap-4 text-xs text-slate-500">
                          <span>{t.questionCount} Qs</span>
                          <span>{t.duration_minutes} min</span>
                        </div>
                        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B00]">
                            Starts In
                          </p>
                          <p className="mt-0.5 font-mono text-base font-extrabold text-[#0E1324]">
                            {formatCountdown(t.live_starts_at, nowMs)}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/test/${t.id}`}
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0E1324] hover:border-slate-300"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>View Waiting Room</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-xs text-slate-500">
                  No upcoming live tests scheduled right now.
                </p>
              )}
            </section>
          )}

          {/* Completed Live Tests */}
          {showCompleted && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0E1324]">
                <Trophy className="h-5 w-5 text-amber-500" />
                <span>Completed Live Tests ({completed.length})</span>
              </h2>
              {completed.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {completed.map((t) => (
                    <div
                      key={t.id}
                      className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div>
                        <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          COMPLETED LIVE WINDOW
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-[#0E1324]">
                          {t.title}
                        </h3>
                        {t.examName && (
                          <p className="mt-1 text-xs font-semibold text-[#FF6B00]">
                            {t.examName}
                          </p>
                        )}
                        <div className="mt-3 flex gap-4 text-xs text-slate-500">
                          <span>{t.questionCount} Qs</span>
                          <span>{t.duration_minutes} min</span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-2">
                        <Link
                          href="/leaderboard"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#FF6B00] hover:bg-orange-100"
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          <span>View Real AIR Leaderboard</span>
                        </Link>
                        <Link
                          href={`/test/${t.id}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <span>Practice Now</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-xs text-slate-500">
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
