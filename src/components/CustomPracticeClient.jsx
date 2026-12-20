'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Info,
  Languages,
  Play,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Video,
  XCircle,
} from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import FullscreenExamShell from '@/components/FullscreenExamShell';
import { getYouTubeEmbedUrl } from '@/lib/youtube';
import { triggerStreakRepairSignal } from '@/components/StreakCapsule';
import { exitFullscreenSafely } from '@/lib/fullscreen';
import { useAccess } from '@/components/AccessProvider';

const QUESTION_COUNTS = [10, 20, 30];
const TIMER_OPTIONS = [
  { label: '10 Min', minutes: 10 },
  { label: '20 Min', minutes: 20 },
  { label: '30 Min', minutes: 30 },
  { label: 'No Timer', minutes: 0 },
];

const POOL_OPTIONS = [
  { key: 'all', label: 'All Questions' },
  { key: 'wrong', label: 'My Wrong Questions' },
  { key: 'unattempted', label: 'Unattempted Questions' },
  { key: 'bookmarked', label: 'My Bookmarked Questions' },
];

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function ProSolutionCards({ q, lang }) {
  const shortcut =
    lang === 'hi' && q.shortcut_hi ? q.shortcut_hi : q.shortcut_en || q.shortcut_hi;
  const mistake =
    lang === 'hi' && q.common_mistake_hi
      ? q.common_mistake_hi
      : q.common_mistake_en || q.common_mistake_hi;

  if (!shortcut && !q.formula && !mistake && !q.estimated_seconds) return null;

  return (
    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
      {shortcut && (
        <div className="rounded-xl border border-orange-200 bg-[#FFF7ED] p-3 text-xs text-[#0E1324]">
          <p className="font-extrabold text-[#FF6B00]">Shortcut / Trick</p>
          <p className="mt-1 leading-relaxed text-slate-700">{shortcut}</p>
        </div>
      )}
      {q.formula && (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#0E1324]">
          <p className="font-extrabold text-[#0E1324]">Key Formula</p>
          <p className="mt-1 font-mono text-[11px] text-slate-700">{q.formula}</p>
        </div>
      )}
      {mistake && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
          <p className="font-extrabold text-rose-700">Common Mistake Alert</p>
          <p className="mt-1 leading-relaxed">{mistake}</p>
        </div>
      )}
      {q.estimated_seconds && (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-600">
          <p className="font-extrabold text-[#0E1324]">Ideal Solving Time</p>
          <p className="mt-1 font-bold text-[#FF6B00]">
            ~{q.estimated_seconds} seconds
          </p>
        </div>
      )}
    </div>
  );
}

export default function CustomPracticeClient({
  exams = [],
  questionMeta = [],
  isLoggedIn = false,
  initialFilters = null,
  initialSharedTest = null,
}) {
  const { openPaywall } = useAccess();
  const [examId, setExamId] = useState(initialFilters?.examId || 'all');
  const [section, setSection] = useState(initialFilters?.section || 'all');
  const [chapter, setChapter] = useState(initialFilters?.chapter || 'all');
  const [difficulty, setDifficulty] = useState(
    initialFilters?.difficulty || 'all'
  );
  const [poolMode, setPoolMode] = useState(initialFilters?.pool || 'all');
  const [questionCount, setQuestionCount] = useState(
    QUESTION_COUNTS.includes(initialFilters?.count) ? initialFilters.count : 10
  );
  const [timerMinutes, setTimerMinutes] = useState(
    initialSharedTest?.config?.timerMinutes ?? 10
  );
  const [practiceMode, setPracticeMode] = useState(
    initialSharedTest?.config?.practiceMode || 'learning'
  );

  const [phase, setPhase] = useState(initialSharedTest ? 'active' : 'config');
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [questions, setQuestions] = useState(initialSharedTest?.questions ?? []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [lang, setLang] = useState('en');
  const [secondsValue, setSecondsValue] = useState(
    (initialSharedTest?.config?.timerMinutes ?? 0) * 60
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [expandedVideoIds, setExpandedVideoIds] = useState({});

  // Shareable Practice URL state (#4)
  const [sharing, setSharing] = useState(false);
  const [sharedUrl, setSharedUrl] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    return () => {
      exitFullscreenSafely();
    };
  }, []);

  const sectionOptions = useMemo(() => {
    const filtered =
      examId === 'all'
        ? questionMeta
        : questionMeta.filter((m) => (m.examIds || []).includes(examId));
    const set = new Set(filtered.map((m) => m.section).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questionMeta, examId]);

  const chapterOptions = useMemo(() => {
    const filtered = questionMeta.filter((m) => {
      if (examId !== 'all' && !(m.examIds || []).includes(examId)) return false;
      if (section !== 'all' && m.section !== section) return false;
      return Boolean(m.chapter);
    });
    const set = new Set(filtered.map((m) => m.chapter));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questionMeta, examId, section]);

  const matchingAvailableCount = useMemo(() => {
    return questionMeta.filter((m) => {
      if (examId !== 'all' && !(m.examIds || []).includes(examId)) return false;
      if (section !== 'all' && m.section !== section) return false;
      if (chapter !== 'all' && m.chapter !== chapter) return false;
      return true;
    }).length;
  }, [questionMeta, examId, section, chapter]);

  function handleExamChange(nextExamId) {
    setExamId(nextExamId);
    setSection('all');
    setChapter('all');
  }

  function handleSectionChange(nextSection) {
    setSection(nextSection);
    setChapter('all');
  }

  async function handleStartPractice(e) {
    e.preventDefault();
    setGenerating(true);
    setErrorMsg('');
    setNotice('');
    setSharedUrl('');

    try {
      const res = await fetch('/api/practice/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examId,
          section,
          chapter,
          difficulty,
          pool: poolMode,
          count: questionCount,
          mode: practiceMode,
        }),
      });
      const data = await res.json();
      if (res.status === 401 && data?.code === 'LOGIN_REQUIRED') {
        window.location.assign('/login?next=/practice');
        return;
      }
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        const selectedExam = exams.find((ex) => ex.id === examId);
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: selectedExam?.name || 'Custom Practice',
        });
        return;
      }
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not generate practice test.');
        return;
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        setErrorMsg(
          data?.message ||
            'No questions available for your selected filters yet.'
        );
        return;
      }

      setQuestions(data.questions);
      setAnswers({});
      setMarked({});
      setCurrentIndex(0);
      setExpandedVideoIds({});
      setElapsedSeconds(0);
      setSecondsValue(timerMinutes > 0 ? timerMinutes * 60 : 0);
      if (data.availableCount < questionCount) {
        setNotice(data.message);
      }
      setPhase('active');
    } catch {
      setErrorMsg('Network error while generating your practice session.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleShareTest() {
    if (questions.length === 0) return;
    setSharing(true);
    try {
      const res = await fetch('/api/practice/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:
            chapter !== 'all'
              ? `${chapter} Practice Set (${questions.length} Qs)`
              : section !== 'all'
                ? `${section} Practice Set (${questions.length} Qs)`
                : `Custom ReeMock Practice Set (${questions.length} Qs)`,
          configJson: { timerMinutes, practiceMode, difficulty, poolMode },
          questionIds: questions.map((q) => q.id),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.shareUrl) {
        setErrorMsg(data?.error || 'Could not generate share link.');
        return;
      }
      const fullUrl = `${window.location.origin}${data.shareUrl}`;
      setSharedUrl(fullUrl);
      navigator.clipboard?.writeText(fullUrl).catch(() => {});
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 3000);
    } finally {
      setSharing(false);
    }
  }

  useEffect(() => {
    if (phase !== 'active') return undefined;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (timerMinutes > 0) {
        setSecondsValue((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            triggerStreakRepairSignal();
            setPhase('summary');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setSecondsValue((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerMinutes]);

  const currentQuestion = questions[currentIndex] || null;
  const sentRescueRef = useRef(false);

  useEffect(() => {
    if (phase !== 'summary') {
      sentRescueRef.current = false;
      return;
    }
    if (sentRescueRef.current) return;
    sentRescueRef.current = true;

    const wrongIds = questions
      .filter((q) => {
        const sel = answers[q.id];
        return (
          sel !== undefined &&
          sel !== null &&
          Number(sel) !== Number(q.correct_option)
        );
      })
      .map((q) => q.id);

    if (wrongIds.length === 0) return;

    fetch('/api/memory-rescue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'enqueue', questionIds: wrongIds }),
    }).catch(() => {});
  }, [phase, questions, answers]);

  const summaryStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    questions.forEach((q) => {
      const sel = answers[q.id];
      if (sel === undefined || sel === null) skipped += 1;
      else if (Number(sel) === Number(q.correct_option)) correct += 1;
      else wrong += 1;
    });
    const attempted = correct + wrong;
    const accuracy =
      attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return {
      total: questions.length,
      correct,
      wrong,
      skipped,
      attempted,
      accuracy,
    };
  }, [questions, answers]);

  function selectAnswer(questionId, optionIndex) {
    if (practiceMode === 'learning' && answers[questionId] !== undefined) {
      return;
    }
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function clearAnswer(questionId) {
    if (practiceMode === 'learning') return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  }

  function toggleMarkForReview(questionId) {
    setMarked((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  function handleResetToConfig() {
    setPhase('config');
    setQuestions([]);
    setAnswers({});
    setMarked({});
    setNotice('');
    setErrorMsg('');
    setSharedUrl('');
  }

  // ======================== VIEW 1: CONFIGURATOR ========================
  if (phase === 'config') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Smart Practice Generator (#17 + #21)
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Custom Practice Test Builder
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Filter by Exam, Subject, Chapter, Difficulty, or your Wrong &amp;
              Bookmarked pools and generate shareable drills.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-right">
            <p className="text-2xl font-extrabold text-[#0E1324]">
              {matchingAvailableCount}
            </p>
            <p className="text-xs font-semibold text-slate-500">
              Matching Questions Ready
            </p>
          </div>
        </div>

        {!isLoggedIn && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-[#F3F8FF] px-5 py-3.5 text-xs font-medium text-[#0E1324]">
            <span>
              Practicing free questions as a guest. Sign in to unlock My Wrong,
              Unattempted &amp; Bookmarked smart filters.
            </span>
            <Link
              href="/login?next=/practice"
              className="font-bold text-[#FF6B00] hover:underline"
            >
              Sign In →
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleStartPractice}
          className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                1. Target Exam
              </label>
              <select
                value={examId}
                onChange={(e) => handleExamChange(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="all">All Exams</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                2. Subject / Section
              </label>
              <select
                value={section}
                onChange={(e) => handleSectionChange(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="all">All Subjects</option>
                {sectionOptions.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                3. Chapter / Topic
              </label>
              <select
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="all">All Chapters</option>
                {chapterOptions.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                4. Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324]"
              >
                <option value="all">Mixed Difficulty</option>
                <option value="easy">Easy Only</option>
                <option value="moderate">Moderate Only</option>
                <option value="hard">Hard Only</option>
              </select>
            </div>
          </div>

          {/* #21 Smart Question Pool */}
          <div className="border-t border-slate-100 pt-5">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              5. Smart Source Pool (#21)
            </label>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {POOL_OPTIONS.map((opt) => {
                const locked = opt.key !== 'all' && !isLoggedIn;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={locked}
                    onClick={() => setPoolMode(opt.key)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      poolMode === opt.key
                        ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-slate-300 disabled:opacity-45'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 border-t border-slate-100 pt-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                6. Number of Questions
              </label>
              <div className="grid grid-cols-3 gap-2">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
                      questionCount === cnt
                        ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                    }`}
                  >
                    {cnt} Questions
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
                7. Timer Mode
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TIMER_OPTIONS.map((opt) => (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setTimerMinutes(opt.minutes)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                      timerMinutes === opt.minutes
                        ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0E1324]">
              8. Practice Mode
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPracticeMode('learning')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  practiceMode === 'learning'
                    ? 'border-[#FF6B00] bg-[#FFF7ED]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <p className="text-sm font-extrabold text-[#0E1324]">
                  Learning Mode — Instant Answer Check
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Instant right/wrong validation with formulas, shortcuts, and bilingual solutions.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPracticeMode('exam')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  practiceMode === 'exam'
                    ? 'border-[#FF6B00] bg-[#FFF7ED]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <p className="text-sm font-extrabold text-[#0E1324]">
                  Exam Mode — Submit at End
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Full CBT workflow with Mark for Review and scorecard breakdown at submission.
                </p>
              </button>
            </div>
          </div>

          {matchingAvailableCount > 0 &&
            matchingAvailableCount < questionCount && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                <Info className="h-4 w-4 shrink-0" />
                <span>
                  Only {matchingAvailableCount} questions match this Exam /
                  Section / Chapter filter. Starting will load all{' '}
                  {matchingAvailableCount}.
                </span>
              </div>
            )}

          {matchingAvailableCount === 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
              <EmptyStateGraphic className="mx-auto h-28 w-40" />
              <p className="mt-2 text-sm font-bold text-[#0E1324]">
                No Questions Found for This Combination
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Reset Chapter or Exam filter back to &ldquo;All&rdquo; to broaden your set.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <Link
              href="/mocks"
              className="text-xs font-semibold text-slate-600 hover:text-[#0E1324]"
            >
              ← Back to Mock Tests
            </Link>
            <button
              type="submit"
              disabled={generating || matchingAvailableCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#EA580C] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>
                {generating ? 'Building Set...' : 'Start Custom Practice'}
              </span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ======================== VIEW 2: ACTIVE PRACTICE RUNNER (FULLSCREEN CBT) ========================
  if (phase === 'active' && currentQuestion) {
    const qText =
      lang === 'hi' && currentQuestion.question_hi
        ? currentQuestion.question_hi
        : currentQuestion.question_en;
    const opts =
      lang === 'hi' &&
      Array.isArray(currentQuestion.options_hi) &&
      currentQuestion.options_hi.some(Boolean)
        ? currentQuestion.options_hi
        : Array.isArray(currentQuestion.options_en)
          ? currentQuestion.options_en
          : [];
    const expText =
      lang === 'hi' && currentQuestion.explanation_hi
        ? currentQuestion.explanation_hi
        : currentQuestion.explanation_en;
    const selectedOpt = answers[currentQuestion.id];
    const hasAnsweredCurrent = selectedOpt !== undefined && selectedOpt !== null;
    const showInstantSolution =
      practiceMode === 'learning' && hasAnsweredCurrent;

    const paletteStates = questions.map((q) => {
      const ans = answers[q.id];
      const isAns = ans !== undefined && ans !== null;
      const isReview = Boolean(marked[q.id]);

      if (practiceMode === 'learning' && isAns) {
        return Number(ans) === Number(q.correct_option) ? 'answered' : 'wrong';
      }
      if (isReview) return 'marked';
      if (isAns) return 'answered';
      return 'not_visited';
    });

    const answeredCount = paletteStates.filter((s) => s === 'answered').length;
    const markedCount = paletteStates.filter((s) => s === 'marked').length;
    const wrongCount = paletteStates.filter((s) => s === 'wrong').length;
    const notVisitedCount = paletteStates.filter(
      (s) => s === 'not_visited'
    ).length;

    const paletteItems = questions.map((q, idx) => ({
      id: q.id,
      label: idx + 1,
      state: paletteStates[idx],
      isCurrent: idx === currentIndex,
      onClick: () => setCurrentIndex(idx),
    }));

    const activeTitle = initialSharedTest
      ? initialSharedTest.title
      : chapter !== 'all'
        ? `${chapter} Practice`
        : section !== 'all'
          ? `${section} Practice`
          : 'Custom Practice Session';

    return (
      <FullscreenExamShell
        title={activeTitle}
        subtitle={`Question ${currentIndex + 1} of ${questions.length} • ${
          practiceMode === 'learning' ? 'Learning Mode' : 'Exam Mode'
        }`}
        badge={initialSharedTest ? 'Shared Set' : practiceMode === 'learning' ? 'Instant Check' : 'CBT Mode'}
        lang={lang}
        onLangChange={setLang}
        timerText={
          timerMinutes > 0
            ? formatTime(secondsValue)
            : `Elapsed ${formatTime(secondsValue)}`
        }
        timerUrgent={timerMinutes > 0 && secondsValue <= 60}
        submitLabel="Submit Test"
        onSubmit={() => {
          exitFullscreenSafely();
          triggerStreakRepairSignal();
          setPhase('summary');
        }}
        extraHeaderActions={
          !initialSharedTest ? (
            <button
              type="button"
              disabled={sharing}
              onClick={handleShareTest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span className="hidden sm:inline">
                    {sharing ? 'Saving...' : 'Share'}
                  </span>
                </>
              )}
            </button>
          ) : null
        }
        subHeader={
          sharedUrl || notice ? (
            <div className="shrink-0 space-y-1 border-b border-[#E2E8F0] bg-[#F3F8FF] px-4 py-2 text-xs text-[#0E1324]">
              {sharedUrl && (
                <p className="truncate font-semibold text-emerald-800">
                  Shareable link ready: <code>{sharedUrl}</code>
                </p>
              )}
              {notice && <p className="font-medium">{notice}</p>}
            </div>
          ) : null
        }
        paletteSubtitle="Jump directly to any question below."
        paletteStats={{
          answered: answeredCount,
          marked: markedCount,
          unansweredVisited: wrongCount,
          wrongLabel: practiceMode === 'learning' ? 'Wrong' : 'Unanswered',
          notVisited: notVisitedCount,
        }}
        paletteItems={paletteItems}
      >
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-[#FFF3EB] px-2.5 py-1 font-bold text-[#FF6B00]">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="rounded-md bg-[#F3F8FF] px-2.5 py-1 font-bold text-[#0E1324]">
                {currentQuestion.section_name}
              </span>
              {currentQuestion.chapter_name && (
                <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
                  {currentQuestion.chapter_name}
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {currentQuestion.exam_name || 'Shared Bank'}
            </span>
          </div>

          {(currentQuestion.passage_en || currentQuestion.passage_hi) && (
            <div className="rounded-xl border border-blue-200 bg-[#F3F8FF] p-4 text-xs leading-relaxed text-[#0E1324]">
              <p className="mb-1 text-[11px] font-extrabold uppercase text-blue-700">
                Directions / Passage
              </p>
              <p className="whitespace-pre-wrap">
                {lang === 'hi' && currentQuestion.passage_hi
                  ? currentQuestion.passage_hi
                  : currentQuestion.passage_en || currentQuestion.passage_hi}
              </p>
            </div>
          )}

          <p className="whitespace-pre-wrap text-base font-semibold leading-relaxed text-[#0E1324]">
            {qText}
          </p>

          {currentQuestion.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentQuestion.image_url}
              alt="Question illustration"
              className="max-h-60 rounded-xl border border-[#E2E8F0] object-contain"
            />
          )}

          <div className="space-y-2.5">
            {opts.map((opt, idx) => {
              const isSelected = Number(selectedOpt) === idx;
              const isCorrectOpt =
                Number(currentQuestion.correct_option) === idx;

              let optClass =
                'border-[#E2E8F0] bg-[#F8FAFC] hover:border-slate-300 text-[#0E1324]';
              if (showInstantSolution) {
                if (isCorrectOpt) {
                  optClass =
                    'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                } else if (isSelected && !isCorrectOpt) {
                  optClass =
                    'border-rose-500 bg-rose-50 text-rose-900 font-semibold';
                } else {
                  optClass =
                    'border-[#E2E8F0] bg-white text-slate-500 opacity-80';
                }
              } else if (isSelected) {
                optClass =
                  'border-[#FF6B00] bg-[#FFF7ED] text-[#0E1324] font-semibold';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectAnswer(currentQuestion.id, idx)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${optClass}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 bg-white text-xs font-extrabold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {showInstantSolution && isCorrectOpt && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  {showInstantSolution && isSelected && !isCorrectOpt && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {showInstantSolution && (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-[#0E1324]">
                <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                  Explanation (Correct Answer:{' '}
                  {String.fromCharCode(
                    65 + Number(currentQuestion.correct_option)
                  )}
                  )
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {expText || 'No detailed explanation provided.'}
                </p>
              </div>
              <ProSolutionCards q={currentQuestion} lang={lang} />
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {practiceMode === 'exam' && (
              <>
                <button
                  type="button"
                  onClick={() => toggleMarkForReview(currentQuestion.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                    marked[currentQuestion.id]
                      ? 'border-purple-300 bg-purple-50 text-purple-700'
                      : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-purple-300'
                  }`}
                >
                  {marked[currentQuestion.id]
                    ? 'Marked for Review'
                    : 'Mark for Review'}
                </button>
                <button
                  type="button"
                  onClick={() => clearAnswer(currentQuestion.id)}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-[#0E1324]"
                >
                  Clear Response
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1324] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) =>
                    Math.min(questions.length - 1, i + 1)
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                Save &amp; Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  exitFullscreenSafely();
                  triggerStreakRepairSignal();
                  setPhase('summary');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Submit &amp; View Scorecard
              </button>
            )}
          </div>
        </div>
      </FullscreenExamShell>
    );
  }

  // ======================== VIEW 3: SUMMARY & SOLUTIONS ========================
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Award className="h-3.5 w-3.5" />
              Practice Session Complete
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324]">
              Your Custom Practice Scorecard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!initialSharedTest && (
              <button
                type="button"
                disabled={sharing}
                onClick={handleShareTest}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
              >
                <Share2 className="h-3.5 w-3.5 text-[#FF6B00]" />
                <span>{copiedShare ? 'Share Link Copied!' : 'Share Set'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
            >
              <Languages className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>{lang === 'en' ? 'English | हिंदी' : 'हिंदी | English'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetToConfig}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Build New Practice Set</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-slate-500">Score (Correct)</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
              {summaryStats.correct} / {summaryStats.total}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-slate-500">Accuracy</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">
              {summaryStats.accuracy}%
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-slate-500">
              Wrong / Skipped
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
              {summaryStats.wrong} / {summaryStats.skipped}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold text-slate-500">Time Taken</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
              {formatTime(elapsedSeconds)}
            </p>
          </div>
        </div>
      </div>

      {/* Full Bilingual Solutions */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Bilingual Solutions Breakdown ({questions.length})
        </h2>

        {questions.map((q, idx) => {
          const userOpt = answers[q.id];
          const isSkipped = userOpt === undefined || userOpt === null;
          const isRight =
            !isSkipped && Number(userOpt) === Number(q.correct_option);
          const qText =
            lang === 'hi' && q.question_hi ? q.question_hi : q.question_en;
          const opts =
            lang === 'hi' &&
            Array.isArray(q.options_hi) &&
            q.options_hi.some(Boolean)
              ? q.options_hi
              : Array.isArray(q.options_en)
                ? q.options_en
                : [];
          const expText =
            lang === 'hi' && q.explanation_hi
              ? q.explanation_hi
              : q.explanation_en;
          const embedUrl = getYouTubeEmbedUrl(q.video_solution_url);
          const showVideo = Boolean(expandedVideoIds[q.id]);

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-[#0E1324] px-2.5 py-0.5 font-bold text-white">
                    Q{idx + 1}
                  </span>
                  <span className="rounded-md bg-[#F3F8FF] px-2.5 py-0.5 font-semibold text-[#0E1324]">
                    {q.section_name}
                  </span>
                  {q.chapter_name && (
                    <span className="text-slate-500">• {q.chapter_name}</span>
                  )}
                </div>

                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                    isSkipped
                      ? 'bg-slate-100 text-slate-600'
                      : isRight
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {isSkipped ? 'Skipped' : isRight ? 'Correct' : 'Wrong'}
                </span>
              </div>

              <p className="mt-3 text-sm font-semibold leading-relaxed text-[#0E1324]">
                {qText}
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {opts.map((opt, optIdx) => {
                  const isCorrectOpt = Number(q.correct_option) === optIdx;
                  const isUserChoice = !isSkipped && Number(userOpt) === optIdx;
                  return (
                    <div
                      key={optIdx}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                        isCorrectOpt
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                          : isUserChoice
                            ? 'border-rose-300 bg-rose-50 text-rose-900'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-700'
                      }`}
                    >
                      <span className="mr-1.5 font-extrabold">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-slate-700">
                <span className="font-extrabold text-[#0E1324]">Solution: </span>
                {expText || 'Correct option is marked in green above.'}
              </div>

              <ProSolutionCards q={q} lang={lang} />

              {embedUrl && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedVideoIds((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    <Video className="h-3.5 w-3.5 text-[#FF6B00]" />
                    <span>
                      {showVideo ? 'Hide Video Solution' : 'Watch Video Solution'}
                    </span>
                  </button>
                  {showVideo && (
                    <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-[#E2E8F0]">
                      <iframe
                        src={embedUrl}
                        title={`Video solution Q${idx + 1}`}
                        className="h-full w-full"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
