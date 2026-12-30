'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  ChevronLeft,
  Clock,
  Grid2x2,
  Languages,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
  Sun,
  X,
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
 * On mobile (< lg), uses a compact sticky top bar, ergonomic footer slot, and right-side RTL status drawer.
 */
export default function FullscreenExamShell({
  title,
  subtitle = '',
  badge = '',
  currentBadge = '',
  lang = 'en',
  onLangChange,
  timerText = '00:00',
  timerUrgent = false,
  submitLabel = 'Submit Test',
  submitting = false,
  onSubmit,
  calculatorEnabled = true,
  eyeCareWarm = false,
  onToggleEyeCare = null,
  extraHeaderActions = null,
  subHeader = null,
  footerBar = null,
  paletteSubtitle = '',
  paletteStats = { answered: 0, marked: 0, unansweredVisited: 0, notVisited: 0 },
  paletteItems = [],
  modals = null,
  children,
}) {
  const [showCalc, setShowCalc] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  // Lock background scroll & disable mobile pull-to-refresh while exam shell is mounted
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehaviorY;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehaviorY;

    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehaviorY = 'none';
    document.documentElement.style.overscrollBehaviorY = 'none';

    function syncFullscreenState() {
      setIsBrowserFullscreen(isFullscreenActive());
    }
    syncFullscreenState();
    document.addEventListener('fullscreenchange', syncFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncFullscreenState);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehaviorY = prevBodyOverscroll;
      document.documentElement.style.overscrollBehaviorY = prevHtmlOverscroll;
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

  const totalCount = paletteItems.length;
  const answeredCount = Number(paletteStats.answered ?? 0);
  const markedCount = Number(paletteStats.marked ?? 0);
  const skippedCount = Number(paletteStats.unansweredVisited ?? 0);
  const notVisitedCount = Number(paletteStats.notVisited ?? 0);
  const remainingCount = skippedCount + notVisitedCount;

  const surfaceClass = eyeCareWarm
    ? 'bg-[#FAF7F0] text-[#0E1324]'
    : 'bg-[#F8FAFC] text-[#0E1324]';
  const headerClass = eyeCareWarm
    ? 'border-[#E6DEC8] bg-[#FFFDF8] text-[#0E1324]'
    : 'border-[#E2E8F0] bg-white text-[#0E1324]';
  const controlBtnClass = eyeCareWarm
    ? 'border-[#DDD3BC] bg-[#F5F0E6] text-[#0E1324] hover:bg-[#EDE6D6]'
    : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0E1324]';

  function renderSummaryGrid() {
    return (
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="col-span-2 flex items-center justify-between rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#0E1324]">
          <span>Total Questions</span>
          <span className="font-mono font-bold">{totalCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
            Answered
          </span>
          <span className="font-mono font-bold">{answeredCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" />
            {paletteStats.wrongLabel || 'Skipped'}
          </span>
          <span className="font-mono font-bold">{skippedCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-purple-200 bg-purple-50 px-2.5 py-1.5 font-semibold text-purple-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-purple-600" />
            Marked
          </span>
          <span className="font-mono font-bold">{markedCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
            Remaining
          </span>
          <span className="font-mono font-bold">{notVisitedCount}</span>
        </div>
      </div>
    );
  }

  function renderPaletteButtons(closeOnPick = false) {
    return (
      <div className="grid grid-cols-5 gap-2">
        {paletteItems.map((item) => {
          const colorClass =
            PALETTE_STATE_CLASSES[item.state] ||
            PALETTE_STATE_CLASSES.not_visited;
          return (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => {
                item.onClick?.();
                if (closeOnPick) setDrawerOpen(false);
              }}
              className={`relative flex h-10 items-center justify-center rounded-md text-xs font-bold transition active:scale-[0.95] ${colorClass} ${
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
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden overscroll-y-none bg-white text-[#0E1324]">
      {/* Compact Sticky Top Bar */}
      <header
        className={`shrink-0 border-b ${headerClass}`}
      >
        {/* Mobile Header (< lg): Ultra-compact single row */}
        <div className="flex h-12 items-center justify-between gap-2 px-3 lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="shrink-0">
              <ReeMockLogo href="" size="sm" showText={false} />
            </div>
            <p className="truncate text-xs font-bold text-[#0E1324] sm:text-sm">
              {title}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {currentBadge && (
              <span className="rounded bg-[#FFF3EB] px-2 py-1 font-mono text-[11px] font-bold text-[#FF6B00]">
                {currentBadge}
              </span>
            )}
            <div
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs font-bold ${
                timerUrgent
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{timerText}</span>
            </div>
          </div>
        </div>

        {/* Desktop Header (lg+): Full crisp toolbar */}
        <div className="hidden items-center justify-between gap-3 px-6 py-2.5 lg:flex">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0">
              <ReeMockLogo href="" size="sm" showText={false} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-base font-bold text-[#0E1324]">
                  {title}
                </p>
                {badge && (
                  <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="truncate text-[11px] text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {extraHeaderActions}

            {onLangChange && (
              <div
                className={`inline-flex items-center rounded-md border p-0.5 ${controlBtnClass}`}
              >
                <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-[#FF6B00]" />
                <button
                  type="button"
                  onClick={() => onLangChange('en')}
                  className={`rounded px-2 py-1 text-xs font-semibold transition ${
                    lang === 'en' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onLangChange('hi')}
                  className={`rounded px-2 py-1 text-xs font-semibold transition ${
                    lang === 'hi' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              title={
                isBrowserFullscreen ? 'Exit Browser Fullscreen' : 'Enter Fullscreen'
              }
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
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
              <span>{isBrowserFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>

            {calculatorEnabled && (
              <button
                type="button"
                onClick={() => setShowCalc((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
                  showCalc
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : controlBtnClass
                }`}
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Calculator</span>
              </button>
            )}

            <div
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 font-mono text-sm font-bold ${
                timerUrgent
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{timerText}</span>
            </div>

            {onSubmit && (
              <button
                type="button"
                disabled={submitting}
                onClick={onSubmit}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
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
        </div>
      </header>

      {/* Optional Warning / Section Tabs Sub-header */}
      {subHeader}

      {/* Main Content + Desktop Fixed Right Question Palette */}
      <div className={`flex min-h-0 flex-1 flex-col lg:flex-row ${surfaceClass}`}>
        <div className="flex min-h-0 flex-1 flex-col">
          <section className="flex min-h-0 flex-1 select-none flex-col overflow-y-auto overscroll-y-contain p-4 pb-6 pr-11 sm:p-6 lg:pr-6">
            {children}
          </section>

          {/* Optional Sticky Ergonomic Bottom Action Bar */}
          {footerBar}
        </div>

        {/* Desktop Fixed Right Sidebar Palette (lg+) */}
        <aside
          className={`hidden w-80 shrink-0 flex-col border-l lg:flex ${
            eyeCareWarm
              ? 'border-[#E6DEC8] bg-[#FFFDF8]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <div className="flex-1 overflow-y-auto p-4">
            <h2 className="text-sm font-bold text-[#0E1324]">Question Palette</h2>
            {paletteSubtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{paletteSubtitle}</p>
            )}

            <div className="mt-3">{renderSummaryGrid()}</div>
            <div className="mt-4">{renderPaletteButtons(false)}</div>
          </div>
        </aside>
      </div>

      {/* Mobile Right-Side Floating Handle Button */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open question palette drawer"
        aria-expanded={drawerOpen}
        className="fixed right-0 top-1/2 z-[60] flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-md border border-r-0 border-[#FF6B00] bg-[#0E1324] px-1.5 py-2.5 text-white shadow-lg transition active:scale-95 lg:hidden"
      >
        <ChevronLeft className="h-3.5 w-3.5 text-[#FF6B00]" />
        <Grid2x2 className="h-3.5 w-3.5" />
        <span className="font-mono text-[10px] font-bold leading-none">
          {answeredCount}/{totalCount}
        </span>
      </button>

      {/* Mobile Right-to-Left Slide-Out Question Palette Drawer */}
      <div
        aria-hidden={!drawerOpen}
        className={`fixed inset-0 z-[70] lg:hidden ${
          drawerOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Semi-transparent backdrop */}
        <div
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-[#0E1324]/50 transition-opacity duration-200 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Slide-out panel (82% width, max-w-sm, full height) */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Test Progress and Question Palette"
          className={`absolute inset-y-0 right-0 flex w-[82vw] max-w-sm flex-col border-l border-[#E2E8F0] shadow-2xl transition-transform duration-200 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          } ${eyeCareWarm ? 'bg-[#FFFDF8]' : 'bg-white'}`}
        >
          {/* Drawer Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0E1324]">
                Test Progress &amp; Palette
              </h2>
              <p className="text-[11px] text-slate-500">
                Tap a number to jump instantly
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close palette drawer"
              className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[#0E1324] hover:border-[#FF6B00]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto overscroll-y-contain p-4">
            {renderSummaryGrid()}

            {/* Compact Mobile Controls (Language, Warm Paper, Calc) */}
            {(onLangChange || onToggleEyeCare || calculatorEnabled) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {onLangChange && (
                  <div className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
                    <button
                      type="button"
                      onClick={() => onLangChange('en')}
                      className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                        lang === 'en' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => onLangChange('hi')}
                      className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                        lang === 'hi' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
                      }`}
                    >
                      हिन्दी
                    </button>
                  </div>
                )}

                {onToggleEyeCare && (
                  <button
                    type="button"
                    onClick={onToggleEyeCare}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                      eyeCareWarm
                        ? 'border-[#D9C79E] bg-[#F3EBD8] text-[#0E1324]'
                        : 'border-[#E2E8F0] bg-white text-slate-700'
                    }`}
                  >
                    {eyeCareWarm ? (
                      <Sun className="h-3.5 w-3.5 text-[#FF6B00]" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
                    )}
                    <span>{eyeCareWarm ? 'Crisp White' : 'Warm Paper'}</span>
                  </button>
                )}

                {calculatorEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowCalc((prev) => !prev);
                      setDrawerOpen(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                      showCalc
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-[#E2E8F0] bg-white text-slate-700'
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    <span>Calc</span>
                  </button>
                )}
              </div>
            )}

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Questions (1 – {totalCount})
              </p>
              {renderPaletteButtons(true)}
            </div>
          </div>

          {/* Sticky Bottom Submit Section Inside Drawer */}
          {onSubmit && (
            <div className="shrink-0 space-y-2 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {remainingCount > 0 && (
                <div className="flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{remainingCount} question(s) still remaining</span>
                </div>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setDrawerOpen(false);
                  onSubmit();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>{submitLabel}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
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
