'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronRight, Sparkles, X } from 'lucide-react';
import { TOTAL_MOCK_SLOTS, formatSlotCode } from '@/lib/catalogData';

const TRANSITION_OUT_MS = 155;

/**
 * Coordinates the fast 155ms zoom/fade-out followed by staggered 210ms zoom-in across explorer levels.
 */
export function useExplorerTransition() {
  const [leavingKey, setLeavingKey] = useState(null);
  const [exitingPanel, setExitingPanel] = useState(false);
  const [animSeq, setAnimSeq] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const transitionTo = useCallback((selectedKey, applyStateFn) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (selectedKey) {
      setLeavingKey(selectedKey);
      setExitingPanel(false);
    } else {
      setLeavingKey(null);
      setExitingPanel(true);
    }
    timerRef.current = window.setTimeout(() => {
      applyStateFn();
      setLeavingKey(null);
      setExitingPanel(false);
      setAnimSeq((s) => s + 1);
    }, TRANSITION_OUT_MS);
  }, []);

  return { leavingKey, exitingPanel, animSeq, transitionTo };
}

export function ExplorerBreadcrumb({ items = [], onBack = null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
      <nav
        aria-label="Explorer Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm"
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
              {isLast || !item.onClick ? (
                <span className="font-bold text-[#0E1324]">{item.label}</span>
              ) : (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="font-semibold text-slate-500 transition hover:text-[#FF6B00]"
                >
                  {item.label}
                </button>
              )}
            </span>
          );
        })}
      </nav>

      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
      )}
    </div>
  );
}

/**
 * Clean vertical list of 50 unlocked mock slots (#001 to #050) without lock icons or "Coming Soon" labels.
 */
export function MockSlotList({
  titlePrefix,
  defaultMetaText,
  slotsByNumber = {},
  onOpenEmptySlot,
}) {
  const slotNumbers = Array.from({ length: TOTAL_MOCK_SLOTS }, (_, i) => i + 1);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
        <div>
          <h2 className="text-sm font-extrabold text-[#0E1324]">
            Mock Tests (#001 – #050)
          </h2>
          <p className="text-xs text-slate-500">
            All 50 numbered practice slots open in Fullscreen CBT Exam Mode.
          </p>
        </div>
        <span className="rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
          50 Mock Slots
        </span>
      </div>

      <div className="divide-y divide-[#E2E8F0]">
        {slotNumbers.map((num, idx) => {
          const mock = slotsByNumber[num] || null;
          const qCount = Number(mock?.questionCount || 0);
          const isPopulated = Boolean(mock?.id && qCount > 0);
          const code = formatSlotCode(num);
          const displayTitle = mock?.title || `${titlePrefix} Mock ${code}`;
          const negLabel =
            mock && Number(mock.negative_marks ?? 0) === 0
              ? 'No Negative'
              : mock
                ? `-${mock.negative_marks} Negative`
                : null;

          return (
            <div
              key={num}
              style={{
                animationDelay: `${Math.min(idx * 12, 220)}ms`,
              }}
              className="animate-explorer-in flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <span
                  className={`inline-flex w-14 shrink-0 items-center justify-center rounded-xl border px-2 py-1.5 font-mono text-xs font-extrabold ${
                    isPopulated
                      ? 'border-orange-200 bg-[#FFF3EB] text-[#FF6B00]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                  }`}
                >
                  {code}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0E1324]">
                    {displayTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isPopulated
                      ? `${qCount} Qs · ${mock.duration_minutes} Min · +${mock.positive_marks} / ${negLabel}`
                      : defaultMetaText}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isPopulated && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    {qCount} Qs Ready
                  </span>
                )}

                {isPopulated ? (
                  <Link
                    href={`/test/${mock.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
                  >
                    <span>Start Mock</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenEmptySlot(num)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED] hover:text-[#FF6B00]"
                  >
                    <span>Start Mock</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EmptySlotPromptModal({
  slotNumber,
  slotLabel,
  mockOneId = null,
  practiceHref = '/practice',
  onClose,
}) {
  if (!slotNumber) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-explorer-in w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF6B00]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                Slot {formatSlotCode(slotNumber)}
              </p>
              <h3 className="text-base font-extrabold text-[#0E1324]">
                {slotLabel}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt"
            className="rounded-lg p-1 text-slate-400 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm font-medium text-[#0E1324]">
          Questions are being added to this slot — try Mock #001 or Custom
          Practice.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:text-[#0E1324]"
          >
            Close
          </button>
          {mockOneId && (
            <Link
              href={`/test/${mockOneId}`}
              className="rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Try Mock #001 →
            </Link>
          )}
          <Link
            href={practiceHref}
            className="rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
          >
            Custom Practice →
          </Link>
        </div>
      </div>
    </div>
  );
}
