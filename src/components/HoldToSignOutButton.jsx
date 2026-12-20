'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { clearStudentBrowserState } from '@/lib/clientLogout';

const HOLD_DURATION_MS = 1500;

export default function HoldToSignOutButton({
  className = '',
  idleLabel = 'Hold to Sign Out',
  holdingLabel = 'Keep holding...',
  signingOutLabel = 'Signing out...',
  hintText = 'Hold for 1.5s to sign out',
  redirectTo = '/login',
  onSignedOut,
}) {
  const router = useRouter();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const activeHoldRef = useRef(false);
  const completedRef = useRef(false);
  const startTimeRef = useRef(0);
  const rafRef = useRef(null);
  const hintTimerRef = useRef(null);

  function clearTimers() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      clearTimers();
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, []);

  async function triggerSignOut() {
    if (completedRef.current) return;
    completedRef.current = true;
    activeHoldRef.current = false;
    clearTimers();
    setProgress(100);
    setHolding(false);
    setSigningOut(true);
    setShowHint(false);

    try {
      clearStudentBrowserState();
      const supabase = createClient();
      await supabase.auth.signOut();
      onSignedOut?.();
      router.push(redirectTo);
      router.refresh();
    } catch {
      completedRef.current = false;
      setSigningOut(false);
      setProgress(0);
    }
  }

  function startHold(e) {
    if (e?.type === 'mousedown' && e.button !== 0) return;
    if (activeHoldRef.current || signingOut || completedRef.current) return;

    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }

    setShowHint(false);
    activeHoldRef.current = true;
    setHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now) => {
      if (!activeHoldRef.current || completedRef.current) return;
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setProgress(pct);

      if (elapsed >= HOLD_DURATION_MS) {
        triggerSignOut();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }

  function cancelHold() {
    if (!activeHoldRef.current || completedRef.current || signingOut) return;
    activeHoldRef.current = false;
    clearTimers();
    setHolding(false);
    setProgress(0);
    setShowHint(true);

    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = setTimeout(() => {
      setShowHint(false);
    }, 2200);
  }

  function handleKeyDown(e) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  }

  function handleKeyUp(e) {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      cancelHold();
    }
  }

  const label = signingOut
    ? signingOutLabel
    : holding
      ? holdingLabel
      : idleLabel;

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        disabled={signingOut}
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
        onTouchCancel={cancelHold}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Press and hold for 1.5 seconds to sign out"
        className={`relative select-none touch-none overflow-hidden rounded-md border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-600 transition-colors hover:border-red-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-wait ${className}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 bg-red-600 ${
            holding || signingOut
              ? 'transition-none'
              : 'transition-[width] duration-200 ease-out'
          }`}
          style={{ width: `${progress}%` }}
        />

        <span className="relative z-10 flex items-center justify-center gap-2">
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>

        <span
          aria-hidden="true"
          style={{ clipPath: `inset(0 ${100 - progress}% 0 0)` }}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 text-white"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      </button>

      {showHint && !holding && !signingOut && (
        <p className="text-center text-[11px] font-medium text-slate-500">
          {hintText}
        </p>
      )}
    </div>
  );
}
