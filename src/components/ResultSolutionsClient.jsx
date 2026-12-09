'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Flag,
  Gauge,
  Image as ImageIcon,
  Languages,
  MinusCircle,
  Printer,
  RotateCcw,
  Share2,
  Target,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { computeCutoffReadiness } from '@/lib/analytics';
import VideoSolutionToggle from '@/components/VideoSolutionToggle';

function formatDuration(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}m ${rem}s`;
}

const REPORT_PRESETS = [
  'Wrong Answer Key',
  'Hindi Translation Error',
  'Typo / Unclear Question',
  'Custom Note',
];

export default function ResultSolutionsClient({
  test,
  attempt,
  questions,
  answerMap,
  userId,
  initialBookmarkedIds,
  topperStats = null,
  studentName = 'Aspirant',
  rankInfo = { rank: 1, totalParticipants: 1, percentile: 100 },
}) {
  const [lang, setLang] = useState('en');
  const [bookmarkedSet, setBookmarkedSet] = useState(
    () => new Set(initialBookmarkedIds)
  );
  const [reportingQuestionId, setReportingQuestionId] = useState(null);
  const [reportPreset, setReportPreset] = useState(REPORT_PRESETS[0]);
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportedIds, setReportedIds] = useState(() => new Set());
  const [reportError, setReportError] = useState('');
  const [challengeCopied, setChallengeCopied] = useState(false);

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

  function openReportForm(questionId) {
    setReportError('');
    if (reportingQuestionId === questionId) {
      setReportingQuestionId(null);
      return;
    }
    setReportingQuestionId(questionId);
    setReportPreset(REPORT_PRESETS[0]);
    setReportNote('');
  }

  async function submitQuestionReport(e, questionId) {
    e.preventDefault();
    setReportError('');

    const trimmedNote = reportNote.trim();
    const finalReason =
      reportPreset === 'Custom Note'
        ? trimmedNote
        : trimmedNote
          ? `${reportPreset}: ${trimmedNote}`
          : reportPreset;

    if (!finalReason) {
      setReportError('Please enter a brief description of the issue.');
      return;
    }

    setReportBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('question_reports').insert({
        user_id: userId,
        question_id: questionId,
        test_id: test.id,
        reason: finalReason,
        status: 'open',
      });

      if (error) {
        setReportError(error.message);
        return;
      }

      setReportedIds((prev) => new Set(prev).add(questionId));
      setReportingQuestionId(null);
      setReportNote('');
    } finally {
      setReportBusy(false);
    }
  }

  const wrongOrSkippedCount =
    Number(attempt.wrong_count || 0) + Number(attempt.unattempted_count || 0);

  async function handleChallengeFriend() {
    const challengeUrl = `${window.location.origin}/test/${test.id}?challenge=${attempt.id}`;
    const whatsappMessage = `I scored ${Number(attempt.score).toFixed(
      2
    )} (${Number(attempt.accuracy).toFixed(1)}% accuracy) on "${
      test.title
    }" at Null Mock! Think you can beat me? Try now: ${challengeUrl}`;

    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setChallengeCopied(true);
      setTimeout(() => setChallengeCopied(false), 3000);
    } catch {
      window.prompt('Copy this challenge link to share with your friend:', whatsappMessage);
    }
  }

  const totalQuestions = Math.max(1, questions.length);
  const yourAvgTimePerQ = Number(
    (Number(attempt.time_spent_seconds || 0) / totalQuestions).toFixed(1)
  );
  const topperAvgTimePerQ =
    topperStats && topperStats.topper_time_seconds !== null && topperStats.topper_time_seconds !== undefined
      ? Number((Number(topperStats.topper_time_seconds) / totalQuestions).toFixed(1))
      : null;

  const cutoff = useMemo(
    () =>
      computeCutoffReadiness(
        attempt.score,
        questions.length,
        test.positive_marks,
        test.cutoff_marks
      ),
    [attempt.score, questions.length, test.positive_marks, test.cutoff_marks]
  );

  function handlePrintScorecard() {
    window.print();
  }

  function handleDownloadRankCard() {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, '#020617');
    bgGrad.addColorStop(0.55, '#0f172a');
    bgGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle indigo glow
    const glow = ctx.createRadialGradient(850, 180, 30, 850, 180, 420);
    glow.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1080);

    // Card Border
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 992, 992);

    // Branding
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('NULL MOCK', 96, 128);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px sans-serif';
    ctx.fillText('Zero Noise. Pure Practice.', 96, 164);

    // Rank Badge Pill
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fillRect(720, 96, 264, 52);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(720, 96, 264, 52);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VERIFIED SCORECARD', 852, 130);
    ctx.textAlign = 'left';

    // Student & Test Title
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '26px sans-serif';
    ctx.fillText('ASPIRANT', 96, 260);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(String(studentName).slice(0, 28), 96, 322);

    ctx.fillStyle = '#a5b4fc';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(String(test.title).slice(0, 42), 96, 386);

    // Divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 430);
    ctx.lineTo(984, 430);
    ctx.stroke();

    // 4 Stat Boxes
    const cards = [
      {
        label: 'SCORE',
        value: `${Number(attempt.score).toFixed(2)}`,
        color: '#ffffff',
        x: 96,
        y: 480,
      },
      {
        label: 'ACCURACY',
        value: `${Number(attempt.accuracy).toFixed(1)}%`,
        color: '#22d3ee',
        x: 560,
        y: 480,
      },
      {
        label: 'ALL-INDIA RANK',
        value: `#${rankInfo.rank} / ${rankInfo.totalParticipants}`,
        color: '#fbbf24',
        x: 96,
        y: 700,
      },
      {
        label: 'PERCENTILE',
        value: `${rankInfo.percentile}%`,
        color: '#34d399',
        x: 560,
        y: 700,
      },
    ];

    cards.forEach((card) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(card.x, card.y, 424, 180);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
      ctx.lineWidth = 2;
      ctx.strokeRect(card.x, card.y, 424, 180);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(card.label, card.x + 32, card.y + 56);

      ctx.fillStyle = card.color;
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText(card.value, card.x + 32, card.y + 134);
    });

    // Footer
    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px sans-serif';
    ctx.fillText(
      `Correct: ${attempt.correct_count}   |   Wrong: ${attempt.wrong_count}   |   Skipped: ${attempt.unattempted_count}`,
      96,
      948
    );
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('reemock.vercel.app', 96, 998);

    const link = document.createElement('a');
    link.download = 'null-mock-rank-card.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <div className="space-y-8">
      {/* Print-only Branded Header */}
      <div className="print-only border-b pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              Null Mock — Official Scorecard
            </h1>
            <p className="text-xs">Zero Noise. Pure Practice. • reemock.vercel.app</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-bold">{studentName}</p>
            <p>{test.title}</p>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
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

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintScorecard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500 sm:text-sm"
          >
            <Printer className="h-4 w-4 text-indigo-400" />
            <span>Download / Print Scorecard (PDF)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadRankCard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 sm:text-sm"
          >
            <ImageIcon className="h-4 w-4 text-amber-400" />
            <Download className="h-3.5 w-3.5" />
            <span>Download Rank Card (PNG)</span>
          </button>

          <button
            type="button"
            onClick={handleChallengeFriend}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 sm:text-sm"
          >
            {challengeCopied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span>Copied! Share on WhatsApp</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>Challenge a Friend</span>
              </>
            )}
          </button>

          {wrongOrSkippedCount > 0 && (
            <Link
              href={`/test/${test.id}?mode=reattempt&from=${attempt.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Re-Attempt Wrong &amp; Skipped Questions</span>
            </Link>
          )}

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
      </div>

      {/* Scorecard (Printable Container) */}
      <div className="print-scorecard space-y-6">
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

      {/* You vs Topper vs Average & Cutoff Readiness Meter */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Users className="h-4 w-4 text-indigo-400" />
              <span>You vs. Topper vs. Average</span>
            </h2>
            <span className="text-xs text-slate-400">
              Rank #{rankInfo.rank} of {rankInfo.totalParticipants} (
              {rankInfo.percentile}%ile)
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2">Metric</th>
                  <th className="py-2 text-indigo-300">You</th>
                  <th className="py-2 text-amber-300">Topper</th>
                  <th className="py-2 text-slate-300">Class Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                <tr>
                  <td className="py-2.5 text-slate-300">Score</td>
                  <td className="py-2.5 font-bold text-white">
                    {Number(attempt.score).toFixed(2)}
                  </td>
                  <td className="py-2.5 font-bold text-amber-300">
                    {topperStats?.topper_score !== null &&
                    topperStats?.topper_score !== undefined
                      ? Number(topperStats.topper_score).toFixed(2)
                      : '—'}
                  </td>
                  <td className="py-2.5 text-slate-300">
                    {topperStats?.avg_score !== null &&
                    topperStats?.avg_score !== undefined
                      ? Number(topperStats.avg_score).toFixed(2)
                      : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-slate-300">Accuracy %</td>
                  <td className="py-2.5 font-bold text-cyan-300">
                    {Number(attempt.accuracy).toFixed(1)}%
                  </td>
                  <td className="py-2.5 font-bold text-amber-300">
                    {topperStats?.topper_accuracy !== null &&
                    topperStats?.topper_accuracy !== undefined
                      ? `${Number(topperStats.topper_accuracy).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="py-2.5 text-slate-500">—</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-slate-300">Avg Sec / Question</td>
                  <td className="py-2.5 font-bold text-white">
                    {yourAvgTimePerQ}s
                  </td>
                  <td className="py-2.5 font-bold text-amber-300">
                    {topperAvgTimePerQ !== null ? `${topperAvgTimePerQ}s` : '—'}
                  </td>
                  <td className="py-2.5 text-slate-500">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <Gauge className="h-4 w-4 text-cyan-400" />
                <span>Cutoff Predictor &amp; Exam Readiness</span>
              </h2>
              <span
                className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                  cutoff.tier === 'safe'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : cutoff.tier === 'borderline'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {cutoff.status}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-400">
                Your Score:{' '}
                <strong className="text-white">
                  {Number(attempt.score).toFixed(2)}
                </strong>{' '}
                / {cutoff.maxScore}
              </span>
              <span className="text-slate-300">
                Cutoff Benchmark:{' '}
                <strong className="text-amber-300">
                  {cutoff.cutoffTarget}
                </strong>{' '}
                {cutoff.isDefaultBenchmark ? '(65% target)' : '(admin cutoff)'}
              </span>
            </div>

            <div className="relative mt-3 h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  cutoff.tier === 'safe'
                    ? 'bg-emerald-500'
                    : cutoff.tier === 'borderline'
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${Math.max(4, cutoff.progressPct)}%` }}
              />
              <div
                title={`Cutoff: ${cutoff.cutoffTarget}`}
                className="absolute top-0 bottom-0 w-0.5 bg-white"
                style={{ left: `${cutoff.cutoffPct}%` }}
              />
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            White vertical marker shows the target cutoff line (
            {cutoff.cutoffTarget} marks).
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

      </div>

      {/* Question-by-Question Review */}
      <div className="no-print space-y-4">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openReportForm(q.id)}
                    disabled={reportedIds.has(q.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      reportedIds.has(q.id)
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-rose-500/50 hover:text-rose-300'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>
                      {reportedIds.has(q.id) ? 'Reported' : 'Report Issue'}
                    </span>
                  </button>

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

              <VideoSolutionToggle url={q.video_solution_url} />

              {reportingQuestionId === q.id && (
                <form
                  onSubmit={(e) => submitQuestionReport(e, q.id)}
                  className="mt-4 space-y-3 rounded-xl border border-rose-500/30 bg-slate-950/90 p-3.5"
                >
                  <p className="text-xs font-semibold text-rose-200">
                    Report Question Issue
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {REPORT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReportPreset(preset)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          reportPreset === preset
                            ? 'bg-rose-600 text-white'
                            : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    placeholder={
                      reportPreset === 'Custom Note'
                        ? 'Describe the issue...'
                        : 'Optional note (e.g. option B should be 120)...'
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  {reportError && (
                    <p className="text-xs text-rose-300">{reportError}</p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReportingQuestionId(null)}
                      className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reportBusy}
                      className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                      {reportBusy ? 'Submitting...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
