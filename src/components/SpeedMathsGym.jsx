'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  Delete,
  Flame,
  History,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  generateSpeedMathsQuestion,
  SPEED_MATHS_DIFFICULTIES,
  SPEED_MATHS_MODES,
  SPEED_MATHS_STORAGE_KEY,
} from '@/lib/speedMathsEngine';

const DURATIONS = [1, 2, 3];

const CATEGORY_LABELS = Object.fromEntries(
  SPEED_MATHS_MODES.map((m) => [m.id, m.shortLabel])
);

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredDrills() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SPEED_MATHS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveStoredDrills(list) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SPEED_MATHS_STORAGE_KEY,
      JSON.stringify(list.slice(0, 10))
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export default function SpeedMathsGym() {
  // Setup configuration
  const [mode, setMode] = useState('mixed');
  const [durationMin, setDurationMin] = useState(2);
  const [difficulty, setDifficulty] = useState('exam');
  const [inputMode, setInputMode] = useState('type'); // 'type' | 'tap'
  const [autoSubmitMatch, setAutoSubmitMatch] = useState(true);

  // Drill session state
  const [phase, setPhase] = useState('setup'); // 'setup' | 'active' | 'summary'
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [currentQ, setCurrentQ] = useState(() =>
    generateSpeedMathsQuestion({ mode: 'mixed', difficulty: 'exam', index: 0 })
  );
  const [typedValue, setTypedValue] = useState('');
  const [flashState, setFlashState] = useState(null); // null | { kind: 'correct' | 'wrong', expected, shortcutHint }

  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [mistakeItems, setMistakeItems] = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [history, setHistory] = useState([]);

  const inputRef = useRef(null);
  const startMsRef = useRef(null);
  const phaseRef = useRef(phase);
  const lockedRef = useRef(false);
  const advanceTimerRef = useRef(null);
  const statsRef = useRef({
    correctCount: 0,
    wrongCount: 0,
    skippedCount: 0,
    bestStreak: 0,
    mistakeItems: [],
  });
  const configRef = useRef({ mode, durationMin, difficulty, inputMode });

  useEffect(() => {
    phaseRef.current = phase;
    configRef.current = { mode, durationMin, difficulty, inputMode };
  }, [phase, mode, durationMin, difficulty, inputMode]);

  useEffect(() => {
    statsRef.current = {
      correctCount,
      wrongCount,
      skippedCount,
      bestStreak,
      mistakeItems,
    };
  }, [correctCount, wrongCount, skippedCount, bestStreak, mistakeItems]);

  // Load localStorage history on mount cleanly
  useEffect(() => {
    const t = window.setTimeout(() => {
      setHistory(readStoredDrills());
    }, 0);
    return () => {
      window.clearTimeout(t);
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const personalBest = useMemo(() => {
    if (history.length === 0) return { qpm: 0, accuracy: 0 };
    return history.reduce(
      (acc, r) => ({
        qpm: Math.max(acc.qpm, Number(r?.qpm || 0)),
        accuracy: Math.max(acc.accuracy, Number(r?.accuracyPct || 0)),
      }),
      { qpm: 0, accuracy: 0 }
    );
  }, [history]);

  function finishDrill(finalElapsed) {
    if (phaseRef.current === 'summary') return;
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    phaseRef.current = 'summary';
    lockedRef.current = false;

    const snap = statsRef.current;
    const cfg = configRef.current;
    const safeElapsed = Math.max(1, Number(finalElapsed) || 1);
    const elapsedMin = safeElapsed / 60;
    const totalAttempted = snap.correctCount + snap.wrongCount;
    const totalSeen = totalAttempted + snap.skippedCount;
    const accuracyPct =
      totalAttempted > 0
        ? Math.round((snap.correctCount / totalAttempted) * 100)
        : 0;
    const qpm = Number((snap.correctCount / elapsedMin).toFixed(1));
    const avgSecPerQ =
      totalAttempted > 0
        ? Number((safeElapsed / totalAttempted).toFixed(1))
        : 0;

    const prevBestQpm = history.reduce(
      (max, r) => Math.max(max, Number(r?.qpm || 0)),
      0
    );
    const isNewPersonalBest = snap.correctCount >= 1 && qpm > prevBestQpm;

    const modeObj =
      SPEED_MATHS_MODES.find((m) => m.id === cfg.mode) || SPEED_MATHS_MODES[0];

    const summary = {
      modeLabel: modeObj.label,
      difficulty: cfg.difficulty,
      durationMin: cfg.durationMin,
      elapsedSeconds: safeElapsed,
      totalSolved: totalAttempted,
      totalSeen,
      correct: snap.correctCount,
      wrong: snap.wrongCount,
      skipped: snap.skippedCount,
      accuracyPct,
      qpm,
      avgSecPerQ,
      bestStreak: snap.bestStreak,
      isNewPersonalBest,
      mistakes: snap.mistakeItems,
    };

    setElapsedSeconds(safeElapsed);
    setSummaryData(summary);
    setPhase('summary');

    if (totalSeen > 0) {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        modeLabel: modeObj.shortLabel,
        difficulty: cfg.difficulty,
        qpm,
        accuracyPct,
        correct: snap.correctCount,
        wrong: snap.wrongCount,
        bestStreak: snap.bestStreak,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 10);
        saveStoredDrills(next);
        return next;
      });
    }
  }

  // Countdown timer loop during active drill
  useEffect(() => {
    if (phase !== 'active') return undefined;
    const limitSec = durationMin * 60;
    startMsRef.current = Date.now();

    const id = window.setInterval(() => {
      const elapsed = startMsRef.current
        ? Math.floor((Date.now() - startMsRef.current) / 1000)
        : 0;
      if (elapsed >= limitSec) {
        window.clearInterval(id);
        finishDrill(limitSec);
        return;
      }
      setElapsedSeconds(elapsed);
    }, 250);

    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, durationMin]);

  function loadNextQuestion(nextIndex) {
    lockedRef.current = false;
    setFlashState(null);
    setTypedValue('');
    setQuestionIdx(nextIndex);
    setCurrentQ(
      generateSpeedMathsQuestion({
        mode: configRef.current.mode,
        difficulty: configRef.current.difficulty,
        index: nextIndex,
      })
    );
    if (configRef.current.inputMode === 'type') {
      // Do not focus the input on touch devices so native mobile OS keyboards never pop up.
    }
  }

  function handleStartDrill() {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    lockedRef.current = false;
    phaseRef.current = 'active';
    configRef.current = { mode, durationMin, difficulty, inputMode };
    statsRef.current = {
      correctCount: 0,
      wrongCount: 0,
      skippedCount: 0,
      bestStreak: 0,
      mistakeItems: [],
    };

    setCorrectCount(0);
    setWrongCount(0);
    setSkippedCount(0);
    setStreak(0);
    setBestStreak(0);
    setMistakeItems([]);
    setSummaryData(null);
    setFlashState(null);
    setTypedValue('');
    setElapsedSeconds(0);
    setQuestionIdx(0);
    setCurrentQ(
      generateSpeedMathsQuestion({ mode, difficulty, index: 0 })
    );
    setPhase('active');
  }

  function submitNumericAnswer(rawVal) {
    if (phaseRef.current !== 'active' || lockedRef.current) return;
    const str = String(rawVal ?? '').trim();
    if (!str || str === '-') return;
    const num = Number(str);
    if (Number.isNaN(num)) return;

    lockedRef.current = true;
    const nextIdx = questionIdx + 1;

    if (num === currentQ.answer) {
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setCorrectCount((prev) => prev + 1);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      statsRef.current.correctCount += 1;
      statsRef.current.bestStreak = nextBest;

      setFlashState({ kind: 'correct' });
      advanceTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'active') loadNextQuestion(nextIdx);
      }, 170);
    } else {
      const record = {
        id: currentQ.id,
        prompt: currentQ.prompt,
        userAnswer: num,
        answer: currentQ.answer,
        shortcutHint: currentQ.shortcutHint,
        status: 'wrong',
      };
      setWrongCount((prev) => prev + 1);
      setStreak(0);
      setMistakeItems((prev) => [...prev, record]);
      statsRef.current.wrongCount += 1;
      statsRef.current.mistakeItems = [...statsRef.current.mistakeItems, record];

      setFlashState({
        kind: 'wrong',
        expected: currentQ.answer,
        shortcutHint: currentQ.shortcutHint,
      });
      advanceTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'active') loadNextQuestion(nextIdx);
      }, 1150);
    }
  }

  function handleSkipQuestion() {
    if (phaseRef.current !== 'active') return;
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    if (flashState?.kind === 'wrong') {
      loadNextQuestion(questionIdx + 1);
      return;
    }

    const record = {
      id: currentQ.id,
      prompt: currentQ.prompt,
      userAnswer: null,
      answer: currentQ.answer,
      shortcutHint: currentQ.shortcutHint,
      status: 'skipped',
    };
    setSkippedCount((prev) => prev + 1);
    setStreak(0);
    setMistakeItems((prev) => [...prev, record]);
    statsRef.current.skippedCount += 1;
    statsRef.current.mistakeItems = [...statsRef.current.mistakeItems, record];
    loadNextQuestion(questionIdx + 1);
  }

  function handleTypedChange(nextRaw) {
    if (phase !== 'active' || lockedRef.current) return;
    const cleaned = String(nextRaw || '').replace(/[^0-9.-]/g, '');
    setTypedValue(cleaned);

    if (
      autoSubmitMatch &&
      cleaned !== '' &&
      cleaned !== '-' &&
      cleaned !== '.' &&
      cleaned === String(currentQ.answer)
    ) {
      submitNumericAnswer(cleaned);
    }
  }

  function handleKeypadPress(key) {
    if (phase !== 'active' || lockedRef.current) return;
    if (key === 'clear') {
      handleTypedChange('');
    } else if (key === 'back') {
      handleTypedChange(typedValue.slice(0, -1));
    } else if (key === '-') {
      handleTypedChange(typedValue.startsWith('-') ? typedValue.slice(1) : `-${typedValue}`);
    } else if (key === '.') {
      if (!typedValue.includes('.')) handleTypedChange(`${typedValue}.`);
    } else {
      handleTypedChange(`${typedValue}${key}`);
    }
  }

  // Seamless desktop physical keyboard input without ever opening native mobile keyboards.
  useEffect(() => {
    if (phase !== 'active' || inputMode !== 'type') return undefined;

    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (lockedRef.current) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleTypedChange(`${typedValue}${e.key}`);
      } else if (e.key === '.') {
        e.preventDefault();
        if (!typedValue.includes('.')) handleTypedChange(`${typedValue}.`);
      } else if (e.key === '-') {
        e.preventDefault();
        handleTypedChange(
          typedValue.startsWith('-') ? typedValue.slice(1) : `-${typedValue}`
        );
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleTypedChange(typedValue.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitNumericAnswer(typedValue);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, inputMode, typedValue, currentQ, autoSubmitMatch]);

  function handleClearHistory() {
    setHistory([]);
    saveStoredDrills([]);
  }

  const remainingSeconds = Math.max(0, durationMin * 60 - elapsedSeconds);
  const attemptedTotal = correctCount + wrongCount;
  const liveAccuracyPct =
    attemptedTotal > 0 ? Math.round((correctCount / attemptedTotal) * 100) : 100;
  const avgSecPerQ =
    attemptedTotal > 0 ? (elapsedSeconds / attemptedTotal).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* SETUP OR SUMMARY OR ACTIVE DRILL */}
      {phase === 'setup' && (
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                <Calculator className="h-3.5 w-3.5" />
                <span>ZERO SERVER LOAD • SPEED MATHS GYM</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                Daily Speed Maths &amp; Calculation Gym
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Sharpen mental calculation speed across SSC, Banking, and
                Railways patterns with instant shortcut tricks and QPM tracking.
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Personal Best
              </p>
              <p className="text-base font-extrabold text-[#0E1324]">
                {personalBest.qpm} QPM &bull; {personalBest.accuracy}%
              </p>
            </div>
          </div>

          {/* Mode Selector Grid (6 modes) */}
          <div className="mt-5">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Select Drill Mode
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SPEED_MATHS_MODES.map((m) => {
                const selected = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`cursor-pointer rounded-md border p-4 text-left transition ${
                      selected
                        ? 'border-[#FF6B00] bg-[#FFF7ED] shadow-xs'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#FF6B00]/60 hover:bg-white'
                    }`}
                  >
                    <p
                      className={`text-sm font-extrabold ${
                        selected ? 'text-[#FF6B00]' : 'text-[#0E1324]'
                      }`}
                    >
                      {m.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {m.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration, Difficulty, Input Mode Controls */}
          <div className="mt-6 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Duration
              </p>
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationMin(d)}
                    className={`cursor-pointer rounded-md border px-4 py-2 text-xs font-bold transition ${
                      durationMin === d
                        ? 'border-[#0E1324] bg-[#0E1324] text-white'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]'
                    }`}
                  >
                    {d} Min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Difficulty
              </p>
              <div className="flex flex-wrap gap-2">
                {SPEED_MATHS_DIFFICULTIES.map((df) => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setDifficulty(df.id)}
                    className={`cursor-pointer rounded-md border px-3.5 py-2 text-xs font-bold transition ${
                      difficulty === df.id
                        ? 'border-[#0E1324] bg-[#0E1324] text-white'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]'
                    }`}
                  >
                    {df.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                4. Input Mode
              </p>
              <div className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setInputMode('type')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    inputMode === 'type'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  Type Answer (Fastest)
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('tap')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    inputMode === 'tap'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  4-Option Tap
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={autoSubmitMatch}
                onChange={(e) => setAutoSubmitMatch(e.target.checked)}
                className="h-4 w-4 accent-[#FF6B00]"
              />
              <span>
                Auto-Submit on Exact Match (skip pressing Enter in Type mode)
              </span>
            </label>

            <button
              type="button"
              onClick={handleStartDrill}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#FF6B00] px-6 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#EA580C]"
            >
              <Play className="h-4 w-4" />
              <span>Start {durationMin}-Min Speed Drill →</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'active' && (
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Active HUD */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-xs sm:grid-cols-6">
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Timer
              </p>
              <p
                className={`mt-0.5 inline-flex items-center gap-1 font-mono text-base font-extrabold ${
                  remainingSeconds <= 15 ? 'text-rose-600' : 'text-[#0E1324]'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>{formatClock(remainingSeconds)}</span>
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Score
              </p>
              <p className="mt-0.5 text-base font-extrabold text-[#0E1324]">
                {correctCount}
              </p>
            </div>

            <div className="rounded-md border border-orange-200 bg-[#FFF7ED] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">
                Streak
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-base font-extrabold text-[#C2410C]">
                <Flame className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>{streak} in a row</span>
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Accuracy
              </p>
              <p className="mt-0.5 text-base font-extrabold text-emerald-700">
                {liveAccuracyPct}%
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Avg Sec/Q
              </p>
              <p className="mt-0.5 text-base font-extrabold text-[#0E1324]">
                {avgSecPerQ}s
              </p>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() =>
                  finishDrill(
                    startMsRef.current
                      ? Math.max(1, Math.floor((Date.now() - startMsRef.current) / 1000))
                      : 1
                  )
                }
                className="w-full cursor-pointer rounded-md bg-[#0E1324] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                Finish Early
              </button>
            </div>
          </div>

          {/* Question Arena */}
          <div
            className={`rounded-lg border p-6 shadow-xs transition-colors sm:p-8 ${
              flashState?.kind === 'correct'
                ? 'border-emerald-400 bg-emerald-50/70'
                : flashState?.kind === 'wrong'
                  ? 'border-rose-400 bg-rose-50/70'
                  : 'border-[#E2E8F0] bg-[#FFFFFF]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded-md bg-[#F3F8FF] px-3 py-1 font-bold text-[#0E1324]">
                {CATEGORY_LABELS[currentQ.category] || 'Speed Drill'}
              </span>
              <span className="font-semibold text-slate-500">
                Q#{questionIdx + 1}
              </span>
            </div>

            <div className="my-7 text-center">
              <p className="font-mono text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
                {currentQ.prompt}
              </p>
            </div>

            {flashState?.kind === 'wrong' ? (
              <div className="mx-auto max-w-md rounded-md border border-rose-200 bg-white p-4 text-center">
                <p className="text-sm font-extrabold text-rose-700">
                  Correct Answer: {flashState.expected}
                </p>
                <p className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#FF6B00]" />
                  <span>{flashState.shortcutHint}</span>
                </p>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="cursor-pointer rounded-lg bg-[#0E1324] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Next Question →
                  </button>
                </div>
              </div>
            ) : inputMode === 'type' ? (
              <div className="mx-auto max-w-sm space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitNumericAnswer(typedValue);
                  }}
                  className="flex gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    readOnly
                    inputMode="none"
                    tabIndex={-1}
                    aria-live="polite"
                    aria-label="Speed Maths answer"
                    value={typedValue}
                    onFocus={(e) => e.target.blur()}
                    placeholder="Enter answer..."
                    className="w-full cursor-default rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center font-mono text-2xl font-extrabold text-[#0E1324] select-none focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-md bg-[#FF6B00] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#EA580C]"
                  >
                    Go
                  </button>
                </form>

                {/* Built-in Mobile On-Screen Numeric Keypad (native OS keyboard suppressed) */}
                <div className="grid grid-cols-3 gap-2 sm:hidden">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '.'].map(
                    (k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => handleKeypadPress(k)}
                        className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 text-lg font-bold text-[#0E1324] active:bg-orange-50"
                      >
                        {k}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('clear')}
                    className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 text-xs font-bold uppercase tracking-wide text-slate-600 active:bg-slate-100"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('back')}
                    aria-label="Backspace"
                    className="flex cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 text-[#0E1324] active:bg-rose-50"
                  >
                    <Delete className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => submitNumericAnswer(typedValue)}
                    className="cursor-pointer rounded-md bg-[#FF6B00] py-2.5 text-sm font-bold text-white active:bg-[#EA580C]"
                  >
                    Submit
                  </button>
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="cursor-pointer text-xs font-bold text-slate-500 hover:text-[#FF6B00]"
                  >
                    Skip Question →
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-md space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {currentQ.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => submitNumericAnswer(opt)}
                      className="cursor-pointer rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-4 font-mono text-xl font-extrabold text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="cursor-pointer text-xs font-bold text-slate-500 hover:text-[#FF6B00]"
                  >
                    Skip Question →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'summary' && summaryData && (
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span>{summaryData.modeLabel}</span>
                </span>
                {summaryData.isNewPersonalBest && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                    <Trophy className="h-3.5 w-3.5" />
                    <span>New Personal Best!</span>
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                Speed Drill Scorecard
              </h2>
              <p className="text-xs text-slate-500">
                Completed in {formatClock(summaryData.elapsedSeconds)} &bull;{' '}
                Avg {summaryData.avgSecPerQ}s per solved question
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleStartDrill}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Drill Again</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0E1324] transition hover:border-[#0E1324]"
              >
                <span>Change Mode</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">Speed (QPM)</p>
              <p className="mt-1 text-2xl font-extrabold text-[#FF6B00]">
                {summaryData.qpm}
              </p>
              <p className="text-[11px] text-slate-500">Questions / Min</p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total Solved
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                {summaryData.totalSolved}
              </p>
              <p className="text-[11px] text-slate-500">
                {summaryData.correct} Right / {summaryData.wrong} Wrong /{' '}
                {summaryData.skipped} Skip
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">Accuracy</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                {summaryData.accuracyPct}%
              </p>
              <p className="text-[11px] text-slate-500">
                {summaryData.correct} Exact Matches
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Best Combo Streak
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-[#0E1324]">
                <Flame className="h-5 w-5 text-[#FF6B00]" />
                <span>{summaryData.bestStreak}</span>
              </p>
              <p className="text-[11px] text-slate-500">Consecutive right</p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Personal Best
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                {personalBest.qpm} QPM
              </p>
              <p className="text-[11px] text-slate-500">Saved locally</p>
            </div>
          </div>

          {/* Shortcut Review List for Missed & Skipped Items */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0E1324]">
              <Lightbulb className="h-4 w-4 text-[#FF6B00]" />
              <span>
                Shortcut Review ({summaryData.mistakes.length} Wrong / Skipped)
              </span>
            </h3>

            {summaryData.mistakes.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>Clean sweep! Zero wrong or skipped questions in this sprint.</span>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {summaryData.mistakes.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#0E1324]">
                          {item.prompt}
                        </span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          Ans: {item.answer}
                        </span>
                        {item.status === 'wrong' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                            <XCircle className="h-3 w-3" /> Your: {item.userAnswer}
                          </span>
                        ) : (
                          <span className="rounded bg-slate-200 px-2 py-0.5 font-bold text-slate-700">
                            Skipped
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-slate-600">
                        <strong className="text-[#FF6B00]">Shortcut:</strong>{' '}
                        {item.shortcutHint}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Local Personal Best & Last 10 Drills Table */}
      <div className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#FF6B00]" />
            <h2 className="text-base font-extrabold text-[#0E1324]">
              Recent Speed Maths Drills (Saved Locally)
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {history.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
                <Award className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>
                  Best: {personalBest.qpm} QPM ({personalBest.accuracy}%)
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
            No completed drills yet. Run your first 1–3 minute calculation
            sprint above to track your QPM and Personal Best locally.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3 font-bold">Mode</th>
                  <th className="py-2 pr-3 font-bold">Difficulty</th>
                  <th className="py-2 pr-3 font-bold">Speed (QPM)</th>
                  <th className="py-2 pr-3 font-bold">Accuracy</th>
                  <th className="py-2 pr-3 font-bold">Right / Wrong</th>
                  <th className="py-2 font-bold">Best Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item.id} className="text-[#0E1324]">
                    <td className="py-2.5 pr-3 font-bold">{item.modeLabel}</td>
                    <td className="py-2.5 pr-3 capitalize text-slate-600">
                      {item.difficulty}
                    </td>
                    <td className="py-2.5 pr-3 font-extrabold text-[#FF6B00]">
                      {item.qpm}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                      {item.accuracyPct}%
                    </td>
                    <td className="py-2.5 pr-3">
                      {item.correct} / {item.wrong}
                    </td>
                    <td className="py-2.5 font-semibold">{item.bestStreak}</td>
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
