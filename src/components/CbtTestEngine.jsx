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
  Loader2,
  Maximize2,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  Swords,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import ExamCalculator from '@/components/ExamCalculator';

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
  cbtSettings = {
    enforce_fullscreen: true,
    max_tab_switches: 3,
    calculator_enabled: true,
    autosave_seconds: 15,
  },
  siteName = 'ReeMock',
}) {
  const router = useRouter();
  const totalDurationSec = (test.duration_minutes || 60) * 60;
  const sectionalLocking = Boolean(
    test.sectional_locking_enabled || test.sectional_timing_enabled
  );
  const sectionalTiming = Boolean(test.sectional_timing_enabled);
  const draftKey = `nullmock_draft_${test.id}`;
  const maxTabWarnings = Math.max(
    1,
    Number(cbtSettings?.max_tab_switches ?? 3)
  );
  const enforceFullscreen = cbtSettings?.enforce_fullscreen !== false;
  const calculatorEnabled = cbtSettings?.calculator_enabled !== false;
  const autosaveSeconds = Math.max(
    5,
    Number(cbtSettings?.autosave_seconds ?? 15)
  );
  const autosaveMs = autosaveSeconds * 1000;

  const [mountNow] = useState(() => Date.now());
  const [started, setStarted] = useState(false);
  const [lang, setLang] = useState(initialLang === 'hi' ? 'hi' : 'en');
  const [fontSize, setFontSize] = useState('base');
  const [eyeCareWarm, setEyeCareWarm] = useState(false);
  const [showCalc, setShowCalc] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [sectionSecondsLeft, setSectionSecondsLeft] = useState(0);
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
  const isSubmittingRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const secondsLeftRef = useRef(totalDurationSec);
  const selectedMapRef = useRef(selectedMap);
  const reviewMapRef = useRef(reviewMap);
  const questionTimeMapRef = useRef(questionTimeMap);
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
      if (!map[sec] && map[sec] !== 0) {
        map[sec] = idx;
        seen.push(sec);
      }
    });
    return seen.map((name) => ({ name, firstIndex: map[name] }));
  }, [questions]);

  const activeSectionName = sections[activeSectionIdx]?.name || null;

  const getSectionDurationSeconds = useCallback(
    (sectionName) => {
      if (!sectionalTiming || sections.length === 0) return 0;
      const customMin = Number(test.section_durations?.[sectionName] || 0);
      if (customMin > 0) return Math.round(customMin * 60);
      return Math.max(
        60,
        Math.round(totalDurationSec / Math.max(1, sections.length))
      );
    },
    [sectionalTiming, sections.length, test.section_durations, totalDurationSec]
  );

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
    setActiveSectionIdx(0);
    if (sectionalTiming && sections[0]) {
      setSectionSecondsLeft(getSectionDurationSeconds(sections[0].name));
    }
    setSecondsLeft(totalDurationSec);
    setVisitedMap(questions.length > 0 ? { [questions[0].id]: true } : {});
    setTabWarnings(0);
    setStarted(true);
    if (!isReattempt && enforceFullscreen) {
      await requestFullscreenSafely();
    }
  }, [
    clearDraft,
    totalDurationSec,
    questions,
    isReattempt,
    enforceFullscreen,
    requestFullscreenSafely,
    sectionalTiming,
    sections,
    getSectionDurationSeconds,
  ]);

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
    if (!isReattempt && enforceFullscreen) {
      await requestFullscreenSafely();
    }
  }, [
    savedDraft,
    startFreshTest,
    questions,
    totalDurationSec,
    isReattempt,
    enforceFullscreen,
    requestFullscreenSafely,
  ]);

  const handleSubmitTest = useCallback(async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    wasFullscreenRef.current = false;
    setSubmitting(true);
    setSubmitError('');
    setShowFullscreenModal(false);
    setShowSubmitModal(false);

    try {
      const timeSpentSeconds = Math.max(
        0,
        totalDurationSec - secondsLeftRef.current
      );
      const latestSelected = selectedMapRef.current;
      const latestReview = reviewMapRef.current;
      const latestTime = questionTimeMapRef.current;

      const answers = questions.map((q) => ({
        question_id: q.id,
        selected_option:
          latestSelected[q.id] !== undefined ? latestSelected[q.id] : null,
        is_marked_for_review: Boolean(latestReview[q.id]),
        time_spent_seconds: latestTime[q.id] || 0,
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

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.attemptId) {
        isSubmittingRef.current = false;
        setSubmitting(false);
        setSubmitError(
          payload?.error || 'Failed to submit test. Please try again.'
        );
        setShowSubmitModal(true);
        return;
      }

      clearDraft();
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }

      const resultUrl = `/test/${test.id}/result/${payload.attemptId}`;
      router.replace(resultUrl);
      if (typeof window !== 'undefined') {
        const absoluteResultUrl = new URL(resultUrl, window.location.origin).href;
        setTimeout(() => {
          if (window.location.pathname !== resultUrl) {
            window.location.replace(absoluteResultUrl);
          }
        }, 1500);
      }
    } catch {
      isSubmittingRef.current = false;
      setSubmitting(false);
      setSubmitError(
        'Network error while submitting test. Please check your connection and try again.'
      );
      setShowSubmitModal(true);
    }
  }, [totalDurationSec, questions, test.id, clearDraft, router]);

  // Keep live snapshot refs updated so submit handler stays stable across timer ticks
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
    selectedMapRef.current = selectedMap;
    reviewMapRef.current = reviewMap;
    questionTimeMapRef.current = questionTimeMap;
  }, [secondsLeft, selectedMap, reviewMap, questionTimeMap]);

  // Fullscreen exit monitor (active non-reattempt tests when enforced)
  useEffect(() => {
    if (
      !started ||
      submitting ||
      isSubmittingRef.current ||
      isReattempt ||
      !enforceFullscreen
    ) {
      return undefined;
    }

    function handleFullscreenChange() {
      if (isSubmittingRef.current) return;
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
  }, [started, submitting, isReattempt, enforceFullscreen]);

  // Strict Anti-Cheat: visibilitychange, contextmenu, copy/cut/paste/view-source shortcuts
  useEffect(() => {
    if (!started || submitting || isSubmittingRef.current) return undefined;

    function handleVisibilityChange() {
      if (isSubmittingRef.current) return;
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

  // Auto-submit when maxTabWarnings reached
  useEffect(() => {
    if (
      started &&
      tabWarnings >= maxTabWarnings &&
      !hasAutoSubmittedRef.current &&
      questions.length > 0
    ) {
      hasAutoSubmittedRef.current = true;
      handleSubmitTest();
    }
  }, [started, tabWarnings, maxTabWarnings, questions.length, handleSubmitTest]);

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
      if (sectionalTiming) {
        setSectionSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [started, questions.length, sectionalTiming]);

  // Auto-advance section or submit test when sectional countdown reaches 0
  useEffect(() => {
    if (
      started &&
      sectionalTiming &&
      sectionSecondsLeft === 0 &&
      sections.length > 1
    ) {
      if (activeSectionIdx < sections.length - 1) {
        advanceToNextSection();
      } else if (!hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        handleSubmitTest();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, sectionalTiming, sectionSecondsLeft]);

  // Auto-save draft periodically while active
  useEffect(() => {
    if (!started || submitting || isReattempt) return undefined;
    const interval = setInterval(() => {
      persistDraft();
    }, autosaveMs);
    return () => clearInterval(interval);
  }, [started, submitting, isReattempt, autosaveMs, persistDraft]);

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
      const target = questions[idx];
      if (
        sectionalLocking &&
        activeSectionName &&
        (target?.section_name || 'General') !== activeSectionName
      ) {
        return;
      }
      const targetId = target?.id;
      if (targetId) {
        setVisitedMap((prev) =>
          prev[targetId] ? prev : { ...prev, [targetId]: true }
        );
      }
      setCurrentIndex(idx);
    }
  }

  function advanceToNextSection() {
    const nextIdx = activeSectionIdx + 1;
    if (nextIdx >= sections.length) return;
    const nextSec = sections[nextIdx];
    setActiveSectionIdx(nextIdx);
    if (sectionalTiming && nextSec) {
      setSectionSecondsLeft(getSectionDurationSeconds(nextSec.name));
    }
    if (nextSec && questions[nextSec.firstIndex]) {
      const targetId = questions[nextSec.firstIndex].id;
      setVisitedMap((prev) =>
        prev[targetId] ? prev : { ...prev, [targetId]: true }
      );
      setCurrentIndex(nextSec.firstIndex);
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
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-center text-[#0E1324]">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-[#0E1324]">{test.title}</h1>
          <p className="mt-2 text-sm text-slate-600">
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
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#F3F8FF] via-white to-[#EEF5FF] px-4 py-10 text-[#0E1324]">
        <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-blue-900/5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-orange-200 bg-[#FFF3EB] px-3 py-1 text-xs font-semibold text-[#FF6B00]">
              {isReattempt
                ? 'Practice Re-Attempt Mode'
                : 'TCS iON-Style Pro CBT Exam Room'}
            </span>
            <span className="text-xs font-medium text-slate-500">
              {siteName} • Zero Noise. Pure Practice.
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {test.title}
          </h1>
          {isReattempt && (
            <p className="mt-1 text-xs font-semibold text-amber-700">
              Practicing only your wrong &amp; skipped questions from the
              selected attempt.
            </p>
          )}

          {challengeSummary && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">
              <Swords className="h-5 w-5 shrink-0 text-[#FF6B00]" />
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
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                Questions
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0E1324]">
                {questions.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                Duration
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0E1324]">
                {test.duration_minutes} min
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-emerald-50/70 p-3">
              <p className="text-[11px] font-medium uppercase text-emerald-700">
                Correct
              </p>
              <p className="mt-1 text-lg font-extrabold text-emerald-700">
                +{test.positive_marks}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-rose-50/70 p-3">
              <p className="text-[11px] font-medium uppercase text-rose-700">
                Negative
              </p>
              <p className="mt-1 text-lg font-extrabold text-rose-700">
                -{test.negative_marks}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-xl border border-blue-100 bg-[#F3F8FF] p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-bold text-[#0E1324]">Exam Instructions:</p>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                You can switch between <strong>English</strong> and{' '}
                <strong>हिन्दी</strong> at any moment during the test.
              </li>
              {!isReattempt && (
                <li>
                  {enforceFullscreen
                    ? 'The exam launches in Fullscreen Mode and '
                    : 'The exam '}
                  auto-saves your answers every{' '}
                  <strong>{autosaveSeconds} seconds</strong> for crash
                  recovery.
                </li>
              )}
              <li>
                Right-click, text copy shortcuts, and tab switching are
                monitored. Reaching{' '}
                <strong>{maxTabWarnings} tab-switch warnings</strong>{' '}
                automatically submits the test.
              </li>
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Default Exam Language
              </p>
              <div className="mt-1.5 inline-flex rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    lang === 'en'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('hi')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    lang === 'hi'
                      ? 'bg-[#0E1324] text-white'
                      : 'text-slate-600 hover:text-[#0E1324]'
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
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Resume Previous Attempt</span>
                </button>
              )}

              <button
                type="button"
                onClick={startFreshTest}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#EA580C]"
              >
                {isReattempt || !enforceFullscreen ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>
                      {isReattempt
                        ? 'Start Practice Re-Attempt'
                        : savedDraft
                          ? 'Start Fresh Test'
                          : 'Start Mock Test'}
                    </span>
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

  const surfaceBg = eyeCareWarm
    ? 'bg-[#FAF7F0] text-[#0E1324]'
    : 'bg-[#F8FAFC] text-[#0E1324]';
  const headerBg = eyeCareWarm
    ? 'border-[#E6DEC8] bg-[#FFFDF8] text-[#0E1324]'
    : 'border-slate-200 bg-white text-[#0E1324]';
  const subtleBorder = eyeCareWarm ? 'border-[#E6DEC8]' : 'border-slate-200';
  const controlBtn = eyeCareWarm
    ? 'border-[#DDD3BC] bg-[#F5F0E6] text-[#0E1324] hover:bg-[#EDE6D6]'
    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0E1324]';

  return (
    <div className={`flex min-h-screen flex-col ${surfaceBg}`}>
      {/* Top CBT Header */}
      <header
        className={`sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2.5 sm:px-6 ${headerBg}`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-bold text-[#0E1324] sm:text-base">
              {test.title}
            </p>
            {isReattempt && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                Practice Re-Attempt Mode
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            +{test.positive_marks} / -{test.negative_marks} marking •{' '}
            {questions.length} Questions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedLabel && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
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
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Warm Paper Eye-Care Toggle */}
          <button
            type="button"
            onClick={() => setEyeCareWarm((prev) => !prev)}
            title="Toggle Warm Paper Eye-Care Mode"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              eyeCareWarm
                ? 'border-[#D9C79E] bg-[#F3EBD8] text-[#0E1324]'
                : controlBtn
            }`}
          >
            {eyeCareWarm ? (
              <Sun className="h-3.5 w-3.5 text-[#FF6B00]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
            )}
            <span className="hidden sm:inline">
              {eyeCareWarm ? 'Crisp White' : 'Warm Paper'}
            </span>
          </button>

          {/* Calculator Toggle */}
          {calculatorEnabled && (
            <button
              type="button"
              onClick={() => setShowCalc((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showCalc
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : controlBtn
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Calculator</span>
            </button>
          )}

          {/* Language Toggle */}
          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${controlBtn}`}
          >
            <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-[#FF6B00]" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                lang === 'en' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                lang === 'hi' ? 'bg-[#0E1324] text-white' : 'text-slate-600'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
              secondsLeft <= 300
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatSeconds(secondsLeft)}</span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowSubmitModal(true)}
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
                <span>Submit Test</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Anti-Cheat Tab Warning Banner */}
      {tabWarnings > 0 && (
        <div className="flex items-center justify-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            {tabWarnings >= maxTabWarnings
              ? `Warning ${maxTabWarnings}/${maxTabWarnings} — Maximum tab switches reached. Auto-submitting test...`
              : tabWarnings === maxTabWarnings - 1
                ? `Warning ${tabWarnings}/${maxTabWarnings} — switching tabs again will auto-submit your test.`
                : `Warning ${tabWarnings}/${maxTabWarnings} — please stay on the exam window.`}
          </span>
        </div>
      )}

      {/* Submit Error Banner */}
      {submitError && !showSubmitModal && (
        <div className="flex items-center justify-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Section Tabs (enforces Sectional Locking & Timing when enabled #9) */}
      <div
        className={`flex items-center justify-between gap-2 overflow-x-auto border-b px-4 py-2 sm:px-6 ${
          eyeCareWarm
            ? 'border-[#E6DEC8] bg-[#F5F0E6]'
            : 'border-slate-200 bg-[#F3F8FF]'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-slate-600">
            Sections:
          </span>
          {sections.map((sec, sIdx) => {
            const isCurrentSection =
              (currentQuestion.section_name || 'General') === sec.name;
            const isLockedSec = sectionalLocking && sIdx !== activeSectionIdx;
            return (
              <button
                key={sec.name}
                type="button"
                disabled={isLockedSec}
                onClick={() => goToQuestion(sec.firstIndex)}
                className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  isCurrentSection
                    ? 'bg-[#0E1324] text-white'
                    : isLockedSec
                      ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00]'
                }`}
              >
                {sec.name}
                {isLockedSec ? ' (Locked)' : ''}
              </button>
            );
          })}
        </div>

        {sectionalLocking && activeSectionIdx < sections.length - 1 && (
          <div className="flex shrink-0 items-center gap-2">
            {sectionalTiming && sectionSecondsLeft > 0 && (
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-mono text-xs font-bold text-amber-800">
                Section: {formatSeconds(sectionSecondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={advanceToNextSection}
              className="rounded-lg bg-[#FF6B00] px-3 py-1 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Next Section →
            </button>
          </div>
        )}
      </div>

      {/* Main Two-Column CBT Area */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Question Canvas (text selection disabled while active) */}
        <section className="flex flex-1 select-none flex-col justify-between p-4 sm:p-6">
          <div
            className={`rounded-2xl border p-5 shadow-sm ${
              eyeCareWarm
                ? 'border-[#E6DEC8] bg-[#FFFDF8]'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${subtleBorder}`}
            >
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-[#FFF3EB] px-2.5 py-1 text-xs font-bold text-[#FF6B00]">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {currentQuestion.section_name || 'General'}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleBookmark}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isCurrentBookmarked
                    ? 'border-amber-300 bg-amber-50 text-amber-700'
                    : controlBtn
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${
                    isCurrentBookmarked ? 'fill-amber-500 text-amber-500' : ''
                  }`}
                />
                <span>{isCurrentBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {(currentQuestion.passage_en || currentQuestion.passage_hi) && (
                <div className="rounded-xl border border-blue-200 bg-[#F3F8FF] p-4 text-xs leading-relaxed text-[#0E1324]">
                  <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-blue-700">
                    Directions / Passage
                  </p>
                  <p className="whitespace-pre-wrap">
                    {lang === 'hi' && currentQuestion.passage_hi
                      ? currentQuestion.passage_hi
                      : currentQuestion.passage_en || currentQuestion.passage_hi}
                  </p>
                </div>
              )}

              <p
                className={`whitespace-pre-wrap font-medium leading-relaxed text-[#0E1324] ${fontScale.question}`}
              >
                {questionText}
              </p>

              {currentQuestion.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentQuestion.image_url}
                  alt={`Question ${currentIndex + 1} figure`}
                  className="max-h-72 rounded-xl border border-slate-200 bg-white object-contain p-2"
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
                          ? 'border-[#FF6B00] bg-[#FFF3EB] text-[#0E1324]'
                          : eyeCareWarm
                            ? 'border-[#E6DEC8] bg-[#FAF7F0] text-[#0E1324] hover:border-[#D3C4A4]'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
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
            className={`mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${subtleBorder}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleMarkForReview}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isCurrentMarked
                    ? 'border-purple-300 bg-purple-50 text-purple-700'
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
                className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#EA580C] sm:text-sm"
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
            eyeCareWarm
              ? 'border-[#E6DEC8] bg-[#FFFDF8]'
              : 'border-slate-200 bg-white'
          }`}
        >
          <h2 className="text-sm font-bold text-[#0E1324]">Question Palette</h2>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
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
              <span className="h-3.5 w-3.5 rounded bg-slate-200" />
              <span>Not Visited ({stats.notVisited})</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {questions.map((q, idx) => {
              const hasAns = selectedMap[q.id] !== undefined;
              const isMarked = Boolean(reviewMap[q.id]);
              const isVisited = Boolean(visitedMap[q.id]);
              const isCurrent = idx === currentIndex;
              const isLockedQuestion =
                sectionalLocking &&
                activeSectionName &&
                (q.section_name || 'General') !== activeSectionName;

              let colorClass =
                'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200';

              if (isLockedQuestion) {
                colorClass =
                  'cursor-not-allowed bg-slate-50 text-slate-300 border border-slate-100';
              } else if (isMarked) {
                colorClass = 'bg-purple-600 text-white hover:bg-purple-700';
              } else if (hasAns) {
                colorClass = 'bg-emerald-600 text-white hover:bg-emerald-700';
              } else if (isVisited) {
                colorClass = 'bg-rose-600 text-white hover:bg-rose-700';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  disabled={isLockedQuestion}
                  onClick={() => goToQuestion(idx)}
                  className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${colorClass} ${
                    isCurrent ? 'ring-2 ring-[#FF6B00] ring-offset-2 ring-offset-white' : ''
                  }`}
                >
                  {idx + 1}
                  {isMarked && hasAns && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* On-Screen Exam Calculator */}
      {calculatorEnabled && showCalc && (
        <ExamCalculator
          paperWarm={eyeCareWarm}
          onClose={() => setShowCalc(false)}
        />
      )}

      {/* Blocking Fullscreen Exited Modal */}
      {showFullscreenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-[#0E1324] shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-600">
              <Maximize2 className="h-5 w-5" />
              <h3 className="text-lg font-bold text-[#0E1324]">
                Fullscreen Exited
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              You exited fullscreen mode while the exam is active. Return to
              fullscreen to continue, or submit your test now.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitTest}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Submitting...' : 'Submit Test Now'}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await requestFullscreenSafely();
                  setShowFullscreenModal(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EA580C]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1324]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-[#0E1324] shadow-2xl">
            <div className="flex items-center gap-2 text-[#FF6B00]">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-lg font-bold text-[#0E1324]">
                Submit Mock Test?
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Once submitted, your answers will be graded on the server and you
              will be taken to your bilingual scorecard &amp; solutions.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs">
              <div className="text-emerald-700">
                Answered: <strong>{stats.answered}</strong>
              </div>
              <div className="text-purple-700">
                Marked Review: <strong>{stats.marked}</strong>
              </div>
              <div className="text-rose-700">
                Unanswered: <strong>{stats.unansweredVisited}</strong>
              </div>
              <div className="text-slate-600">
                Not Visited: <strong>{stats.notVisited}</strong>
              </div>
            </div>

            {submitError && (
              <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitTest}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Submitting...' : 'Confirm & Submit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
