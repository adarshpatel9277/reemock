'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  Loader2,
  Mail,
  Save,
  User,
  X,
  XCircle,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function AdminReportInspectorModal({
  reportId,
  onClose,
  onReportUpdated,
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [report, setReport] = useState(null);
  const [questionId, setQuestionId] = useState(null);

  const [questionEn, setQuestionEn] = useState('');
  const [questionHi, setQuestionHi] = useState('');
  const [optionsEn, setOptionsEn] = useState(['', '', '', '']);
  const [optionsHi, setOptionsHi] = useState(['', '', '', '']);
  const [correctOption, setCorrectOption] = useState(0);
  const [explanationEn, setExplanationEn] = useState('');
  const [explanationHi, setExplanationHi] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('moderate');

  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      try {
        const res = await fetch(
          `/api/admin/reports?reportId=${encodeURIComponent(reportId)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok || !data?.report) {
          setErrorMsg(data?.error || 'Could not load report details.');
          return;
        }

        setReport(data.report);
        const q = data.question;
        if (q) {
          setQuestionId(q.id);
          setQuestionEn(q.question_en || '');
          setQuestionHi(q.question_hi || '');
          setOptionsEn(
            Array.isArray(q.options_en) && q.options_en.length === 4
              ? q.options_en.map((v) => String(v ?? ''))
              : ['', '', '', '']
          );
          setOptionsHi(
            Array.isArray(q.options_hi) && q.options_hi.length === 4
              ? q.options_hi.map((v) => String(v ?? ''))
              : ['', '', '', '']
          );
          setCorrectOption(Math.min(3, Math.max(0, Number(q.correct_option ?? 0))));
          setExplanationEn(q.explanation_en || '');
          setExplanationHi(q.explanation_hi || '');
          setSubject(q.subject || q.section_name || '');
          setTopic(q.topic || q.chapter_name || '');
          setDifficulty(q.difficulty || 'moderate');
        } else {
          setQuestionId(null);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Network error while loading report details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (reportId) {
      loadDetails();
    }

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  useEffect(() => {
    function handleEsc(e) {
      if (e.key === 'Escape' && !saving) onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, saving]);

  function updateOption(setter, idx, value) {
    setter((prev) => prev.map((item, i) => (i === idx ? value : item)));
  }

  async function submitAction(targetStatus, includeQuestionSave) {
    setSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        reportId,
        status: targetStatus,
      };

      if (includeQuestionSave && questionId) {
        payload.questionUpdate = {
          id: questionId,
          question_en: questionEn,
          question_hi: questionHi,
          options_en: optionsEn,
          options_hi: optionsHi,
          correct_option: correctOption,
          explanation_en: explanationEn,
          explanation_hi: explanationHi,
          subject,
          topic,
          difficulty,
        };
      }

      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not update report.');
        return;
      }

      onReportUpdated?.({
        reportId,
        status: data.status || targetStatus,
        questionText:
          data.question?.question_en ||
          data.question?.question_hi ||
          questionEn ||
          questionHi,
        sectionName: data.question?.section_name || subject,
      });
      onClose();
    } catch {
      setErrorMsg('Network error while saving changes.');
    } finally {
      setSaving(false);
    }
  }

  const formattedDate = report?.createdAt
    ? new Date(report.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const statusBadge =
    report?.status === 'resolved'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : report?.status === 'dismissed'
        ? 'bg-slate-100 text-slate-700 border-slate-200'
        : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-3 backdrop-blur-xs sm:p-5"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="my-4 w-full max-w-4xl rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Flag className="h-4 w-4 text-rose-600" />
              <h2 className="text-lg font-extrabold text-[#0E1324] sm:text-xl">
                Report Inspector &amp; Question Editor
              </h2>
              {report && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusBadge}`}
                >
                  {report.status}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Review the reported issue, edit the source question directly, and mark resolved.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl border border-[#E2E8F0] p-2 text-slate-500 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-[#FF6B00]" />
            <p className="mt-3 text-xs font-semibold">
              Loading report and question data...
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Report Details Summary Card */}
            {report && (
              <div className="grid gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <User className="h-3.5 w-3.5 text-[#FF6B00]" />
                    Reporter
                  </span>
                  <p className="text-sm font-bold text-[#0E1324]">
                    {report.studentName}
                  </p>
                  {report.studentEmail && (
                    <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span className="truncate">{report.studentEmail}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    Test &amp; Date
                  </span>
                  <p className="line-clamp-1 text-xs font-bold text-[#0E1324]">
                    {report.testTitle}
                  </p>
                  {report.testId && (
                    <a
                      href={`/test/${report.testId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Open Test <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {formattedDate && (
                    <p className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="h-3 w-3" />
                      <span>{formattedDate}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <Flag className="h-3.5 w-3.5 text-rose-600" />
                    Reason &amp; Comment
                  </span>
                  <p className="inline-block rounded bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">
                    {report.reasonCategory}
                  </p>
                  {report.studentComment ? (
                    <p className="text-xs leading-relaxed text-[#0E1324]">
                      &ldquo;{report.studentComment}&rdquo;
                    </p>
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      No extra comment submitted.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Question Form */}
            {questionId ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <AdminField label="Subject / Section" required>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                  <AdminField label="Topic / Chapter">
                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                  <AdminField label="Difficulty">
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                    >
                      <option value="easy">Easy</option>
                      <option value="moderate">Moderate</option>
                      <option value="hard">Hard</option>
                    </select>
                  </AdminField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <AdminField label="Question Text (English)" required>
                    <textarea
                      rows={3}
                      value={questionEn}
                      onChange={(e) => setQuestionEn(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                  <AdminField label="Question Text (Hindi)">
                    <textarea
                      rows={3}
                      value={questionHi}
                      onChange={(e) => setQuestionHi(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0E1324]">
                      Options (English)
                    </p>
                    {OPTION_LABELS.map((label, idx) => (
                      <div key={label} className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0E1324] text-xs font-bold text-white">
                          {label}
                        </span>
                        <input
                          type="text"
                          value={optionsEn[idx] || ''}
                          onChange={(e) =>
                            updateOption(setOptionsEn, idx, e.target.value)
                          }
                          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0E1324]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0E1324]">
                      Options (Hindi)
                    </p>
                    {OPTION_LABELS.map((label, idx) => (
                      <div key={label} className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F3F8FF] text-xs font-bold text-[#0E1324]">
                          {label}
                        </span>
                        <input
                          type="text"
                          value={optionsHi[idx] || ''}
                          onChange={(e) =>
                            updateOption(setOptionsHi, idx, e.target.value)
                          }
                          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0E1324]"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <AdminField label="Correct Option" required>
                  <div className="grid grid-cols-4 gap-2">
                    {OPTION_LABELS.map((label, idx) => {
                      const active = Number(correctOption) === idx;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setCorrectOption(idx)}
                          className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] hover:border-[#FF6B00]'
                          }`}
                        >
                          Option {label}
                        </button>
                      );
                    })}
                  </div>
                </AdminField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <AdminField label="Explanation (English)">
                    <textarea
                      rows={3}
                      value={explanationEn}
                      onChange={(e) => setExplanationEn(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                  <AdminField label="Explanation (Hindi)">
                    <textarea
                      rows={3}
                      value={explanationHi}
                      onChange={(e) => setExplanationHi(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0E1324]"
                    />
                  </AdminField>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] p-5 text-center text-xs text-slate-600">
                The linked question could not be found in the bank (it may have been deleted). You can still mark this report resolved or dismiss it below.
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitAction('resolved', false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mark Resolved (No Edit)</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitAction('dismissed', false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Dismiss Report</span>
                </button>
              </div>

              {questionId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitAction('resolved', true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#EA580C] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {saving
                      ? 'Saving & Resolving...'
                      : 'Save Question & Mark Resolved'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
