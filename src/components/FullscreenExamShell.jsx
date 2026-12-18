'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  Clock,
  Languages,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
} from 'lucide-react';
import ReeMockLogo from '@/components/ReeMockLogo';
import ExamCalculator from '@/components/ExamCalculator';
import {
  exitFullscreenSafely,
  isFullscreenActive,
  requestFullscreenSafely,
} from '@/lib/fullscreen';

const PALETTE_STATE_CLASSES = {
  locked:
    'cursor-not-allowed border border-slate-100 bg-slate-50 text-slate-300',
  marked: 'bg-purple-600 text-white hover:bg-purple-700',
  answered: 'bg-emerald-600 text-white hover:bg-emerald-700',
  wrong: 'bg-rose-600 text-white hover:bg-rose-700',
  unanswered: 'bg-rose-600 text-white hover:bg-rose-700',
  not_visited:
    'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200',
};

/**
 * Universal Fullscreen / Full-Tab CBT Exam Room shared across all tests, quizzes, and practice sets.
 */
export default function FullscreenExamShell({
  title,
  subtitle = '',
  badge = '',
  lang = 'en',
  onLangChange,
  timerText = '00:00',
  timerUrgent = false,
  submitLabel = 'Submit Test',
  submitting = false,
  onSubmit,
  calculatorEnabled = true,
  eyeCareWarm = false,
  extraHeaderActions = null,
  subHeader = null,
  paletteSubtitle = '',
  paletteStats = { answered: 0, marked: 0, unansweredVisited: 0, notVisited: 0 },
  paletteItems = [],
  modals = null,
  children,
}) {
  const [showCalc, setShowCalc] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  // Lock background page scroll while FullscreenExamShell covers the viewport
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function syncFullscreenState() {
      setIsBrowserFullscreen(isFullscreenActive());
    }
    syncFullscreenState();
    document.addEventListener('fullscreenchange', syncFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncFullscreenState);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', syncFullscreenState);
      document.removeEventListener('webkitfullscreenchange', syncFullscreenState);
      exitFullscreenSafely();
    };
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    if (isFullscreenActive()) {
      await exitFullscreenSafely();
    } else {
      await requestFullscreenSafely();
    }
  }, []);

  const surfaceClass = eyeCareWarm
    ? 'bg-[#FAF7F0] text-[#0E1324]'
    : 'bg-[#F8FAFC] text-[#0E1324]';
  const headerClass = eyeCareWarm
    ? 'border-[#E6DEC8] bg-[#FFFDF8] text-[#0E1324]'
    : 'border-[#E2E8F0] bg-white text-[#0E1324]';
  const controlBtnClass = eyeCareWarm
    ? 'border-[#DDD3BC] bg-[#F5F0E6] text-[#0E1324] hover:bg-[#EDE6D6]'
    : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0E1324]';

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden text-[#0E1324]">
      {/* TCS-Pattern Top Bar */}
      <header
        className={`shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2.5 sm:px-6 ${headerClass}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0">
            <ReeMockLogo href="" size="sm" showText={false} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-bold text-[#0E1324] sm:text-base">
                {title}
              </p>
              {badge && (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="truncate text-[11px] text-slate-500">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {extraHeaderActions}

          {/* Bilingual English / Hindi Toggle */}
          {onLangChange && (
            <div
              className={`inline-flex items-center rounded-lg border p-0.5 ${controlBtnClass}`}
            >
              <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-[#FF6B00]" />
              <button
                type="button"
                onClick={() => onLangChange('en')}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                  lang === 'en' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLangChange('hi')}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                  lang === 'hi' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                }`}
              >
                हिंदी
              </button>
            </div>
          )}

          {/* 1-Click True Browser Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleBrowserFullscreen}
            title={
              isBrowserFullscreen ? 'Exit Browser Fullscreen' : 'Enter Fullscreen'
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              isBrowserFullscreen
                ? 'border-[#0E1324] bg-[#0E1324] text-white'
                : controlBtnClass
            }`}
          >
            {isBrowserFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-[#FF6B00]" />
            )}
            <span className="hidden sm:inline">
              {isBrowserFullscreen ? 'Exit Full' : 'Fullscreen'}
            </span>
          </button>

          {/* On-Screen Exam Calculator */}
          {calculatorEnabled && (
            <button
              type="button"
              onClick={() => setShowCalc((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showCalc
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : controlBtnClass
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Calculator</span>
            </button>
          )}

          {/* Live Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
              timerUrgent
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{timerText}</span>
          </div>

          {/* Submit Test Button */}
          {onSubmit && (
            <button
              type="button"
              disabled={submitting}
              onClick={onSubmit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 sm:text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>{submitLabel}</span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Optional Warning / Section Tabs Sub-header */}
      {subHeader}

      {/* Main Two-Column Exam Room */}
      <div
        className={`flex min-h-0 flex-1 flex-col lg:flex-row ${surfaceClass}`}
      >
        <section className="flex min-h-0 flex-1 select-none flex-col justify-between overflow-y-auto p-4 sm:p-6">
          {children}
        </section>

        {/* Color-Coded Right Question Palette */}
        <aside
          className={`max-h-56 w-full shrink-0 overflow-y-auto border-t p-4 lg:max-h-none lg:w-80 lg:border-l lg:border-t-0 ${
            eyeCareWarm
              ? 'border-[#E6DEC8] bg-[#FFFDF8]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <h2 className="text-sm font-bold text-[#0E1324]">Question Palette</h2>
          {paletteSubtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{paletteSubtitle}</p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
              <span>Answered ({paletteStats.answered ?? 0})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-purple-600" />
              <span>Review ({paletteStats.marked ?? 0})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-rose-600" />
              <span>
                {paletteStats.wrongLabel || 'Unanswered'} (
                {paletteStats.unansweredVisited ?? 0})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-slate-200" />
              <span>Not Visited ({paletteStats.notVisited ?? 0})</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {paletteItems.map((item) => {
              const colorClass =
                PALETTE_STATE_CLASSES[item.state] ||
                PALETTE_STATE_CLASSES.not_visited;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={item.onClick}
                  className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${colorClass} ${
                    item.isCurrent
                      ? 'ring-2 ring-[#FF6B00] ring-offset-2 ring-offset-white'
                      : ''
                  }`}
                >
                  {item.label}
                  {item.hasDot && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Floating Exam Calculator */}
      {calculatorEnabled && showCalc && (
        <ExamCalculator
          paperWarm={eyeCareWarm}
          onClose={() => setShowCalc(false)}
        />
      )}

      {modals}
    </div>
  );
}
