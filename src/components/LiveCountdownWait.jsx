'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CalendarClock, Radio } from 'lucide-react';

function formatWait(targetIso, nowMs) {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return {
    diff,
    label: `${pad(days)}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`,
  };
}

export default function LiveCountdownWait({ title, startsAt }) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { diff, label } = formatWait(startsAt, nowMs);
  const isReady = diff === 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-indigo-500/40 bg-slate-900 p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
          {isReady ? (
            <Radio className="h-6 w-6 animate-pulse text-emerald-400" />
          ) : (
            <CalendarClock className="h-6 w-6" />
          )}
        </div>
        <span className="mt-4 inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
          All-India Live Test Waiting Room
        </span>
        <h1 className="mt-3 text-xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-xs text-slate-400">
          Scheduled start:{' '}
          {new Date(startsAt).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </p>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            {isReady ? 'Live Window Open!' : 'Starts In'}
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-300">
            {label}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          {isReady && (
            <button
              type="button"
              onClick={() => router.refresh()}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              Enter Live Test Now
            </button>
          )}
          <Link
            href="/live"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Live Tests</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
