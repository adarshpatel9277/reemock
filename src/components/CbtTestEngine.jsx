'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  Languages,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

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

export default function CbtTestEngine({
  test,
  questions,
  userId,
  initialLang = 'en',
  initialBookmarkedIds = [],
}) {
  const router = useRouter();
  const totalDurationSec = (test.duration_minutes || 60) * 60;

  const [lang, setLang] = useState(initialLang === 'hi' ? 'hi' : 'en');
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
  const [tabSwitches, setTabSwitches] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const startedAtRef = useRef(new Date().toISOString());
  const activeTickQuestionRef = useRef(questions[0]?.id ?? null);
  const hasAutoSubmittedRef = useRef(false);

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

  // Anti-cheat tab switch detector
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        setTabSwitches((count) => count + 1);
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleSubmitTest = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');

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
    router,
  ]);

  // Live countdown timer + per-question time tracker
  useEffect(() => {
    if (questions.length === 0) return undefined;
    const timer = setInterval(() => {
      const activeId = activeTickQuestionRef.current;
      if (activeId) {
        setQuestionTimeMap((prev) => ({
          ...prev,
          [activeId]: (prev[activeId] || 0) + 1,
        }));
      }

      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [questions.length]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (secondsLeft === 0 && !hasAutoSubmittedRef.current && questions.length > 0) {
      hasAutoSubmittedRef.current = true;
      handleSubmitTest();
    }
  }, [secondsLeft, questions.length, handleSubmitTest]);

  function selectOption(questionId, optionIndex) {
    setSelectedMap((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function clearResponse() {
    if (!currentQuestion) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  }

  function toggleMarkForReview() {
    if (!currentQuestion) return;
    setReviewMap((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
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
            This mock test does not have any questions uploaded yet.
          </p>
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

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {/* Top CBT Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white sm:text-base">
            {test.title}
          </p>
          <p className="text-[11px] text-slate-400">
            +{test.positive_marks} / -{test.negative_marks} marking •{' '}
            {questions.length} Questions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tabSwitches > 0 && (
            <span
              title="Tab switches detected during test"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Tab Switches: {tabSwitches}</span>
            </span>
          )}

          {/* Language Toggle */}
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
            <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-indigo-400" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                lang === 'en'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                lang === 'hi'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
              secondsLeft <= 300
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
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

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-800 bg-slate-900/60 px-4 py-2 sm:px-6">
        <span className="shrink-0 text-xs font-medium text-slate-400">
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
        {/* Question Canvas */}
        <section className="flex flex-1 flex-col justify-between p-4 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-300">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-xs text-slate-400">
                  {currentQuestion.section_name || 'General'}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleBookmark}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isCurrentBookmarked
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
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
              <p className="whitespace-pre-wrap text-base font-medium leading-relaxed text-white">
                {questionText}
              </p>

              {currentQuestion.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentQuestion.image_url}
                  alt={`Question ${currentIndex + 1} figure`}
                  className="max-h-72 rounded-xl border border-slate-800 bg-slate-900 object-contain p-2"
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
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-600/20 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? 'border-indigo-400 bg-indigo-500 text-white'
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
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleMarkForReview}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isCurrentMarked
                    ? 'border-purple-500 bg-purple-600/25 text-purple-200'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-purple-500/50'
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-40 sm:text-sm"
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
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40 sm:text-sm"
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
        <aside className="w-full shrink-0 border-t border-slate-800 bg-slate-900/60 p-4 lg:w-80 lg:border-l lg:border-t-0">
          <h2 className="text-sm font-bold text-white">Question Palette</h2>

          {/* Color Legend */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-300">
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
              <span className="h-3.5 w-3.5 rounded bg-slate-700" />
              <span>Not Visited ({stats.notVisited})</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {questions.map((q, idx) => {
              const hasAns = selectedMap[q.id] !== undefined;
              const isMarked = Boolean(reviewMap[q.id]);
              const isVisited = Boolean(visitedMap[q.id]);
              const isCurrent = idx === currentIndex;

              let colorClass = 'bg-slate-800 text-slate-300 hover:bg-slate-700';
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
                    isCurrent ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''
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

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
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
