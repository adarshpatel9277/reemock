'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Flame,
  Languages,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getIntervalLabel } from '@/lib/memoryRescueRules';
import { triggerStreakRepairSignal } from '@/components/StreakCapsule';
import { exitFullscreenSafely } from '@/lib/fullscreen';
import { useAccess } from '@/components/AccessProvider';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function MemoryRescueClient({
  initialCards = [],
  initialDueCount = 0,
  initialMasteredCount = 0,
  initialStreakDays = 0,
}) {
  const router = useRouter();
  const { openPaywall } = useAccess();

  const [cards, setCards] = useState(initialCards);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [lang, setLang] = useState('en');
  const [selectedOption, setSelectedOption] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [sprintDone, setSprintDone] = useState(false);
  const [loadingNextBatch, setLoadingNextBatch] = useState(false);

  const [dueCount, setDueCount] = useState(initialDueCount);
  const [masteredCount, setMasteredCount] = useState(initialMasteredCount);
  const [streakDays, setStreakDays] = useState(initialStreakDays);
  const streakSignaledRef = useRef(false);

  useEffect(() => {
    return () => {
      exitFullscreenSafely();
    };
  }, []);
  const [batchStats, setBatchStats] = useState({
    total: initialCards.length,
    rescued: 0,
    newlyMastered: 0,
    wrong: 0,
  });

  const currentCard = cards[currentIdx] || null;
  const totalCards = cards.length;
  const progressPct =
    totalCards > 0 ? Math.round(((currentIdx + 1) / totalCards) * 100) : 0;

  async function handleSelectOption(optIdx) {
    if (!currentCard || submitting || feedback) return;

    setSelectedOption(optIdx);
    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/memory-rescue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'review',
          rescueId: currentCard.rescueId,
          selectedOption: optIdx,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: 'Memory Rescue',
        });
        setSelectedOption(null);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not record review.');
      }

      setFeedback({
        isCorrect: Boolean(data.isCorrect),
        correctOption: Number(data.correctOption),
        explanationEn: data.explanationEn || '',
        explanationHi: data.explanationHi || '',
        updatedCard: data.updatedCard || null,
      });

      if (typeof data.dueCount === 'number') setDueCount(data.dueCount);
      if (typeof data.masteredCount === 'number') {
        setMasteredCount(data.masteredCount);
      }
      if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);

      setBatchStats((prev) => ({
        ...prev,
        rescued: prev.rescued + (data.isCorrect ? 1 : 0),
        newlyMastered:
          prev.newlyMastered +
          (data.isCorrect && data.updatedCard?.is_mastered ? 1 : 0),
        wrong: prev.wrong + (data.isCorrect ? 0 : 1),
      }));

      if (!streakSignaledRef.current) {
        streakSignaledRef.current = true;
        triggerStreakRepairSignal();
      }
      router.refresh();
    } catch (err) {
      setSelectedOption(null);
      setErrorMsg(err.message || 'Failed to save your response. Please retry.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleNextCard() {
    if (currentIdx + 1 < totalCards) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
      setFeedback(null);
      setErrorMsg('');
    } else {
      triggerStreakRepairSignal();
      setSprintDone(true);
      router.refresh();
    }
  }

  async function handleStartAnotherBatch() {
    setLoadingNextBatch(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/memory-rescue');
      const data = await res.json();
      if (res.status === 403 && data?.error === 'PASS_REQUIRED') {
        openPaywall({
          requiredPassKey: data.requiredPassKey || null,
          targetTitle: 'Memory Rescue',
        });
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not load next batch.');
      }
      const nextCards = Array.isArray(data.cards) ? data.cards : [];
      setCards(nextCards);
      setCurrentIdx(0);
      setSelectedOption(null);
      setFeedback(null);
      setSprintDone(false);
      setDueCount(Number(data.dueCount ?? nextCards.length));
      setMasteredCount(Number(data.masteredCount ?? masteredCount));
      setStreakDays(Number(data.streakDays ?? streakDays));
      setBatchStats({
        total: nextCards.length,
        rescued: 0,
        newlyMastered: 0,
        wrong: 0,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Could not load next sprint.');
    } finally {
      setLoadingNextBatch(false);
    }
  }

  // Caught-up / Empty state
  if (totalCards === 0 && !sprintDone) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
            <Award className="h-3.5 w-3.5 text-[#FF6B00]" />
            <span>{masteredCount} Cards Mastered</span>
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324]">
            All caught up for today!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Next review scheduled automatically. Any wrong answers from mock
            tests or custom practice sessions are added to your Memory Rescue
            queue automatically.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
            >
              <span>Back to Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/mocks"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              <Play className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>Attempt a Mock Test</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // End-of-sprint Summary Screen
  if (sprintDone) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>5-Minute Sprint Complete</span>
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                Memory Rescue Summary
              </h1>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-[#C2410C]">
              <Flame className="h-4 w-4 text-[#FF6B00]" />
              <span>{streakDays}-Day Streak (IST)</span>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">Rescued</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                {batchStats.rescued}/{batchStats.total}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Newly Mastered
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#FF6B00]">
                {batchStats.newlyMastered}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total Mastered
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
                {masteredCount}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-600">
            {dueCount > 0
              ? `${dueCount} due ${dueCount === 1 ? 'card remains' : 'cards remain'} in your spaced-repetition queue.`
              : 'All due cards are caught up for today! Next review scheduled automatically.'}
          </p>

          {errorMsg && (
            <p className="mt-3 text-xs font-semibold text-rose-600">
              {errorMsg}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {dueCount > 0 && (
              <button
                type="button"
                disabled={loadingNextBatch}
                onClick={handleStartAnotherBatch}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {loadingNextBatch
                    ? 'Loading Next Cards...'
                    : `Start Next Batch (${Math.min(5, dueCount)} Cards) →`}
                </span>
              </button>
            )}

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1324] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <span>Back to Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <Link
              href="/mistakes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              <span>Mistake Notebook</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Active Distraction-Free 5-Card Sprint Runner
  const questionText =
    lang === 'hi' && currentCard.questionHi
      ? currentCard.questionHi
      : currentCard.questionEn || currentCard.questionHi;
  const options =
    lang === 'hi' &&
    Array.isArray(currentCard.optionsHi) &&
    currentCard.optionsHi.some(Boolean)
      ? currentCard.optionsHi
      : currentCard.optionsEn;
  const explanationText = feedback
    ? lang === 'hi' && feedback.explanationHi
      ? feedback.explanationHi
      : feedback.explanationEn || feedback.explanationHi
    : '';

  const activeStage = feedback?.updatedCard
    ? getIntervalLabel(feedback.updatedCard.interval_stage)
    : getIntervalLabel(currentCard.intervalStage);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Top Progress Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#FF6B00]">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                5-Minute Daily Memory Rescue
              </p>
              <p className="text-sm font-extrabold text-[#0E1324]">
                Card {currentIdx + 1} of {totalCards}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#E2E8F0] bg-[#F3F8FF] px-3 py-1 text-xs font-bold text-[#0E1324]">
              {activeStage}
            </span>

            {feedback?.updatedCard?.is_mastered && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                <Award className="h-3.5 w-3.5" />
                <span>Mastered!</span>
              </span>
            )}

            {/* Strict Card-Only English / Hindi Toggle */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
              <Languages className="ml-1.5 h-3.5 w-3.5 text-[#FF6B00]" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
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
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === 'hi'
                    ? 'bg-[#0E1324] text-white'
                    : 'text-slate-600 hover:text-[#0E1324]'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F3F8FF]">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-[#FF6B00] transition-all duration-300"
          />
        </div>
      </div>

      {/* Main Question Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          {currentCard.subject && (
            <span className="rounded-md bg-[#F3F8FF] px-2.5 py-1 font-bold text-[#0E1324]">
              {currentCard.subject}
            </span>
          )}
          {currentCard.topic && (
            <span className="rounded-md bg-[#F8FAFC] px-2.5 py-1 font-medium text-slate-600">
              {currentCard.topic}
            </span>
          )}
        </div>

        <h1 className="whitespace-pre-line text-base font-bold leading-relaxed text-[#0E1324] sm:text-lg">
          {questionText}
        </h1>

        <div className="mt-5 space-y-2.5">
          {options.map((optText, idx) => {
            const isPicked = selectedOption === idx;
            const isCorrectOpt = feedback && feedback.correctOption === idx;
            const isWrongPicked =
              feedback && isPicked && !feedback.isCorrect;

            let optionStyle =
              'border-[#E2E8F0] bg-[#FFFFFF] text-[#0E1324] hover:border-[#FF6B00] hover:bg-[#F8FAFC]';
            if (isCorrectOpt) {
              optionStyle =
                'border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold';
            } else if (isWrongPicked) {
              optionStyle =
                'border-rose-400 bg-rose-50 text-rose-900 font-semibold';
            } else if (feedback) {
              optionStyle = 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-500';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={submitting || Boolean(feedback)}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition disabled:cursor-default ${optionStyle}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      isCorrectOpt
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : isWrongPicked
                          ? 'border-rose-500 bg-rose-600 text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                    }`}
                  >
                    {OPTION_LETTERS[idx] || idx + 1}
                  </span>
                  <span className="leading-relaxed">{optText}</span>
                </div>

                {isCorrectOpt && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {isWrongPicked && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <p className="mt-4 text-xs font-semibold text-rose-600">{errorMsg}</p>
        )}

        {/* Instant Feedback + Bilingual Explanation */}
        {feedback && (
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-xs font-bold ${
                feedback.isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <span>
                {feedback.isCorrect
                  ? feedback.updatedCard?.is_mastered
                    ? 'Correct! Card Mastered and cleared from your due queue.'
                    : `Correct! Scheduled next review at ${getIntervalLabel(
                        feedback.updatedCard?.interval_stage
                      )}.`
                  : 'Incorrect — Reset to Day 1 so you can re-drill this tomorrow.'}
              </span>

              {feedback.updatedCard?.is_mastered && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Award className="h-3 w-3" />
                  Mastered!
                </span>
              )}
            </div>

            {explanationText && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0E1324]">
                  {lang === 'hi' ? 'व्याख्या (Solution)' : 'Explanation'}
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {explanationText}
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextCard}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
              >
                <span>
                  {currentIdx + 1 < totalCards
                    ? 'Next Card →'
                    : 'View Sprint Summary →'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
