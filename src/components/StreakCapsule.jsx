'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame } from 'lucide-react';

const STREAK_EARNED_KEY = 'reemock_streak_just_earned';
const STREAK_PREV_KEY = 'reemock_prev_streak';
const STREAK_EVENT = 'reemock-streak-repair';

/**
 * Signals any mounted StreakCapsule across client state or route transitions
 * to run the snap-together repair glow animation.
 */
export function triggerStreakRepairSignal() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STREAK_EARNED_KEY, '1');
    window.dispatchEvent(new CustomEvent(STREAK_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export default function StreakCapsule({
  initialStreak = 0,
  initialCompletedToday = false,
  compact = false,
}) {
  const [optimisticBoost, setOptimisticBoost] = useState(false);
  const [animatingJoin, setAnimatingJoin] = useState(false);

  useEffect(() => {
    let endTimer = null;

    function checkAndAnimate() {
      try {
        const justEarned = window.sessionStorage.getItem(STREAK_EARNED_KEY) === '1';
        const prevRaw = window.sessionStorage.getItem(STREAK_PREV_KEY);
        const prevStreak = prevRaw !== null ? Number(prevRaw) : null;

        if (justEarned || (prevStreak === 0 && initialStreak >= 1)) {
          setOptimisticBoost(justEarned && initialStreak === 0);
          setAnimatingJoin(true);
          window.sessionStorage.removeItem(STREAK_EARNED_KEY);
          window.sessionStorage.setItem(
            STREAK_PREV_KEY,
            String(Math.max(1, initialStreak))
          );
          if (endTimer) window.clearTimeout(endTimer);
          endTimer = window.setTimeout(() => setAnimatingJoin(false), 1200);
          return;
        }

        window.sessionStorage.setItem(STREAK_PREV_KEY, String(initialStreak));
      } catch {
        // Ignore storage errors
      }
    }

    const startTimer = window.setTimeout(checkAndAnimate, 0);
    window.addEventListener(STREAK_EVENT, checkAndAnimate);

    return () => {
      window.clearTimeout(startTimer);
      if (endTimer) window.clearTimeout(endTimer);
      window.removeEventListener(STREAK_EVENT, checkAndAnimate);
    };
  }, [initialStreak]);

  const effectiveStreak = Math.max(
    Number(initialStreak) || 0,
    optimisticBoost ? 1 : 0
  );
  const completedToday = Boolean(initialCompletedToday || optimisticBoost);

  if (compact) {
    return (
      <Link
        href="/dashboard"
        prefetch={true}
        aria-label={
          effectiveStreak > 0
            ? `${effectiveStreak} day streak`
            : '0 day streak'
        }
        title={
          effectiveStreak > 0
            ? `${effectiveStreak} Day Practice Streak`
            : '0d — complete a mock test or practice today to start your streak'
        }
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-xs font-semibold transition ${
          effectiveStreak > 0
            ? 'border-orange-200 bg-orange-50/90 text-[#0E1324] hover:border-[#FF6B00]'
            : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-amber-300'
        } ${animatingJoin ? 'animate-streak-join' : ''}`}
      >
        <Flame
          className={`h-3.5 w-3.5 shrink-0 ${
            effectiveStreak > 0
              ? `text-[#FF6B00] ${completedToday ? 'fill-[#FF6B00]' : ''}`
              : 'text-slate-400'
          }`}
        />
        <span>{effectiveStreak}</span>
      </Link>
    );
  }

  if (effectiveStreak > 0) {
    return (
      <Link
        href="/dashboard"
        prefetch={true}
        title={
          completedToday
            ? `${effectiveStreak} Day Practice Streak active today`
            : `${effectiveStreak} Day Streak — complete a mock or practice today to keep it going`
        }
        className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-orange-200 bg-orange-50/90 px-3.5 py-1.5 text-xs font-bold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00] hover:bg-orange-100/80 ${
          animatingJoin ? 'animate-streak-join' : ''
        }`}
      >
        <span
          className={`inline-flex items-center justify-center ${
            animatingJoin ? 'animate-streak-half-left' : ''
          }`}
        >
          <Flame
            className={`h-3.5 w-3.5 text-[#FF6B00] ${
              completedToday ? 'fill-[#FF6B00]' : ''
            }`}
          />
        </span>
        <span className={animatingJoin ? 'animate-streak-half-right' : ''}>
          {compact
            ? `${effectiveStreak}d Streak`
            : `${effectiveStreak} Day Streak`}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/dashboard"
      prefetch={true}
      title="Streak broken — complete a mock test or practice today to repair your streak"
      className="group inline-flex cursor-pointer items-center whitespace-nowrap transition hover:opacity-95"
    >
      <span className="inline-flex items-center rounded-l-md border border-r-0 border-slate-300 bg-[#F8FAFC] py-1.5 pl-2.5 pr-1.5 text-slate-400 transition group-hover:border-amber-300 group-hover:text-amber-600">
        <Flame className="h-3.5 w-3.5" />
      </span>

      <svg
        width="10"
        height="26"
        viewBox="0 0 10 26"
        aria-hidden="true"
        className="-mx-[1px] shrink-0 text-slate-300 transition group-hover:text-amber-300"
      >
        <path
          d="M1 2 L5 9 L2 14 L7 20 L4 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 2 L8 9 L5 14 L9 20 L7 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="inline-flex items-center rounded-r-md border border-l-0 border-slate-300 bg-[#F8FAFC] py-1.5 pl-1.5 pr-3 text-xs font-semibold text-slate-600 transition group-hover:border-amber-300 group-hover:text-[#0E1324]">
        {compact ? '0d • Broken' : '0d • Streak Broken'}
      </span>
    </Link>
  );
}
