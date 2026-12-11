'use client';

import { useState } from 'react';
import { BarChart3, Download, HelpCircle, Layers, TrendingUp } from 'lucide-react';

function downloadCsv(filename, headers, rows) {
  const esc = (val) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(esc).join(','),
    ...rows.map((r) => r.map(esc).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminAnalyticsClient({
  topExams = [],
  topTests = [],
  questionStats = [],
  skippedQuestions = [],
}) {
  const [tab, setTab] = useState('exams');

  function handleExportCsv() {
    if (tab === 'exams') {
      downloadCsv(
        'reemock-exam-analytics.csv',
        ['Exam Name', 'Total Attempts', 'Submitted', 'Avg Accuracy %'],
        topExams.map((e) => [e.name, e.attempts, e.submitted, e.avgAccuracy])
      );
    } else if (tab === 'tests') {
      downloadCsv(
        'reemock-test-analytics.csv',
        ['Test Title', 'Exam', 'Attempts', 'Avg Score', 'Avg Accuracy %'],
        topTests.map((t) => [
          t.title,
          t.examName,
          t.attempts,
          t.avgScore,
          t.avgAccuracy,
        ])
      );
    } else if (tab === 'accuracy') {
      downloadCsv(
        'reemock-question-accuracy.csv',
        ['Question', 'Subject', 'Topic', 'Responses', 'Correct %', 'Skip %'],
        questionStats.map((q) => [
          q.questionText,
          q.subject,
          q.topic,
          q.totalResponses,
          q.accuracyPct,
          q.skipPct,
        ])
      );
    } else {
      downloadCsv(
        'reemock-frequently-skipped.csv',
        ['Question', 'Subject', 'Topic', 'Responses', 'Skipped Count', 'Skip %'],
        skippedQuestions.map((q) => [
          q.questionText,
          q.subject,
          q.topic,
          q.totalResponses,
          q.skippedCount,
          q.skipPct,
        ])
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <BarChart3 className="h-6 w-6 text-[#FF6B00]" />
            <span>Content Performance Analytics</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real aggregate insights across exams, mock tests, question
            accuracy, and skip patterns.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#1e293b]"
        >
          <Download className="h-4 w-4 text-[#FF6B00]" />
          <span>Export Current View CSV</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-xs">
        {[
          { key: 'exams', label: `Most Attempted Exams (${topExams.length})`, icon: Layers },
          { key: 'tests', label: `Most Attempted Tests (${topTests.length})`, icon: TrendingUp },
          { key: 'accuracy', label: `Question Accuracy % (${questionStats.length})`, icon: HelpCircle },
          { key: 'skipped', label: `Frequently Skipped (${skippedQuestions.length})`, icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#FF6B00] text-white'
                  : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content Tables */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        {tab === 'exams' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Exam</th>
                  <th className="px-6 py-3">Total Attempts</th>
                  <th className="px-6 py-3">Submitted</th>
                  <th className="px-6 py-3">Avg Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topExams.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-xs text-slate-500">
                      No exam attempts recorded yet.
                    </td>
                  </tr>
                ) : (
                  topExams.map((e) => (
                    <tr key={e.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-6 py-3.5 font-bold text-[#0E1324]">{e.name}</td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700">{e.attempts}</td>
                      <td className="px-6 py-3.5 text-slate-600">{e.submitted}</td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          {e.avgAccuracy}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'tests' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Mock Test</th>
                  <th className="px-6 py-3">Exam</th>
                  <th className="px-6 py-3">Attempts</th>
                  <th className="px-6 py-3">Avg Score</th>
                  <th className="px-6 py-3">Avg Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topTests.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-500">
                      No mock test attempts recorded yet.
                    </td>
                  </tr>
                ) : (
                  topTests.map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-6 py-3.5 font-bold text-[#0E1324]">{t.title}</td>
                      <td className="px-6 py-3.5 text-xs font-semibold text-[#FF6B00]">{t.examName}</td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700">{t.attempts}</td>
                      <td className="px-6 py-3.5 font-semibold text-[#0E1324]">{t.avgScore}</td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                          {t.avgAccuracy}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {(tab === 'accuracy' || tab === 'skipped') && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Question</th>
                  <th className="px-6 py-3">Subject / Topic</th>
                  <th className="px-6 py-3">Responses</th>
                  <th className="px-6 py-3">Accuracy %</th>
                  <th className="px-6 py-3">Skip %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tab === 'accuracy' ? questionStats : skippedQuestions).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-500">
                      Not enough student responses yet to compute question metrics.
                    </td>
                  </tr>
                ) : (
                  (tab === 'accuracy' ? questionStats : skippedQuestions).map((q) => (
                    <tr key={q.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="max-w-md px-6 py-3.5">
                        <p className="line-clamp-2 text-xs font-medium text-[#0E1324]">
                          {q.questionText}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        <span className="font-semibold text-[#0E1324]">{q.subject}</span>
                        {q.topic ? ` • ${q.topic}` : ''}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700">
                        {q.totalResponses}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            q.accuracyPct < 45
                              ? 'bg-rose-50 text-rose-700'
                              : q.accuracyPct < 70
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {q.accuracyPct}%
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                          {q.skipPct}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
