'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator } from 'lucide-react';
import { SPEED_MATHS_STORAGE_KEY } from '@/lib/speedMathsEngine';

export default function SpeedMathsQuickCard() {
  const [bestQpm, setBestQpm] = useState(0);
  const [runsCount, setRunsCount] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(SPEED_MATHS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const topQpm = parsed.reduce(
            (max, r) => Math.max(max, Number(r?.qpm || 0)),
            0
          );
          setBestQpm(topQpm);
          setRunsCount(parsed.length);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3F8FF] text-[#0E1324]">
          <Calculator className="h-5 w-5 text-[#FF6B00]" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0E1324]">
              Calculation Gym
            </span>
            {bestQpm > 0 ? (
              <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-bold text-[#FF6B00]">
                Best: {bestQpm} QPM
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                Zero Server Load
              </span>
            )}
          </div>
          <h2 className="mt-1 text-base font-extrabold text-[#0E1324]">
            2-Min Speed Maths Gym
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {runsCount > 0
              ? `${runsCount} recent ${runsCount === 1 ? 'drill' : 'drills'} • Practice squares, % shortcuts, BODMAS & approximation`
              : 'Drill squares, fraction %, tables, BODMAS & approximation'}
          </p>
        </div>
      </div>

      <Link
        href="/speed-maths"
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
      >
        <span>Start 2-Min Drill →</span>
      </Link>
    </div>
  );
}
