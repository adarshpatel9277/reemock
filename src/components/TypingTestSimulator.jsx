'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  History,
  Keyboard,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { TYPING_PASSAGES, TYPING_PRESETS } from '@/data/typingPassages';
import {
  evaluateLiveTyping,
  evaluateSscTypingSubmission,
} from '@/lib/typingEvaluator';

const HISTORY_STORAGE_KEY = 'reemock_typing_history_v1';
const QUICK_DURATIONS = [1, 2, 5, 10, 15];

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveStoredHistory(entries) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, 10))
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export default function TypingTestSimulator() {
  const [presetId, setPresetId] = useState(TYPING_PRESETS[0].id);
  const [quickLang, setQuickLang] = useState('en');
  const [quickMinutes, setQuickMinutes] = useState(5);
  const [passageId, setPassageId] = useState(TYPING_PASSAGES[0].id);

  // Practice vs Strict Exam Hall toggles
  const [modeType, setModeType] = useState('practice');
  const [disableBackspace, setDisableBackspace] = useState(false);
  const [hideLiveHighlight, setHideLiveHighlight] = useState(false);

  // Active session state
  const [typedText, setTypedText] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'completed'
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [result, setResult] = useState(null);
  const [showWordDiff, setShowWordDiff] = useState(false);
  const [diffErrorsOnly, setDiffErrorsOnly] = useState(true);
  const [history, setHistory] = useState([]);

  const passageBoxRef = useRef(null);
  const activeWordRef = useRef(null);
  const textareaRef = useRef(null);
  const typedTextRef = useRef('');
  const startMsRef = useRef(null);

  const basePreset = useMemo(
    () => TYPING_PRESETS.find((p) => p.id === presetId) || TYPING_PRESETS[0],
    [presetId]
  );

  const activeLanguage =
    presetId === 'quick_practice' ? quickLang : basePreset.language;
  const activeDurationMinutes =
    presetId === 'quick_practice' ? quickMinutes : basePreset.durationMinutes;
  const totalDurationSeconds = activeDurationMinutes * 60;

  const effectivePreset = useMemo(
    () => ({
      ...basePreset,
      language: activeLanguage,
      durationMinutes: activeDurationMinutes,
      targetWpm:
        presetId === 'quick_practice'
          ? activeLanguage === 'hi'
            ? 25
            : 30
          : basePreset.targetWpm,
    }),
    [basePreset, activeLanguage, activeDurationMinutes, presetId]
  );

  const languagePassages = useMemo(
    () => TYPING_PASSAGES.filter((p) => p.language === activeLanguage),
    [activeLanguage]
  );

  const activePassage = useMemo(
    () =>
      languagePassages.find((p) => p.id === passageId) ||
      languagePassages[0] ||
      TYPING_PASSAGES[0],
    [languagePassages, passageId]
  );

  const referenceWords = useMemo(
    () => String(activePassage?.text || '').trim().split(/\s+/).filter(Boolean),
    [activePassage]
  );

  const liveMetrics = useMemo(
    () =>
      evaluateLiveTyping(activePassage?.text || '', typedText, elapsedSeconds),
    [activePassage, typedText, elapsedSeconds]
  );

  const latestPresetRef = useRef(effectivePreset);
  const latestPassageRef = useRef(activePassage);
  const totalDurationRef = useRef(totalDurationSeconds);
  const statusRef = useRef(status);

  useEffect(() => {
    latestPresetRef.current = effectivePreset;
    latestPassageRef.current = activePassage;
    totalDurationRef.current = totalDurationSeconds;
    statusRef.current = status;
  }, [effectivePreset, activePassage, totalDurationSeconds, status]);

  // Load saved history cleanly after mount (zero SSR hydration mismatch)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHistory(readStoredHistory());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function completeTest(finalText, finalElapsed) {
    if (statusRef.current === 'completed') return;
    statusRef.current = 'completed';

    const presetSnap = latestPresetRef.current;
    const passageSnap = latestPassageRef.current;
    const evaluation = evaluateSscTypingSubmission({
      referenceText: passageSnap?.text || '',
      typedText: finalText,
      elapsedSeconds: finalElapsed,
      preset: presetSnap,
    });

    setStatus('completed');
    setElapsedSeconds(finalElapsed);
    setResult(evaluation);

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      presetLabel: presetSnap.shortLabel || presetSnap.label,
      language: presetSnap.language,
      passageTitle: passageSnap?.title || 'Typing Passage',
      netWpm: evaluation.netWpm,
      grossWpm: evaluation.grossWpm,
      keyDepressions: evaluation.keyDepressions,
      accuracyPct: evaluation.accuracyPct,
      errorPct: evaluation.errorPct,
      qualified: evaluation.qualified,
    };

    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 10);
      saveStoredHistory(next);
      return next;
    });
  }

  // Live 1-second timer interval when running
  useEffect(() => {
    if (status !== 'running') return undefined;

    const timerId = window.setInterval(() => {
      const elapsed = startMsRef.current
        ? Math.floor((Date.now() - startMsRef.current) / 1000)
        : 0;
      const limit = totalDurationRef.current;

      if (elapsed >= limit) {
        window.clearInterval(timerId);
        completeTest(typedTextRef.current, limit);
        return;
      }
      setElapsedSeconds(elapsed);
    }, 250);

    return () => window.clearInterval(timerId);
  }, [status]);

  // Smooth container-only auto-scroll tracking active word
  useEffect(() => {
    const box = passageBoxRef.current;
    const wordEl = activeWordRef.current;
    if (!box || !wordEl) return;

    const targetTop =
      wordEl.offsetTop - box.clientHeight / 2 + wordEl.offsetHeight / 2;
    const clampedTop = Math.max(0, targetTop);
    if (Math.abs(box.scrollTop - clampedTop) > 18) {
      box.scrollTo({ top: clampedTop, behavior: 'smooth' });
    }
  }, [liveMetrics.activeWordIndex]);

  function resetSession(nextPassageId = activePassage?.id) {
    statusRef.current = 'idle';
    startMsRef.current = null;
    typedTextRef.current = '';
    setTypedText('');
    setStatus('idle');
    setElapsedSeconds(0);
    setResult(null);
    setShowWordDiff(false);
    if (nextPassageId) setPassageId(nextPassageId);
    if (passageBoxRef.current) passageBoxRef.current.scrollTop = 0;
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  }

  function handleSelectPreset(nextPresetId) {
    const found =
      TYPING_PRESETS.find((p) => p.id === nextPresetId) || TYPING_PRESETS[0];
    setPresetId(nextPresetId);
    const targetLang =
      nextPresetId === 'quick_practice' ? quickLang : found.language;
    const firstMatch =
      TYPING_PASSAGES.find((p) => p.language === targetLang) ||
      TYPING_PASSAGES[0];
    resetSession(firstMatch.id);
  }

  function handleSelectQuickLang(nextLang) {
    setQuickLang(nextLang);
    const firstMatch =
      TYPING_PASSAGES.find((p) => p.language === nextLang) ||
      TYPING_PASSAGES[0];
    resetSession(firstMatch.id);
  }

  function handleSelectMode(nextMode) {
    setModeType(nextMode);
    if (nextMode === 'strict') {
      setDisableBackspace(true);
      setHideLiveHighlight(true);
    } else {
      setDisableBackspace(false);
      setHideLiveHighlight(false);
    }
  }

  function startTimerIfIdle() {
    if (statusRef.current === 'idle') {
      statusRef.current = 'running';
      startMsRef.current = Date.now();
      setStatus('running');
      setElapsedSeconds(0);
    }
  }

  function handleInputKeyDown(e) {
    if (status === 'completed') return;

    if (
      disableBackspace &&
      (e.key === 'Backspace' ||
        e.key === 'Delete' ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'))
    ) {
      e.preventDefault();
      return;
    }

    if (
      e.key.length === 1 ||
      e.key === ' ' ||
      e.key === 'Process'
    ) {
      startTimerIfIdle();
    }
  }

  function handleInputChange(e) {
    if (status === 'completed') return;
    let nextVal = e.target.value;

    // Guard backspace deletion under strict mode even via context/touch input
    if (disableBackspace && nextVal.length < typedTextRef.current.length) {
      nextVal = typedTextRef.current;
    }

    if (nextVal.length > 0) {
      startTimerIfIdle();
    }

    typedTextRef.current = nextVal;
    setTypedText(nextVal);
  }

  function handleFinishEarly() {
    if (status === 'completed') return;
    const finalElapsed = startMsRef.current
      ? Math.max(1, Math.floor((Date.now() - startMsRef.current) / 1000))
      : 1;
    completeTest(typedTextRef.current, finalElapsed);
  }

  function handleClearHistory() {
    setHistory([]);
    saveStoredHistory([]);
  }

  const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);
  const timerUrgent = status === 'running' && remainingSeconds <= 60;

  const personalBest = useMemo(() => {
    if (history.length === 0) return { wpm: 0, accuracy: 0 };
    return history.reduce(
      (best, item) => ({
        wpm: Math.max(best.wpm, Number(item.netWpm || 0)),
        accuracy: Math.max(best.accuracy, Number(item.accuracyPct || 0)),
      }),
      { wpm: 0, accuracy: 0 }
    );
  }, [history]);

  const visibleDiffItems = useMemo(() => {
    if (!result?.alignment) return [];
    return diffErrorsOnly
      ? result.alignment.filter((a) => a.kind !== 'exact')
      : result.alignment;
  }, [result, diffErrorsOnly]);

  return (
    <div className="space-y-6">
      {/* Header + Presets Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <Keyboard className="h-3.5 w-3.5" />
              <span>ZERO SERVER LOAD • OFFICIAL SSC &amp; HC SIMULATOR</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Typing Speed &amp; Accuracy Test
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Practice SSC CGL DEST, SSC CHSL, UP Police, and High Court typing
              skills locally in your browser with SSC Full &amp; Half mistake
              scoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Personal Best
              </p>
              <p className="text-sm font-extrabold text-[#0E1324]">
                {personalBest.wpm} WPM &bull; {personalBest.accuracy}%
              </p>
            </div>
          </div>
        </div>

        {/* 1-Click Exam Presets */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {TYPING_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#FF6B00] bg-[#FFF7ED] shadow-xs'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#FF6B00]/60 hover:bg-white'
                }`}
              >
                <p
                  className={`text-xs font-extrabold ${
                    active ? 'text-[#FF6B00]' : 'text-[#0E1324]'
                  }`}
                >
                  {preset.label}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {preset.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Passage Selector, Quick Practice Controls & Mode Switches */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-end gap-3">
            {presetId === 'quick_practice' && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Duration
                  </label>
                  <select
                    value={quickMinutes}
                    onChange={(e) => {
                      setQuickMinutes(Number(e.target.value));
                      resetSession();
                    }}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
                  >
                    {QUICK_DURATIONS.map((m) => (
                      <option key={m} value={m}>
                        {m} Min
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Language
                  </label>
                  <select
                    value={quickLang}
                    onChange={(e) => handleSelectQuickLang(e.target.value)}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324]"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (Unicode)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Passage ({languagePassages.length} Available)
              </label>
              <select
                value={activePassage?.id || ''}
                onChange={(e) => resetSession(e.target.value)}
                className="max-w-[280px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324] sm:max-w-xs"
              >
                {languagePassages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.examTag})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mode Toggle + Strict Exam Switches */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => handleSelectMode('practice')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  modeType === 'practice'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                Practice Mode
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('strict')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  modeType === 'strict'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                <Lock className="h-3 w-3" />
                <span>Strict Exam Hall</span>
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0E1324]">
              <input
                type="checkbox"
                checked={disableBackspace}
                onChange={(e) => setDisableBackspace(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#FF6B00]"
              />
              <span>Disable Backspace</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0E1324]">
              <input
                type="checkbox"
                checked={hideLiveHighlight}
                onChange={(e) => setHideLiveHighlight(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#FF6B00]"
              />
              <span className="inline-flex items-center gap-1">
                {hideLiveHighlight ? (
                  <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                ) : (
                  <Eye className="h-3.5 w-3.5 text-[#FF6B00]" />
                )}
                Hide Error Colors
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Live HUD Bar */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-xs sm:grid-cols-5">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Timer
          </p>
          <p
            className={`mt-0.5 inline-flex items-center gap-1.5 font-mono text-lg font-extrabold ${
              timerUrgent ? 'text-rose-600' : 'text-[#0E1324]'
            }`}
          >
            <Clock className="h-4 w-4 text-[#FF6B00]" />
            <span>{formatClock(remainingSeconds)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Live WPM
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#0E1324]">
            {liveMetrics.grossWpm}{' '}
            <span className="text-xs font-semibold text-slate-500">
              / {effectivePreset.targetWpm}+
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Key Depressions
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-[#0E1324]">
            {liveMetrics.keyDepressions}
            {effectivePreset.targetKd ? (
              <span className="text-xs font-semibold text-slate-500">
                {' '}
                / {effectivePreset.targetKd}
              </span>
            ) : null}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Live Accuracy
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-emerald-700">
            {liveMetrics.liveAccuracyPct}%
          </p>
        </div>

        <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
          <button
            type="button"
            onClick={() => resetSession()}
            title="Reset test"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-[#0E1324] transition hover:border-[#0E1324]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          {status !== 'completed' && (
            <button
              type="button"
              onClick={handleFinishEarly}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FF6B00] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
            >
              <span>Finish</span>
            </button>
          )}
        </div>
      </div>

      {/* Distraction-Free Typing Workspace OR End-of-Test Scorecard */}
      {status !== 'completed' ? (
        <div className="space-y-4">
          {/* Reference Passage Box */}
          <div
            ref={passageBoxRef}
            onCopy={(e) => e.preventDefault()}
            onCut={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            className="h-56 select-none overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs sm:h-64"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs text-slate-500">
              <span className="font-bold text-[#0E1324]">
                {activePassage?.title}
              </span>
              <span>
                {referenceWords.length} Words &bull;{' '}
                {activeLanguage === 'hi'
                  ? 'Hindi Unicode (Inscript / Mangal)'
                  : 'English Standard'}
              </span>
            </div>

            <p className="text-lg font-normal leading-relaxed tracking-wide text-[#0E1324]">
              {referenceWords.map((word, idx) => {
                const state = liveMetrics.completedStates[idx];
                const isActive = idx === liveMetrics.activeWordIndex;

                let wordClass = 'text-[#0E1324]';
                if (isActive) {
                  wordClass =
                    'rounded bg-[#F3F8FF] px-1 py-0.5 font-medium text-[#0E1324] ring-1 ring-blue-300';
                } else if (state && !hideLiveHighlight) {
                  wordClass =
                    state === 'correct'
                      ? 'rounded bg-emerald-50/80 px-0.5 text-emerald-700'
                      : 'rounded bg-rose-50 px-0.5 text-rose-700 underline decoration-rose-400';
                } else if (state && hideLiveHighlight) {
                  wordClass = 'text-slate-400';
                }

                return (
                  <span
                    key={`${idx}-${word}`}
                    ref={isActive ? activeWordRef : null}
                    className={wordClass}
                  >
                    {word}{' '}
                  </span>
                );
              })}
            </p>
          </div>

          {/* Typing Input Box */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {status === 'idle'
                  ? 'Start typing below — the countdown timer begins automatically on your very first keypress.'
                  : `Typing active • Words typed: ${liveMetrics.typedWordCount}`}
              </span>
              {disableBackspace && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                  <ShieldAlert className="h-3 w-3" />
                  Backspace Locked
                </span>
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={5}
              value={typedText}
              onKeyDown={handleInputKeyDown}
              onChange={handleInputChange}
              onPaste={(e) => e.preventDefault()}
              onDrop={(e) => e.preventDefault()}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              placeholder={
                activeLanguage === 'hi'
                  ? 'यहाँ टाइप करना शुरू करें (अपने सिस्टम की हिंदी इनपुट विधि का उपयोग करें)...'
                  : 'Click here and start typing the passage above...'
              }
              className="w-full resize-none rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-lg font-normal leading-relaxed text-[#0E1324] placeholder:text-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      ) : (
        /* SSC-Style End-of-Test Scorecard */
        result && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span>{effectivePreset.label} Evaluation</span>
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                  Official Typing Scorecard
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {activePassage?.title} &bull; Completed in{' '}
                  {formatClock(result.elapsedSeconds)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold ${
                    result.qualified
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-orange-100 text-[#C2410C]'
                  }`}
                >
                  {result.qualified ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>QUALIFIED</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      <span>NEEDS PRACTICE</span>
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => resetSession()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Practice Again</span>
                </button>
              </div>
            </div>

            {/* Headline KPI Grid */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold text-slate-500">Net WPM</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                  {result.netWpm}
                </p>
                <p className="text-[11px] text-slate-500">
                  Target: {effectivePreset.targetWpm}+ WPM
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold text-slate-500">Gross WPM</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                  {result.grossWpm}
                </p>
                <p className="text-[11px] text-slate-500">
                  (Keystrokes / 5) / Min
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Key Depressions
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                  {result.keyDepressions}
                </p>
                <p className="text-[11px] text-slate-500">
                  {effectivePreset.id === 'ssc_cgl_dest'
                    ? 'SSC DEST Req: 2,000 KD'
                    : `${result.totalWordsTyped} Words Typed`}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold text-slate-500">Accuracy</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {result.accuracyPct}%
                </p>
                <p className="text-[11px] text-slate-500">
                  {result.exactWords} exact matches
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold text-slate-500">
                  SSC Error %
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    result.errorPct <= effectivePreset.maxErrorPct
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  {result.errorPct}%
                </p>
                <p className="text-[11px] text-slate-500">
                  Max Allowed: ≤ {effectivePreset.maxErrorPct}%
                </p>
              </div>
            </div>

            {/* SSC Full vs Half Mistake Breakdown */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
                    Full Mistakes (1.0 Error Each)
                  </p>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                    {result.fullMistakes}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.omittedWords}
                    </p>
                    <p className="text-[11px] text-slate-500">Omitted</p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.wrongWords}
                    </p>
                    <p className="text-[11px] text-slate-500">Wrong / Sub</p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.extraWords}
                    </p>
                    <p className="text-[11px] text-slate-500">Extra Added</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF6B00]">
                    Half Mistakes (0.5 Error Each)
                  </p>
                  <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-[#C2410C]">
                    {result.halfMistakes} (={result.halfMistakes * 0.5} Penalty)
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.caseMistakes}
                    </p>
                    <p className="text-[11px] text-slate-500">Capitalization</p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.spacingMistakes}
                    </p>
                    <p className="text-[11px] text-slate-500">Spacing</p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
                    <p className="font-bold text-[#0E1324]">
                      {result.breakdown.punctuationMistakes}
                    </p>
                    <p className="text-[11px] text-slate-500">Punctuation</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Expandable Word-by-Word Error Review */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowWordDiff((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#0E1324] hover:text-[#FF6B00]"
                >
                  {showWordDiff ? (
                    <ChevronUp className="h-4 w-4 text-[#FF6B00]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#FF6B00]" />
                  )}
                  <span>
                    Word-by-Word Error Review (
                    {result.alignment.filter((a) => a.kind !== 'exact').length}{' '}
                    Mistakes Found)
                  </span>
                </button>

                {showWordDiff && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={diffErrorsOnly}
                      onChange={(e) => setDiffErrorsOnly(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#FF6B00]"
                    />
                    <span>Show Errors Only</span>
                  </label>
                )}
              </div>

              {showWordDiff && (
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  {visibleDiffItems.length === 0 ? (
                    <p className="text-xs font-semibold text-emerald-700">
                      Zero mistakes found across {result.totalWordsTyped} typed
                      words!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {visibleDiffItems.map((item, i) => {
                        if (item.kind === 'exact') {
                          return (
                            <span
                              key={i}
                              className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-emerald-700"
                            >
                              {item.expected}
                            </span>
                          );
                        }

                        const isHalf = item.kind.startsWith('half_');
                        const tag =
                          item.kind === 'half_case'
                            ? 'Case -0.5'
                            : item.kind === 'half_punctuation'
                              ? 'Punct -0.5'
                              : item.kind === 'half_spacing'
                                ? 'Space -0.5'
                                : item.kind === 'full_omitted'
                                  ? 'Omitted -1'
                                  : item.kind === 'full_extra'
                                    ? 'Extra -1'
                                    : 'Wrong -1';

                        return (
                          <span
                            key={i}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                              isHalf
                                ? 'border-orange-200 bg-orange-50 text-[#0E1324]'
                                : 'border-rose-200 bg-rose-50 text-[#0E1324]'
                            }`}
                          >
                            <span className="font-bold">
                              {item.expected || '(none)'}
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className="font-mono text-rose-700">
                              {item.typed || '(skipped)'}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                isHalf
                                  ? 'bg-orange-100 text-[#FF6B00]'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {tag}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* Local Personal Best & Recent 10 History Table */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#FF6B00]" />
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Recent Typing History (Saved Locally)
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {history.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                <Trophy className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>
                  Best: {personalBest.wpm} WPM ({personalBest.accuracy}%)
                </span>
              </span>
            )}
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No completed runs yet. Finish your first timed test above to save
            your Net WPM, Error %, and Personal Best locally.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3 font-bold">Preset</th>
                  <th className="py-2 pr-3 font-bold">Passage</th>
                  <th className="py-2 pr-3 font-bold">Net WPM</th>
                  <th className="py-2 pr-3 font-bold">Key Depressions</th>
                  <th className="py-2 pr-3 font-bold">Accuracy</th>
                  <th className="py-2 pr-3 font-bold">Error %</th>
                  <th className="py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id} className="text-[#0E1324]">
                    <td className="py-2.5 pr-3 font-bold">
                      {item.presetLabel}
                    </td>
                    <td className="max-w-[200px] truncate py-2.5 pr-3 text-slate-600">
                      {item.passageTitle}
                    </td>
                    <td className="py-2.5 pr-3 font-extrabold text-[#FF6B00]">
                      {item.netWpm}
                    </td>
                    <td className="py-2.5 pr-3">{item.keyDepressions}</td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                      {item.accuracyPct}%
                    </td>
                    <td className="py-2.5 pr-3">{item.errorPct}%</td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.qualified
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-orange-50 text-[#C2410C]'
                        }`}
                      >
                        <Award className="h-3 w-3" />
                        <span>
                          {item.qualified ? 'QUALIFIED' : 'NEEDS PRACTICE'}
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
