'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bookmark,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  Languages,
  Maximize2,
  Moon,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Sun,
  Swords,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import ExamCalculator from '@/components/ExamCalculator';

const MAX_TAB_WARNINGS = 3;
const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function formatSeconds(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
      2,
      '0'
    )}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function subscribeStorage(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

const FONT_SIZE_CLASSES = {
  sm: { question: 'text-sm', option: 'text-sm' },
  base: { question: 'text-base', option: 'text-base' },
  lg: { question: 'text-lg', option: 'text-lg' },
};

export default function CbtTestEngine({
  test,
  questions,
  userId,
  initialLang = 'en',
  initialBookmarkedIds = [],
  isReattempt = false,
  challengeSummary = null,
}) {
  const router = useRouter();
  const totalDurationSec = (test.duration_minutes || 60) * 60;
  const draftKey = `nullmock_draft_${test.id}`;

  const [mountNow] = useState(() => Date.now());
  const [started, setStarted] = useState(false);
  const [lang, setLang] = useState(initialLang === 'hi' ? 'hi' : 'en');
  const [fontSize, setFontSize] = useState('base');
  const [eyeCareLight, setEyeCareLight] = useState(false);
  const [showCalc, setShowCalc] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(totalDurationSec);
  const [selectedMap, setSelectedMap] = useState({});
  const [reviewMap, setReviewMap] = useState({});
  const [visitedMap, setVisitedMap] = useState(() =>
    questions.length > 0 ? { [questions[0].id]: true } : {}
  );
  const [questionTimeMap, setQuestionTimeMap] = useState({});
  const [bookmarkedSet, setBookmarkedSet] = useState(
    () => new Set(initialBookmarkedIds)
  );
  const [tabWarnings, setTabWarnings] = useState(0);
  const [showFullscreenModal, setShowFullscreenModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [savedLabel, setSavedLabel] = useState('');

  const startedAtRef = useRef(new Date().toISOString());
  const activeTickQuestionRef = useRef(questions[0]?.id ?? null);
  const hasAutoSubmittedRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const draftSnapshotRef = useRef({
    answers: {},
    marked: {},
    currentIndex: 0,
    timeLeft: totalDurationSec,
    lang: initialLang === 'hi' ? 'hi' : 'en',
  });

  // Read saved draft safely from localStorage without SSR mismatch or effect setState
  const draftRaw = useSyncExternalStore(
    subscribeStorage,
    () => {
      if (isReattempt) return null;
      try {
        return window.localStorage.getItem(draftKey);
      } catch {
        return null;
      }
    },
    () => null
  );

  const savedDraft = useMemo(() => {
    if (!draftRaw || isReattempt) return null;
    try {
      const parsed = JSON.parse(draftRaw);
      if (
        parsed &&
        typeof parsed.savedAt === 'number' &&
        mountNow - parsed.savedAt < DRAFT_MAX_AGE_MS &&
        typeof parsed.timeLeft === 'number' &&
        parsed.timeLeft > 0
      ) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }, [draftRaw, isReattempt, mountNow]);

  const sections = useMemo(() => {
    const seen = [];
    const map = {};
    questions.forEach((q, idx) => {
      const sec = q.section_name || 'General';
      if (!map[sec]) {
        map[sec] = idx;
        seen.push(sec);
      }
    });
    return seen.map((name) => ({ name, firstIndex: map[name] }));
  }, [questions]);

  const currentQuestion = questions[currentIndex] ?? null;

  useEffect(() => {
    activeTickQuestionRef.current = currentQuestion?.id ?? null;
  }, [currentQuestion?.id]);

  useEffect(() => {
    draftSnapshotRef.current = {
      answers: selectedMap,
      marked: reviewMap,
      currentIndex,
      timeLeft: secondsLeft,
      lang,
    };
  }, [selectedMap, reviewMap, currentIndex, secondsLeft, lang]);

  const persistDraft = useCallback(
    (overrides = {}) => {
      if (isReattempt) return;
      try {
        const nextPayload = {
          ...draftSnapshotRef.current,
          ...overrides,
          savedAt: Date.now(),
        };
        window.localStorage.setItem(draftKey, JSON.stringify(nextPayload));
        setSavedLabel('Saved');
      } catch {
        // Ignore storage quota or private-mode errors
      }
    },
    [draftKey, isReattempt]
  );

  const clearDraft = useCallback(() => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Ignore storage errors
    }
  }, [draftKey]);

  const requestFullscreenSafely = useCallback(async () => {
    try {
      if (
        typeof document !== 'undefined' &&
        document.documentElement?.requestFullscreen &&
        !document.fullscreenElement
      ) {
        await document.documentElement.requestFullscreen();
        wasFullscreenRef.current = true;
      }
    } catch {
      // Graceful fallback if browser blocks fullscreen
    }
  }, []);

  const startFreshTest = useCallback(async () => {
    clearDraft();
    startedAtRef.current = new Date().toISOString();
    setSelectedMap({});
    setReviewMap({});
    setCurrentIndex(0);
    setSecondsLeft(totalDurationSec);
    setVisitedMap(questions.length > 0 ? { [questions[0].id]: true } : {});
    setTabWarnings(0);
    setStarted(true);
    if (!isReattempt) {
      await requestFullscreenSafely();
    }
  }, [clearDraft, totalDurationSec, questions, isReattempt, requestFullscreenSafely]);

  const resumeSavedDraft = useCallback(async () => {
    if (!savedDraft) {
      await startFreshTest();
      return;
    }

    const restoredAnswers = savedDraft.answers || {};
    const restoredMarked = savedDraft.marked || {};
    const safeIdx = Math.min(
      Math.max(0, Number(savedDraft.currentIndex || 0)),
      Math.max(0, questions.length - 1)
    );
    const initialVisited = {};
    Object.keys(restoredAnswers).forEach((qId) => {
      initialVisited[qId] = true;
    });
    if (questions[safeIdx]?.id) {
      initialVisited[questions[safeIdx].id] = true;
    }

    startedAtRef.current = new Date().toISOString();
    setSelectedMap(restoredAnswers);
    setReviewMap(restoredMarked);
    setCurrentIndex(safeIdx);
    setSecondsLeft(Math.min(totalDurationSec, Math.max(1, savedDraft.timeLeft)));
    setLang(savedDraft.lang === 'hi' ? 'hi' : 'en');
    setVisitedMap(initialVisited);
    setSavedLabel('Restored');
    setStarted(true);
    if (!isReattempt) {
      await requestFullscreenSafely();
    }
  }, [savedDraft, startFreshTest, questions, totalDurationSec, isReattempt, requestFullscreenSafely]);

  const handleSubmitTest = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    setShowFullscreenModal(false);

    try {
      const timeSpentSeconds = Math.max(0, totalDurationSec - secondsLeft);
      const answers = questions.map((q) => ({
        question_id: q.id,
        selected_option:
          selectedMap[q.id] !== undefined ? selectedMap[q.id] : null,
        is_marked_for_review: Boolean(reviewMap[q.id]),
        time_spent_seconds: questionTimeMap[q.id] || 0,
      }));

      const res = await fetch('/api/test/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: test.id,
          startedAt: startedAtRef.current,
          timeSpentSeconds,
          answers,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setSubmitError(payload.error || 'Failed to submit test.');
        setSubmitting(false);
        return;
      }

      clearDraft();
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }

      router.replace(`/test/${test.id}/result/${payload.attemptId}`);
    } catch {
      setSubmitError('Network error while submitting test. Please try again.');
      setSubmitting(false);
    }
  }, [
    submitting,
    totalDurationSec,
    secondsLeft,
    questions,
    selectedMap,
    reviewMap,
    questionTimeMap,
    test.id,
    clearDraft,
    router,
  ]);

  // Fullscreen exit monitor (active non-reattempt tests)
  useEffect(() => {
    if (!started || submitting || isReattempt) return undefined;

    function handleFullscreenChange() {
      if (document.fullscreenElement) {
        wasFullscreenRef.current = true;
        setShowFullscreenModal(false);
      } else if (wasFullscreenRef.current) {
        setShowFullscreenModal(true);
      }
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [started, submitting, isReattempt]);

  // Strict Anti-Cheat: visibilitychange, contextmenu, copy/cut/paste/view-source shortcuts
  useEffect(() => {
    if (!started || submitting) return undefined;

    function handleVisibilityChange() {
      if (document.hidden) {
        setTabWarnings((count) => count + 1);
      }
    }

    function handleContextMenu(e) {
      e.preventDefault();
    }

    function handleKeyDown(e) {
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'c' || key === 'v' || key === 'x' || key === 'u') {
          e.preventDefault();
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [started, submitting]);

  // Auto-submit when MAX_TAB_WARNINGS reached
  useEffect(() => {
    if (
      started &&
      tabWarnings >= MAX_TAB_WARNINGS &&
      !hasAutoSubmittedRef.current &&
      questions.length > 0
    ) {
      hasAutoSubmittedRef.current = true;
      handleSubmitTest();
    }
  }, [started, tabWarnings, questions.length, handleSubmitTest]);

  // Live countdown timer + per-question time tracker (only when started)
  useEffect(() => {
    if (!started || questions.length === 0) return undefined;
    const timer = setInterval(() => {
      const activeId = activeTickQuestionRef.current;
      if (activeId) {
        setQuestionTimeMap((prev) => ({
          ...prev,
          [activeId]: (prev[activeId] || 0) + 1,
        }));
      }

      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [started, questions.length]);

  // Auto-save draft every 15 seconds while active
  useEffect(() => {
    if (!started || submitting || isReattempt) return undefined;
    const interval = setInterval(() => {
      persistDraft();
    }, 15000);
    return () => clearInterval(interval);
  }, [started, submitting, isReattempt, persistDraft]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (
      started &&
      secondsLeft === 0 &&
      !hasAutoSubmittedRef.current &&
      questions.length > 0
    ) {
      hasAutoSubmittedRef.current = true;
      handleSubmitTest();
    }
  }, [started, secondsLeft, questions.length, handleSubmitTest]);

  function selectOption(questionId, optionIndex) {
    const nextAnswers = { ...selectedMap, [questionId]: optionIndex };
    setSelectedMap(nextAnswers);
    persistDraft({ answers: nextAnswers });
  }

  function clearResponse() {
    if (!currentQuestion) return;
    const nextAnswers = { ...selectedMap };
    delete nextAnswers[currentQuestion.id];
    setSelectedMap(nextAnswers);
    persistDraft({ answers: nextAnswers });
  }

  function toggleMarkForReview() {
    if (!currentQuestion) return;
    const nextMarked = {
      ...reviewMap,
      [currentQuestion.id]: !reviewMap[currentQuestion.id],
    };
    setReviewMap(nextMarked);
    persistDraft({ marked: nextMarked });
  }

  async function toggleBookmark() {
    if (!currentQuestion || !userId) return;
    const qId = currentQuestion.id;
    const supabase = createClient();
    const isBookmarked = bookmarkedSet.has(qId);

    if (isBookmarked) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', qId);
      if (!error) {
        setBookmarkedSet((prev) => {
          const next = new Set(prev);
          next.delete(qId);
          return next;
        });
      }
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .upsert({ user_id: userId, question_id: qId });
      if (!error) {
        setBookmarkedSet((prev) => new Set(prev).add(qId));
      }
    }
  }

  function goToQuestion(idx) {
    if (idx >= 0 && idx < questions.length) {
      const targetId = questions[idx]?.id;
      if (targetId) {
        setVisitedMap((prev) =>
          prev[targetId] ? prev : { ...prev, [targetId]: true }
        );
      }
      setCurrentIndex(idx);
    }
  }

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let unansweredVisited = 0;
    let notVisited = 0;

    questions.forEach((q) => {
      const hasAns = selectedMap[q.id] !== undefined;
      const isMarked = Boolean(reviewMap[q.id]);
      const isVisited = Boolean(visitedMap[q.id]);

      if (isMarked) marked += 1;
      else if (hasAns) answered += 1;
      else if (isVisited) unansweredVisited += 1;
      else notVisited += 1;
    });

    return { answered, marked, unansweredVisited, notVisited };
  }, [questions, selectedMap, reviewMap, visitedMap]);

  if (!currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-center">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <h1 className="text-xl font-bold text-white">{test.title}</h1>
          <p className="mt-2 text-sm text-slate-400">
            {isReattempt
              ? 'Great job! You had zero wrong or skipped questions in that attempt.'
              : 'This mock test does not have any questions uploaded yet.'}
          </p>
        </div>
      </div>
    );
  }

  // Exam Instructions Gate (before timer starts)
  if (!started) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              {isReattempt
                ? 'Practice Re-Attempt Mode'
                : 'TCS iON-Style Pro CBT Exam Room'}
            </span>
            <span className="text-xs text-slate-400">
              Null Mock • Zero Noise. Pure Practice.
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
            {test.title}
          </h1>
          {isReattempt && (
            <p className="mt-1 text-xs font-medium text-amber-300">
              Practicing only your wrong &amp; skipped questions from the
              selected attempt.
            </p>
          )}

          {challengeSummary && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-100">
              <Swords className="h-5 w-5 shrink-0 text-amber-400" />
              <p>
                Challenge from{' '}
                <strong>
                  {challengeSummary.challenger_name || 'a Friend'}
                </strong>
                : Beat their score of{' '}
                <strong>{Number(challengeSummary.score).toFixed(2)}</strong> (
                <strong>{Number(challengeSummary.accuracy).toFixed(1)}%</strong>{' '}
                accuracy)!
              </p>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="text-[11px] uppercase text-slate-400">Questions</p>
              <p className="mt-1 text-lg font-bold text-white">
                {questions.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="text-[11px] uppercase text-slate-400">Duration</p>
              <p className="mt-1 text-lg font-bold text-white">
                {test.duration_minutes} min
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="text-[11px] uppercase text-slate-400">Correct</p>
              <p className="mt-1 text-lg font-bold text-emerald-300">
                +{test.positive_marks}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <p className="text-[11px] uppercase text-slate-400">Negative</p>
              <p className="mt-1 text-lg font-bold text-rose-300">
                -{test.negative_marks}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs leading-relaxed text-slate-300">
            <p className="font-semibold text-white">Exam Instructions:</p>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                You can switch between <strong>English</strong> and{' '}
                <strong>हिन्दी</strong> at any moment during the test.
              </li>
              {!isReattempt && (
                <li>
                  The exam launches in <strong>Fullscreen Mode</strong> and
                  auto-saves your answers every 15 seconds for crash recovery.
                </li>
              )}
              <li>
                Right-click, text copy shortcuts, and tab switching are
                monitored. Reaching{' '}
                <strong>{MAX_TAB_WARNINGS} tab-switch warnings</strong>{' '}
                automatically submits the test.
              </li>
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400">
                Default Exam Language
              </p>
              <div className="mt-1.5 inline-flex rounded-xl border border-slate-700 bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    lang === 'en'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('hi')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    lang === 'hi'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {savedDraft && (
                <button
                  type="button"
                  onClick={resumeSavedDraft}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Resume Previous Attempt</span>
                </button>
              )}

              <button
                type="button"
                onClick={startFreshTest}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500"
              >
                {isReattempt ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Start Practice Re-Attempt</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" />
                    <span>
                      {savedDraft
                        ? 'Start Fresh in Fullscreen'
                        : 'Start Test in Fullscreen'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const questionText =
    lang === 'hi' && currentQuestion.question_hi
      ? currentQuestion.question_hi
      : currentQuestion.question_en;
  const options =
    lang === 'hi' &&
    Array.isArray(currentQuestion.options_hi) &&
    currentQuestion.options_hi.some(Boolean)
      ? currentQuestion.options_hi
      : currentQuestion.options_en ?? [];

  const isCurrentBookmarked = bookmarkedSet.has(currentQuestion.id);
  const isCurrentMarked = Boolean(reviewMap[currentQuestion.id]);
  const selectedOpt = selectedMap[currentQuestion.id];
  const fontScale = FONT_SIZE_CLASSES[fontSize] || FONT_SIZE_CLASSES.base;

  const surfaceBg = eyeCareLight
    ? 'bg-stone-50 text-slate-900'
    : 'bg-slate-950 text-slate-100';
  const headerBg = eyeCareLight
    ? 'border-stone-200 bg-white text-slate-900'
    : 'border-slate-800 bg-slate-900 text-white';
  const subtleBorder = eyeCareLight ? 'border-stone-200' : 'border-slate-800';
  const controlBtn = eyeCareLight
    ? 'border-stone-300 bg-stone-100 text-slate-700 hover:bg-stone-200'
    : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white';

  return (
    <div className={`flex min-h-screen flex-col ${surfaceBg}`}>
      {/* Top CBT Header */}
      <header
        className={`sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2.5 sm:px-6 ${headerBg}`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-bold sm:text-base">
              {test.title}
            </p>
            {isReattempt && (
              <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                Practice Re-Attempt Mode
              </span>
            )}
          </div>
          <p
            className={`text-[11px] ${
              eyeCareLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            +{test.positive_marks} / -{test.negative_marks} marking •{' '}
            {questions.length} Questions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedLabel && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-400">
              <Check className="h-3 w-3" />
              {savedLabel}
            </span>
          )}

          {/* Font Size Controls */}
          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${controlBtn}`}
          >
            {[
              { key: 'sm', label: 'A-' },
              { key: 'base', label: 'A' },
              { key: 'lg', label: 'A+' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFontSize(item.key)}
                className={`rounded-md px-2 py-1 text-xs font-bold transition ${
                  fontSize === item.key
                    ? 'bg-indigo-600 text-white'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Eye-Care Light / Dark Toggle */}
          <button
            type="button"
            onClick={() => setEyeCareLight((prev) => !prev)}
            title="Toggle Eye-Care Light / Dark Mode"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${controlBtn}`}
          >
            {eyeCareLight ? (
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span className="hidden sm:inline">
              {eyeCareLight ? 'Dark' : 'Eye-Care'}
            </span>
          </button>

          {/* Calculator Toggle */}
          <button
            type="button"
            onClick={() => setShowCalc((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showCalc
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : controlBtn
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Calculator</span>
          </button>

          {/* Language Toggle */}
          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${controlBtn}`}
          >
            <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-indigo-400" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                lang === 'en' ? 'bg-indigo-600 text-white' : ''
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                lang === 'hi' ? 'bg-indigo-600 text-white' : ''
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
              secondsLeft <= 300
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-400'
                : eyeCareLight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-slate-700 bg-slate-950 text-emerald-300'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatSeconds(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 sm:text-sm"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Submit Test</span>
          </button>
        </div>
      </header>

      {/* Anti-Cheat Tab Warning Banner */}
      {tabWarnings > 0 && (
        <div className="flex items-center justify-center gap-2 border-b border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            {tabWarnings >= MAX_TAB_WARNINGS
              ? `Warning ${MAX_TAB_WARNINGS}/${MAX_TAB_WARNINGS} — Maximum tab switches reached. Auto-submitting test...`
              : tabWarnings === MAX_TAB_WARNINGS - 1
                ? `Warning ${tabWarnings}/${MAX_TAB_WARNINGS} — switching tabs again will auto-submit your test.`
                : `Warning ${tabWarnings}/${MAX_TAB_WARNINGS} — please stay on the exam window.`}
          </span>
        </div>
      )}

      {/* Section Tabs */}
      <div
        className={`flex items-center gap-2 overflow-x-auto border-b px-4 py-2 sm:px-6 ${
          eyeCareLight ? 'border-stone-200 bg-stone-100' : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <span
          className={`shrink-0 text-xs font-medium ${
            eyeCareLight ? 'text-slate-500' : 'text-slate-400'
          }`}
        >
          Sections:
        </span>
        {sections.map((sec) => {
          const isCurrentSection =
            (currentQuestion.section_name || 'General') === sec.name;
          return (
            <button
              key={sec.name}
              type="button"
              onClick={() => goToQuestion(sec.firstIndex)}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                isCurrentSection
                  ? 'bg-indigo-600 text-white'
                  : eyeCareLight
                    ? 'border border-stone-300 bg-white text-slate-700 hover:border-indigo-400'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-500/50'
              }`}
            >
              {sec.name}
            </button>
          );
        })}
      </div>

      {/* Main Two-Column CBT Area */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Question Canvas (text selection disabled while active) */}
        <section className="flex flex-1 select-none flex-col justify-between p-4 sm:p-6">
          <div>
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${subtleBorder}`}
            >
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-400">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span
                  className={`text-xs ${
                    eyeCareLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {currentQuestion.section_name || 'General'}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleBookmark}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isCurrentBookmarked
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-400'
                    : controlBtn
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${
                    isCurrentBookmarked ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
                <span>{isCurrentBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <p
                className={`whitespace-pre-wrap font-medium leading-relaxed ${fontScale.question} ${
                  eyeCareLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {questionText}
              </p>

              {currentQuestion.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentQuestion.image_url}
                  alt={`Question ${currentIndex + 1} figure`}
                  className={`max-h-72 rounded-xl border object-contain p-2 ${
                    eyeCareLight
                      ? 'border-stone-200 bg-white'
                      : 'border-slate-800 bg-slate-900'
                  }`}
                />
              )}

              <div className="space-y-2.5">
                {options.map((optText, idx) => {
                  const isSelected = selectedOpt === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectOption(currentQuestion.id, idx)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${fontScale.option} ${
                        isSelected
                          ? eyeCareLight
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-indigo-500 bg-indigo-600/20 text-white'
                          : eyeCareLight
                            ? 'border-stone-200 bg-white text-slate-800 hover:border-stone-300'
                            : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? 'border-indigo-400 bg-indigo-600 text-white'
                            : eyeCareLight
                              ? 'border-stone-300 bg-stone-100 text-slate-600'
                              : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{optText}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Controls */}
          <div
            className={`mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${subtleBorder}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleMarkForReview}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isCurrentMarked
                    ? 'border-purple-500 bg-purple-600/25 text-purple-300'
                    : controlBtn
                }`}
              >
                <Flag className="h-4 w-4" />
                <span>
                  {isCurrentMarked ? 'Unmark Review' : 'Mark for Review'}
                </span>
              </button>

              <button
                type="button"
                onClick={clearResponse}
                disabled={selectedOpt === undefined}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-40 sm:text-sm ${controlBtn}`}
              >
                <Eraser className="h-4 w-4" />
                <span>Clear Response</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToQuestion(currentIndex - 1)}
                disabled={currentIndex === 0}
                className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-40 sm:text-sm ${controlBtn}`}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  goToQuestion(
                    currentIndex + 1 < questions.length ? currentIndex + 1 : 0
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 sm:text-sm"
              >
                <span>Save &amp; Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Question Palette Sidebar */}
        <aside
          className={`w-full shrink-0 border-t p-4 lg:w-80 lg:border-l lg:border-t-0 ${
            eyeCareLight
              ? 'border-stone-200 bg-white'
              : 'border-slate-800 bg-slate-900/60'
          }`}
        >
          <h2 className="text-sm font-bold">Question Palette</h2>

          <div
            className={`mt-3 grid grid-cols-2 gap-2 text-[11px] ${
              eyeCareLight ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
              <span>Answered ({stats.answered})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-purple-600" />
              <span>Review ({stats.marked})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-rose-600" />
              <span>Unanswered ({stats.unansweredVisited})</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`h-3.5 w-3.5 rounded ${
                  eyeCareLight ? 'bg-stone-300' : 'bg-slate-700'
                }`}
              />
              <span>Not Visited ({stats.notVisited})</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {questions.map((q, idx) => {
              const hasAns = selectedMap[q.id] !== undefined;
              const isMarked = Boolean(reviewMap[q.id]);
              const isVisited = Boolean(visitedMap[q.id]);
              const isCurrent = idx === currentIndex;

              let colorClass = eyeCareLight
                ? 'bg-stone-200 text-slate-700 hover:bg-stone-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700';

              if (isMarked) {
                colorClass = 'bg-purple-600 text-white hover:bg-purple-500';
              } else if (hasAns) {
                colorClass = 'bg-emerald-600 text-white hover:bg-emerald-500';
              } else if (isVisited) {
                colorClass = 'bg-rose-600 text-white hover:bg-rose-500';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${colorClass} ${
                    isCurrent
                      ? `ring-2 ${
                          eyeCareLight
                            ? 'ring-indigo-600 ring-offset-white'
                            : 'ring-white ring-offset-slate-900'
                        } ring-offset-2`
                      : ''
                  }`}
                >
                  {idx + 1}
                  {isMarked && hasAns && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-slate-900 bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* On-Screen Exam Calculator */}
      {showCalc && (
        <ExamCalculator
          lightMode={eyeCareLight}
          onClose={() => setShowCalc(false)}
        />
      )}

      {/* Blocking Fullscreen Exited Modal */}
      {showFullscreenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-300">
              <Maximize2 className="h-5 w-5" />
              <h3 className="text-lg font-bold text-white">
                Fullscreen Exited
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              You exited fullscreen mode while the exam is active. Return to
              fullscreen to continue, or submit your test now.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitTest}
                className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
              >
                Submit Test Now
              </button>
              <button
                type="button"
                onClick={async () => {
                  await requestFullscreenSafely();
                  setShowFullscreenModal(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Return to Fullscreen</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-lg font-bold text-white">Submit Mock Test?</h3>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              Once submitted, your answers will be graded on the server and you
              will be taken to your bilingual scorecard &amp; solutions.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
              <div className="text-emerald-300">
                Answered: <strong>{stats.answered}</strong>
              </div>
              <div className="text-purple-300">
                Marked Review: <strong>{stats.marked}</strong>
              </div>
              <div className="text-rose-300">
                Unanswered: <strong>{stats.unansweredVisited}</strong>
              </div>
              <div className="text-slate-400">
                Not Visited: <strong>{stats.notVisited}</strong>
              </div>
            </div>

            {submitError && (
              <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitTest}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {submitting ? 'Grading...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
