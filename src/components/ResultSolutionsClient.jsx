'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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
import { setCachedSolutionQuestions } from '@/lib/questionCache';
import { computeCutoffReadiness } from '@/lib/analytics';
import VideoSolutionToggle from '@/components/VideoSolutionToggle';
import ReportIssueModal from '@/components/ReportIssueModal';
import { exitFullscreenSafely } from '@/lib/fullscreen';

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
  initialReportedIds = [],
  topperStats = null,
  studentName = 'Aspirant',
  rankInfo = { rank: 1, totalParticipants: 1, percentile: 100 },
  siteName = 'ReeMock',
}) {
  const [lang, setLang] = useState('en');
  const [solutionFilter, setSolutionFilter] = useState('attempted'); // attempted | skipped | incorrect | all
  const [expandedSolutions, setExpandedSolutions] = useState(() => new Set());
  const [bookmarkedSet, setBookmarkedSet] = useState(
    () => new Set(initialBookmarkedIds)
  );
  const [reportTarget, setReportTarget] = useState(null);
  const [reportedIds, setReportedIds] = useState(
    () => new Set(initialReportedIds)
  );
  const [reportToast, setReportToast] = useState('');
  const [challengeCopied, setChallengeCopied] = useState(false);

  useEffect(() => {
    exitFullscreenSafely();
  }, []);

  useEffect(() => {
    if (attempt?.id && Array.isArray(questions) && questions.length > 0) {
      setCachedSolutionQuestions(attempt.id, userId, questions);
    }
  }, [attempt?.id, userId, questions]);

  const questionMeta = useMemo(() => {
    const items = questions.map((q, idx) => {
      const ans = answerMap[q.id];
      const selected =
        ans?.selected_option !== null && ans?.selected_option !== undefined
          ? ans.selected_option
          : null;
      const isAttempted = selected !== null;
      const isCorrect = isAttempted && selected === q.correct_option;
      const isIncorrect = isAttempted && !isCorrect;
      const isSkipped = !isAttempted;
      return { q, idx, selected, isAttempted, isCorrect, isIncorrect, isSkipped };
    });
    return {
      items,
      attemptedCount: items.filter((i) => i.isAttempted).length,
      skippedCount: items.filter((i) => i.isSkipped).length,
      incorrectCount: items.filter((i) => i.isIncorrect).length,
      allCount: items.length,
    };
  }, [questions, answerMap]);

  const filteredQuestions = useMemo(() => {
    if (solutionFilter === 'attempted') {
      return questionMeta.items.filter((i) => i.isAttempted);
    }
    if (solutionFilter === 'skipped') {
      return questionMeta.items.filter((i) => i.isSkipped);
    }
    if (solutionFilter === 'incorrect') {
      return questionMeta.items.filter((i) => i.isIncorrect);
    }
    return questionMeta.items;
  }, [questionMeta.items, solutionFilter]);

  function toggleExplanation(questionId) {
    setExpandedSolutions((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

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

  function openReportModal(e, question, questionNumber) {
    e.preventDefault();
    e.stopPropagation();
    if (reportedIds.has(question.id)) return;
    setReportTarget({
      questionId: question.id,
      questionNumber,
      sectionName: question.section_name || '',
    });
  }

  function handleReportSubmitted(questionId) {
    setReportedIds((prev) => new Set(prev).add(questionId));
    setReportToast('Issue reported. Thanks for helping improve ReeMock.');
    window.setTimeout(() => setReportToast(''), 4500);
  }

  const wrongOrSkippedCount =
    Number(attempt.wrong_count || 0) + Number(attempt.unattempted_count || 0);

  async function handleChallengeFriend() {
    const challengeUrl = `${window.location.origin}/test/${test.id}?challenge=${attempt.id}`;
    const whatsappMessage = `I scored ${Number(attempt.score).toFixed(
      2
    )} (${Number(attempt.accuracy).toFixed(1)}% accuracy) on "${
      test.title
    }" at ${siteName}! Think you can beat me? Try now: ${challengeUrl}`;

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

    // Crisp ReeMock Light Card Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, '#F3F8FF');
    bgGrad.addColorStop(0.5, '#FFFFFF');
    bgGrad.addColorStop(1, '#FFF3EB');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Top Navy Header Stripe
    ctx.fillStyle = '#0E1324';
    ctx.fillRect(44, 44, 992, 165);

    // Saffron Accent Line
    ctx.fillStyle = '#FF6B00';
    ctx.fillRect(44, 209, 992, 8);

    // Card Outer Border
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 992, 992);

    // Branding
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(siteName || 'ReeMock').toUpperCase(), 96, 122);
    ctx.fillStyle = '#FF6B00';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Zero Noise. Pure Practice.', 96, 162);

    // Rank Badge Pill
    ctx.fillStyle = 'rgba(255, 107, 0, 0.16)';
    ctx.fillRect(720, 96, 264, 52);
    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 2;
    ctx.strokeRect(720, 96, 264, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VERIFIED SCORECARD', 852, 130);
    ctx.textAlign = 'left';

    // Student & Test Title
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ASPIRANT', 96, 282);
    ctx.fillStyle = '#0E1324';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(String(studentName).slice(0, 28), 96, 342);

    ctx.fillStyle = '#FF6B00';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(String(test.title).slice(0, 42), 96, 398);

    // Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 434);
    ctx.lineTo(984, 434);
    ctx.stroke();

    // 4 Stat Boxes
    const cards = [
      {
        label: 'SCORE',
        value: `${Number(attempt.score).toFixed(2)}`,
        color: '#0E1324',
        x: 96,
        y: 480,
      },
      {
        label: 'ACCURACY',
        value: `${Number(attempt.accuracy).toFixed(1)}%`,
        color: '#FF6B00',
        x: 560,
        y: 480,
      },
      {
        label: 'ALL-INDIA RANK',
        value: `#${rankInfo.rank} / ${rankInfo.totalParticipants}`,
        color: '#B45309',
        x: 96,
        y: 700,
      },
      {
        label: 'PERCENTILE',
        value: `${rankInfo.percentile}%`,
        color: '#047857',
        x: 560,
        y: 700,
      },
    ];

    cards.forEach((card) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(card.x, card.y, 424, 180);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.strokeRect(card.x, card.y, 424, 180);

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(card.label, card.x + 32, card.y + 56);

      ctx.fillStyle = card.color;
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText(card.value, card.x + 32, card.y + 134);
    });

    // Footer
    ctx.fillStyle = '#475569';
    ctx.font = '24px sans-serif';
    ctx.fillText(
      `Correct: ${attempt.correct_count}   |   Wrong: ${attempt.wrong_count}   |   Skipped: ${attempt.unattempted_count}`,
      96,
      948
    );
    ctx.fillStyle = '#FF6B00';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('reemock.vercel.app', 96, 998);

    const link = document.createElement('a');
    link.download = 'reemock-rank-card.png';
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
              {siteName} — Official Scorecard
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
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#FF6B00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {test.title} — Result &amp; Solutions
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintScorecard}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E1324] shadow-sm transition hover:border-[#FF6B00] sm:text-sm"
          >
            <Printer className="h-4 w-4 text-[#FF6B00]" />
            <span>Download / Print Scorecard (PDF)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadRankCard}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 sm:text-sm"
          >
            <ImageIcon className="h-4 w-4 text-amber-600" />
            <Download className="h-3.5 w-3.5" />
            <span>Download Rank Card (PNG)</span>
          </button>

          <button
            type="button"
            onClick={handleChallengeFriend}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:text-sm"
          >
            {challengeCopied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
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
              className="inline-flex items-center gap-2 rounded-md bg-[#FF6B00] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#EA580C] sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Re-Attempt Wrong &amp; Skipped Questions</span>
            </Link>
          )}

          <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white p-1 shadow-sm">
          <Languages className="ml-2 h-4 w-4 text-[#FF6B00]" />
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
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
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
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

      {/* Scorecard (Printable Container) */}
      <div className="print-scorecard space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-orange-200 bg-[#FFF3EB] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF6B00]">
            <Trophy className="h-4 w-4" /> Total Score
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {Number(attempt.score).toFixed(2)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Target className="h-4 w-4 text-blue-600" /> Accuracy
          </div>
          <p className="mt-2 text-2xl font-extrabold text-blue-700">
            {Number(attempt.accuracy).toFixed(1)}%
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Correct
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {attempt.correct_count}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
            <XCircle className="h-4 w-4" /> Wrong
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {attempt.wrong_count}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Clock className="h-4 w-4 text-amber-600" /> Time Spent
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {formatDuration(attempt.time_spent_seconds)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Unattempted: {attempt.unattempted_count}
          </p>
        </div>
      </div>

      {/* You vs Topper vs Average & Cutoff Readiness Meter */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#0E1324]">
              <Users className="h-4 w-4 text-[#FF6B00]" />
              <span>You vs. Topper vs. Average</span>
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Rank #{rankInfo.rank} of {rankInfo.totalParticipants} (
              {rankInfo.percentile}%ile)
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Metric</th>
                  <th className="py-2 text-[#FF6B00]">You</th>
                  <th className="py-2 text-amber-700">Topper</th>
                  <th className="py-2 text-slate-600">Class Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 text-slate-600">Score</td>
                  <td className="py-2.5 font-bold text-[#0E1324]">
                    {Number(attempt.score).toFixed(2)}
                  </td>
                  <td className="py-2.5 font-bold text-amber-700">
                    {topperStats?.topper_score !== null &&
                    topperStats?.topper_score !== undefined
                      ? Number(topperStats.topper_score).toFixed(2)
                      : '—'}
                  </td>
                  <td className="py-2.5 text-slate-600">
                    {topperStats?.avg_score !== null &&
                    topperStats?.avg_score !== undefined
                      ? Number(topperStats.avg_score).toFixed(2)
                      : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-slate-600">Accuracy %</td>
                  <td className="py-2.5 font-bold text-blue-700">
                    {Number(attempt.accuracy).toFixed(1)}%
                  </td>
                  <td className="py-2.5 font-bold text-amber-700">
                    {topperStats?.topper_accuracy !== null &&
                    topperStats?.topper_accuracy !== undefined
                      ? `${Number(topperStats.topper_accuracy).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="py-2.5 text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2.5 text-slate-600">Avg Sec / Question</td>
                  <td className="py-2.5 font-bold text-[#0E1324]">
                    {yourAvgTimePerQ}s
                  </td>
                  <td className="py-2.5 font-bold text-amber-700">
                    {topperAvgTimePerQ !== null ? `${topperAvgTimePerQ}s` : '—'}
                  </td>
                  <td className="py-2.5 text-slate-400">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#0E1324]">
                <Gauge className="h-4 w-4 text-blue-600" />
                <span>Cutoff Predictor &amp; Exam Readiness</span>
              </h2>
              <span
                className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                  cutoff.tier === 'safe'
                    ? 'bg-emerald-50 text-emerald-700'
                    : cutoff.tier === 'borderline'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                }`}
              >
                {cutoff.status}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Your Score:{' '}
                <strong className="text-[#0E1324]">
                  {Number(attempt.score).toFixed(2)}
                </strong>{' '}
                / {cutoff.maxScore}
              </span>
              <span className="text-slate-600">
                Cutoff Benchmark:{' '}
                <strong className="text-amber-700">
                  {cutoff.cutoffTarget}
                </strong>{' '}
                {cutoff.isDefaultBenchmark ? '(65% target)' : '(admin cutoff)'}
              </span>
            </div>

            <div className="relative mt-3 h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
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
                className="absolute top-0 bottom-0 w-0.5 bg-[#0E1324]"
                style={{ left: `${cutoff.cutoffPct}%` }}
              />
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Navy vertical marker shows the target cutoff line (
            {cutoff.cutoffTarget} marks).
          </p>
        </div>
      </div>

      {/* Section-wise Summary */}
      {sectionSummary.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-[#0E1324]">
              Section-wise Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Section</th>
                  <th className="px-4 py-2.5">Questions</th>
                  <th className="px-4 py-2.5">Correct</th>
                  <th className="px-4 py-2.5">Wrong</th>
                  <th className="px-4 py-2.5">Unattempted</th>
                  <th className="px-4 py-2.5">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sectionSummary.map((sec) => {
                  const att = sec.correct + sec.wrong;
                  const acc = att > 0 ? ((sec.correct / att) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={sec.name}>
                      <td className="px-4 py-2.5 font-semibold text-[#0E1324]">
                        {sec.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{sec.total}</td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-700">
                        {sec.correct}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-rose-600">{sec.wrong}</td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {sec.unattempted}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[#FF6B00]">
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

      {/* Question-by-Question Review with Clean Filter Tabs */}
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Solution Review
          </h2>

          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white p-1">
            {[
              { id: 'attempted', label: `Attempted (${questionMeta.attemptedCount})` },
              { id: 'skipped', label: `Skipped (${questionMeta.skippedCount})` },
              { id: 'incorrect', label: `Incorrect (${questionMeta.incorrectCount})` },
              { id: 'all', label: `All (${questionMeta.allCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSolutionFilter(tab.id)}
                className={`rounded px-3 py-1.5 text-xs font-bold transition ${
                  solutionFilter === tab.id
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#0E1324]">
              No questions in &ldquo;{solutionFilter}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setSolutionFilter('all')}
              className="mt-3 rounded-md bg-[#0E1324] px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              View All ({questionMeta.allCount})
            </button>
          </div>
        ) : (
        filteredQuestions.map(({ q, idx, selected, isCorrect, isSkipped: isUnattempted }) => {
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
          const hasExtras = Boolean(
            explanation ||
              q.shortcut_en ||
              q.shortcut_hi ||
              q.formula ||
              q.common_mistake_en ||
              q.common_mistake_hi ||
              q.estimated_seconds ||
              q.video_solution_url
          );
          const isExpanded = expandedSolutions.has(q.id);
          const isBookmarked = bookmarkedSet.has(q.id);

          return (
            <div
              key={q.id}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-[#FFF3EB] px-2 py-0.5 font-bold text-[#FF6B00]">
                    Q{idx + 1}
                  </span>
                  {q.section_name && (
                    <span className="rounded bg-[#F3F8FF] px-2 py-0.5 font-medium text-[#0E1324]">
                      {q.section_name}
                    </span>
                  )}
                  {isUnattempted ? (
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                      <MinusCircle className="h-3.5 w-3.5" /> Unattempted
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                      <XCircle className="h-3.5 w-3.5" /> Incorrect
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => openReportModal(e, q, idx + 1)}
                    disabled={reportedIds.has(q.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      reportedIds.has(q.id)
                        ? 'cursor-default border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'cursor-pointer border-[#E2E8F0] bg-white text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00]'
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
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        isBookmarked ? 'fill-amber-500 text-amber-500' : ''
                      }`}
                    />
                    <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm font-medium leading-relaxed text-[#0E1324]">
                {questionText}
              </p>

              {q.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={q.image_url}
                  alt={`Question ${idx + 1} diagram`}
                  className="mt-3 max-h-60 rounded-md border border-slate-200 object-contain"
                />
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {options.map((optText, optIdx) => {
                  const isRightOpt = optIdx === q.correct_option;
                  const isUserChoice = optIdx === selected;

                  let optStyle =
                    'border-slate-200 bg-[#F8FAFC] text-slate-700';
                  if (isRightOpt) {
                    optStyle =
                      'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium';
                  } else if (isUserChoice && !isRightOpt) {
                    optStyle =
                      'border-rose-300 bg-rose-50 text-rose-900';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${optStyle}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-bold">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{optText}</span>
                      </div>
                      {isRightOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      {isUserChoice && !isRightOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                    </div>
                  );
                })}
              </div>

              {hasExtras && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => toggleExplanation(q.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>Hide Explanation</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>Show Explanation</span>
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-3">
                      {explanation && (
                        <div className="rounded-md border border-blue-100 bg-[#F3F8FF] p-3 text-xs leading-relaxed text-slate-700">
                          <span className="font-bold text-[#0E1324]">
                            Explanation:{' '}
                          </span>
                          {explanation}
                        </div>
                      )}

                      {(q.shortcut_en ||
                        q.shortcut_hi ||
                        q.formula ||
                        q.common_mistake_en ||
                        q.common_mistake_hi ||
                        q.estimated_seconds) && (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {(q.shortcut_en || q.shortcut_hi) && (
                            <div className="rounded-md border border-orange-200 bg-[#FFF7ED] p-3 text-xs text-[#0E1324]">
                              <p className="font-extrabold text-[#FF6B00]">
                                Shortcut / Exam Trick
                              </p>
                              <p className="mt-1 leading-relaxed text-slate-700">
                                {lang === 'hi' && q.shortcut_hi
                                  ? q.shortcut_hi
                                  : q.shortcut_en || q.shortcut_hi}
                              </p>
                            </div>
                          )}

                          {q.formula && (
                            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#0E1324]">
                              <p className="font-extrabold text-[#0E1324]">
                                Key Formula
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-slate-700">
                                {q.formula}
                              </p>
                            </div>
                          )}

                          {(q.common_mistake_en || q.common_mistake_hi) && (
                            <div className="rounded-md border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
                              <p className="font-extrabold text-rose-700">
                                Common Mistake Alert
                              </p>
                              <p className="mt-1 leading-relaxed">
                                {lang === 'hi' && q.common_mistake_hi
                                  ? q.common_mistake_hi
                                  : q.common_mistake_en || q.common_mistake_hi}
                              </p>
                            </div>
                          )}

                          {q.estimated_seconds && (
                            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-600">
                              <p className="font-extrabold text-[#0E1324]">
                                Benchmark Solving Time
                              </p>
                              <p className="mt-1 font-bold text-[#FF6B00]">
                                ~{q.estimated_seconds} seconds recommended
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <VideoSolutionToggle url={q.video_solution_url} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
        )}
      </div>

      {reportToast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{reportToast}</span>
        </div>
      )}

      <ReportIssueModal
        key={reportTarget?.questionId || 'closed'}
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        questionId={reportTarget?.questionId || null}
        questionNumber={reportTarget?.questionNumber || null}
        sectionName={reportTarget?.sectionName || ''}
        testId={test?.id || null}
        isLoggedIn={Boolean(userId)}
        onSubmitted={handleReportSubmitted}
      />
    </div>
  );
}
