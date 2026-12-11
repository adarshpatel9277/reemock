'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Database,
  Filter,
  Search,
  Target,
  Upload,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

export default function AdminCoverageClient({
  exams = [],
  rows = [],
  unmappedCount = 0,
}) {
  const [examFilter, setExamFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [defaultTarget, setDefaultTarget] = useState(50);
  const [deficitOnly, setDeficitOnly] = useState(false);

  const safeTarget = Math.max(1, Number(defaultTarget) || 50);

  const availableSubjects = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => {
      if (examFilter !== 'all' && r.examId !== examFilter) return;
      set.add(r.subject);
    });
    return Array.from(set).sort();
  }, [rows, examFilter]);

  const computedRows = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();

    return rows
      .filter((r) => {
        if (examFilter !== 'all' && r.examId !== examFilter) return false;
        if (subjectFilter !== 'all' && r.subject !== subjectFilter) return false;
        if (needle) {
          const hay = `${r.examName} ${r.subject} ${r.topic} ${r.stage}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      })
      .map((r) => {
        const target = r.customTarget || safeTarget;
        const deficit = Math.max(0, target - r.publishedCount);
        const pct = Math.min(100, Math.round((r.publishedCount / target) * 100));
        return {
          ...r,
          target,
          deficit,
          pct,
        };
      })
      .filter((r) => (!deficitOnly ? true : r.deficit > 0));
  }, [rows, examFilter, subjectFilter, searchTerm, safeTarget, deficitOnly]);

  const summary = useMemo(() => {
    return computedRows.reduce(
      (acc, r) => {
        acc.topics += 1;
        acc.published += r.publishedCount;
        acc.pending += r.pendingCount;
        acc.target += r.target;
        acc.deficit += r.deficit;
        return acc;
      },
      { topics: 0, published: 0, pending: 0, target: 0, deficit: 0 }
    );
  }, [computedRows]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <Target className="h-6 w-6 text-[#FF6B00]" />
            <span>Syllabus Coverage Tracker</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track published questions, pending review queues, topic targets, and
            content deficits across every exam syllabus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/questions"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <Database className="h-3.5 w-3.5" />
            <span>Question Bank</span>
          </Link>
          <Link
            href="/admin/questions/import"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#EA580C]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Bulk Import Wizard</span>
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Topics Tracked
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {summary.topics}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Exam -&gt; Subject -&gt; Topic rows
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Published Questions
          </p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {summary.published}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Live mapped appearances across filter
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Pending Questions
          </p>
          <p className="mt-2 text-2xl font-extrabold text-amber-700">
            {summary.pending}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Draft, pending review, or approved
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#FF6B00]">
            Total Question Deficit
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#FF6B00]">
            {summary.deficit}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Needed to meet {summary.target} target pool
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <AdminField label="Filter by Exam" helper="Scope topics to one exam.">
          <select
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value);
              setSubjectFilter('all');
            }}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          >
            <option value="all">All Exams ({exams.length})</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="Filter by Subject" helper="Filter within selected exam.">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          >
            <option value="all">All Subjects</option>
            {availableSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField
          label="Default Target / Topic"
          helper="Used when syllabus JSON has no custom count."
        >
          <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
            <input
              type="number"
              min={1}
              max={1000}
              value={defaultTarget}
              onChange={(e) => setDefaultTarget(e.target.value)}
              className="w-full bg-transparent px-3 py-2 text-sm font-bold text-[#0E1324] focus:outline-none"
            />
            <span className="border-l border-[#E2E8F0] bg-slate-100 px-2.5 py-2 text-xs font-bold text-slate-600">
              Qs
            </span>
          </div>
        </AdminField>

        <AdminField label="Search Topic" helper="Match exam, subject, or topic.">
          <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 focus-within:border-[#FF6B00] focus-within:bg-white">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. Percentage"
              className="w-full bg-transparent text-sm text-[#0E1324] placeholder-slate-400 focus:outline-none"
            />
          </div>
        </AdminField>

        <AdminField label="Deficit View" helper="Focus only on gap topics.">
          <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0E1324]">
            <input
              type="checkbox"
              checked={deficitOnly}
              onChange={(e) => setDeficitOnly(e.target.checked)}
              className="h-4 w-4 accent-[#FF6B00]"
            />
            <Filter className="h-3.5 w-3.5 text-[#FF6B00]" />
            <span>Show Deficit Only</span>
          </label>
        </AdminField>
      </div>

      {unmappedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900">
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            {unmappedCount} question(s) in the bank are not yet mapped to any
            exam in question_exam_map and are excluded from per-exam coverage.
          </span>
          <Link
            href="/admin/questions"
            className="font-bold text-[#FF6B00] underline hover:no-underline"
          >
            Map Questions in Bank -&gt;
          </Link>
        </div>
      )}

      {/* Coverage Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Exam</th>
                <th className="px-4 py-3.5">Subject</th>
                <th className="px-4 py-3.5">Topic</th>
                <th className="px-4 py-3.5 text-right">Published</th>
                <th className="px-4 py-3.5 text-right">Pending</th>
                <th className="px-4 py-3.5 text-right">Target</th>
                <th className="px-4 py-3.5">Deficit &amp; Progress</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {computedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    No syllabus topics or mapped questions match the current
                    filters. Add syllabus topics under{' '}
                    <Link
                      href="/admin/exams"
                      className="font-bold text-[#FF6B00] hover:underline"
                    >
                      Exams &amp; Hierarchy
                    </Link>{' '}
                    or import mapped questions via{' '}
                    <Link
                      href="/admin/questions/import"
                      className="font-bold text-[#FF6B00] hover:underline"
                    >
                      Bulk Import Wizard
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                computedRows.map((row) => {
                  const isComplete = row.deficit === 0;
                  return (
                    <tr key={row.key} className="hover:bg-[#F8FAFC]">
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#0E1324]">
                        {row.examName}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {row.subject}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#0E1324]">
                            {row.topic}
                          </span>
                          {row.stage && (
                            <span className="rounded bg-[#F3F8FF] px-2 py-0.5 text-[10px] font-bold text-[#0E1324]">
                              {row.stage}
                            </span>
                          )}
                          {row.inSyllabus && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              Syllabus
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          {row.publishedCount}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {row.pendingCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                            <Clock className="h-3 w-3" />
                            {row.pendingCount}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400">
                            0
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-[#0E1324]">
                        {row.target}
                      </td>
                      <td className="min-w-[180px] px-4 py-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          {isComplete ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              0 (Target Met)
                            </span>
                          ) : (
                            <span className="font-bold text-[#FF6B00]">
                              -{row.deficit} needed
                            </span>
                          )}
                          <span className="text-[11px] font-semibold text-slate-500">
                            {row.pct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              isComplete ? 'bg-emerald-500' : 'bg-[#FF6B00]'
                            }`}
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/admin/questions?q=${encodeURIComponent(row.topic)}`}
                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
