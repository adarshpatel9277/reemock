'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Languages,
  MinusCircle,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function formatDuration(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}m ${rem}s`;
}

export default function ResultSolutionsClient({
  test,
  attempt,
  questions,
  answerMap,
  userId,
  initialBookmarkedIds,
}) {
  const [lang, setLang] = useState('en');
  const [bookmarkedSet, setBookmarkedSet] = useState(
    () => new Set(initialBookmarkedIds)
  );

  const sectionSummary = useMemo(() => {
    const grouped = {};
    questions.forEach((q) => {
      const sec = q.section_name || 'General';
      if (!grouped[sec]) {
        grouped[sec] = { name: sec, total: 0, correct: 0, wrong: 0, unattempted: 0 };
      }
      grouped[sec].total += 1;
      const sel = answerMap[q.id]?.selected_option;
      if (sel === null || sel === undefined) {
        grouped[sec].unattempted += 1;
      } else if (sel === q.correct_option) {
        grouped[sec].correct += 1;
      } else {
        grouped[sec].wrong += 1;
      }
    });
    return Object.values(grouped);
  }, [questions, answerMap]);

  async function toggleBookmark(questionId) {
    const supabase = createClient();
    const exists = bookmarkedSet.has(questionId);
    if (exists) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId);
      if (!error) {
        setBookmarkedSet((prev) => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
      }
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .upsert({ user_id: userId, question_id: questionId });
      if (!error) {
        setBookmarkedSet((prev) => new Set(prev).add(questionId));
      }
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            {test.title} — Result &amp; Solutions
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
          <Languages className="ml-2 h-4 w-4 text-indigo-400" />
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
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
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              lang === 'hi'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Scorecard */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-indigo-500/40 bg-indigo-950/30 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
            <Trophy className="h-4 w-4" /> Total Score
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {Number(attempt.score).toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Target className="h-4 w-4 text-cyan-400" /> Accuracy
          </div>
          <p className="mt-2 text-2xl font-extrabold text-cyan-300">
            {Number(attempt.accuracy).toFixed(1)}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> Correct
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {attempt.correct_count}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-400">
            <XCircle className="h-4 w-4" /> Wrong
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {attempt.wrong_count}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Clock className="h-4 w-4 text-amber-400" /> Time Spent
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {formatDuration(attempt.time_spent_seconds)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Unattempted: {attempt.unattempted_count}
          </p>
        </div>
      </div>

      {/* Section-wise Summary */}
      {sectionSummary.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="border-b border-slate-800 px-5 py-3">
            <h2 className="text-sm font-bold text-white">
              Section-wise Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-900 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Section</th>
                  <th className="px-4 py-2.5">Questions</th>
                  <th className="px-4 py-2.5">Correct</th>
                  <th className="px-4 py-2.5">Wrong</th>
                  <th className="px-4 py-2.5">Unattempted</th>
                  <th className="px-4 py-2.5">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {sectionSummary.map((sec) => {
                  const att = sec.correct + sec.wrong;
                  const acc = att > 0 ? ((sec.correct / att) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={sec.name}>
                      <td className="px-4 py-2.5 font-medium text-white">
                        {sec.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">{sec.total}</td>
                      <td className="px-4 py-2.5 text-emerald-400">
                        {sec.correct}
                      </td>
                      <td className="px-4 py-2.5 text-rose-400">{sec.wrong}</td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {sec.unattempted}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-indigo-300">
                        {acc}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question-by-Question Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">
          Question-by-Question Review
        </h2>

        {questions.map((q, idx) => {
          const ans = answerMap[q.id];
          const selected =
            ans?.selected_option !== null && ans?.selected_option !== undefined
              ? ans.selected_option
              : null;
          const isCorrect = selected !== null && selected === q.correct_option;
          const isUnattempted = selected === null;

          const questionText =
            lang === 'hi' && q.question_hi ? q.question_hi : q.question_en;
          const options =
            lang === 'hi' &&
            Array.isArray(q.options_hi) &&
            q.options_hi.some(Boolean)
              ? q.options_hi
              : q.options_en ?? [];
          const explanation =
            lang === 'hi' && q.explanation_hi
              ? q.explanation_hi
              : q.explanation_en;
          const isBookmarked = bookmarkedSet.has(q.id);

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-bold text-indigo-300">
                    Q{idx + 1}
                  </span>
                  {q.section_name && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {q.section_name}
                    </span>
                  )}
                  {isUnattempted ? (
                    <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      <MinusCircle className="h-3.5 w-3.5" /> Unattempted
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-300">
                      <XCircle className="h-3.5 w-3.5" /> Incorrect
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleBookmark(q.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    isBookmarked
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      isBookmarked ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                  <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </button>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm font-medium leading-relaxed text-white">
                {questionText}
              </p>

              {q.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={q.image_url}
                  alt={`Question ${idx + 1} diagram`}
                  className="mt-3 max-h-60 rounded-xl border border-slate-800 object-contain"
                />
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {options.map((optText, optIdx) => {
                  const isRightOpt = optIdx === q.correct_option;
                  const isUserChoice = optIdx === selected;

                  let optStyle =
                    'border-slate-800 bg-slate-950/70 text-slate-300';
                  if (isRightOpt) {
                    optStyle =
                      'border-emerald-500/60 bg-emerald-500/10 text-emerald-200';
                  } else if (isUserChoice && !isRightOpt) {
                    optStyle =
                      'border-rose-500/60 bg-rose-500/10 text-rose-200';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${optStyle}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-bold">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{optText}</span>
                      </div>
                      {isRightOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {isUserChoice && !isRightOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </div>
                  );
                })}
              </div>

              {explanation && (
                <div className="mt-4 rounded-xl border border-indigo-500/25 bg-indigo-950/20 p-3 text-xs leading-relaxed text-slate-300">
                  <span className="font-semibold text-indigo-300">
                    Explanation:{' '}
                  </span>
                  {explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
