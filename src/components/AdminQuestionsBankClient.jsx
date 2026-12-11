'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import AdminQuestionEditorModal from '@/components/AdminQuestionEditorModal';
import { canPublishQuestions, canReviewQuestions } from '@/lib/rbac';

const STATUS_BADGE = {
  published: 'bg-emerald-50 text-emerald-700',
  approved: 'bg-blue-50 text-blue-700',
  pending_review: 'bg-amber-50 text-amber-800',
  draft: 'bg-slate-100 text-slate-600',
  archived: 'bg-rose-50 text-rose-700',
};

export default function AdminQuestionsBankClient({
  exams = [],
  subjects = [],
  topics = [],
  initialData,
  initialStatusFilter = 'all',
  initialQuery = '',
  userRole = 'admin',
}) {
  const canPublish = canPublishQuestions(userRole);
  const canReview = canReviewQuestions(userRole);

  const [questions, setQuestions] = useState(initialData?.questions ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [totalMappings, setTotalMappings] = useState(
    initialData?.totalMappings ?? 0
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages ?? 1);

  const [qText, setQText] = useState(initialQuery);
  const [debouncedQ, setDebouncedQ] = useState(initialQuery);
  const [examFilter, setExamFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [archivedFilter, setArchivedFilter] = useState('exclude');
  const [validationTab, setValidationTab] = useState(false);

  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Bulk exam mapping / taxonomy modal controls
  const [showBulkMapModal, setShowBulkMapModal] = useState(false);
  const [bulkExamIds, setBulkExamIds] = useState([]);
  const [showBulkTaxModal, setShowBulkTaxModal] = useState(false);
  const [bulkSubjectInput, setBulkSubjectInput] = useState('');
  const [bulkTopicInput, setBulkTopicInput] = useState('');

  // Editor modal
  const [editorQuestion, setEditorQuestion] = useState(undefined); // undefined=closed, null=new, obj=edit

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const examNameById = Object.fromEntries(exams.map((e) => [e.id, e.name]));

  // Debounce search text
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(qText);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [qText]);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        q: debouncedQ,
        examId: examFilter,
        subject: subjectFilter,
        topic: topicFilter,
        difficulty: difficultyFilter,
        status: statusFilter,
        archived: archivedFilter,
        validation: validationTab ? 'issues' : 'all',
      });
      const res = await fetch(`/api/admin/questions?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not load questions.');
        return;
      }
      setQuestions(data.questions ?? []);
      setTotalCount(data.totalCount ?? 0);
      setTotalPages(data.totalPages ?? 1);
      if (data.totalMappings !== undefined) {
        setTotalMappings(data.totalMappings);
      }
    } finally {
      setLoading(false);
    }
  }, [
    page,
    pageSize,
    debouncedQ,
    examFilter,
    subjectFilter,
    topicFilter,
    difficultyFilter,
    statusFilter,
    archivedFilter,
    validationTab,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchQuestions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchQuestions]);

  const pageIds = questions.map((q) => q.id);
  const allOnPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  function toggleSelectPage() {
    setSelectAllMatching(false);
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  function toggleRow(id) {
    setSelectAllMatching(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function executeBulk(action, extra = {}) {
    setBulkBusy(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/questions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          questionIds: selectedIds,
          selectAllMatching,
          filters: {
            q: debouncedQ,
            examId: examFilter,
            subject: subjectFilter,
            topic: topicFilter,
            difficulty: difficultyFilter,
            status: statusFilter,
            archived: archivedFilter,
          },
          ...extra,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Bulk action failed.');
        return;
      }
      setStatusMsg(
        `Applied "${action.replace('_', ' ')}" to ${data.affected} question(s).`
      );
      setSelectedIds([]);
      setSelectAllMatching(false);
      setShowBulkMapModal(false);
      setShowBulkTaxModal(false);
      await fetchQuestions();
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleArchiveSingle(q) {
    setStatusMsg('');
    setErrorMsg('');
    const res = await fetch(
      `/api/admin/questions?id=${encodeURIComponent(q.id)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || 'Could not archive/delete question.');
      return;
    }
    setStatusMsg(
      data.archived
        ? 'Question soft-archived (preserved past student attempts).'
        : 'Deleted unused question.'
    );
    await fetchQuestions();
  }

  const effectiveSelectedCount = selectAllMatching
    ? totalCount
    : selectedIds.length;

  return (
    <div className="space-y-6">
      {/* Header + Stats (#17 Unique vs Total Mappings) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
            <Database className="h-6 w-6 text-[#FF6B00]" />
            <span>100k-Scale Question Bank</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paginated central repository supporting Select-All Bulk Publish (#1)
            and Multi-Exam Sharing (#17).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/questions/import"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0E1324] shadow-xs hover:border-[#FF6B00]"
          >
            <Upload className="h-4 w-4 text-[#FF6B00]" />
            <span>Bulk Import Wizard</span>
          </Link>
          <button
            type="button"
            onClick={() => setEditorQuestion(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#EA580C]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Question</span>
          </button>
        </div>
      </div>

      {/* #17 Unique vs Exam Mappings KPIs + Validation Toggle */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">
            Matching Unique Questions
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0E1324]">
            {totalCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">
            Total Exam Mappings (#17 Appearances)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#FF6B00]">
            {totalMappings}
          </p>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs font-bold text-[#0E1324]">
              Question Validation Report
            </p>
            <p className="text-[11px] text-slate-500">
              Show items missing Hindi, solutions, or exam tags
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setValidationTab((v) => !v);
              setPage(1);
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              validationTab
                ? 'bg-amber-600 text-white'
                : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
            }`}
          >
            {validationTab ? 'Showing Issues' : 'Audit Issues'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Search & Multi-Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={qText}
            onChange={(e) => setQText(e.target.value)}
            placeholder="Debounced search across questions..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={examFilter}
          onChange={(e) => {
            setExamFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
        >
          <option value="all">All Mapped Exams</option>
          {exams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.name}
            </option>
          ))}
        </select>

        <select
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={topicFilter}
          onChange={(e) => {
            setTopicFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0E1324]"
        >
          <option value="all">All Topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setPage(1);
            }}
            className="w-1/2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 text-xs font-semibold text-[#0E1324]"
          >
            <option value="all">Difficulty</option>
            <option value="easy">Easy</option>
            <option value="moderate">Moderate</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-1/2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 text-xs font-semibold text-[#0E1324]"
          >
            <option value="all">Status</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* MANDATORY Select All + Bulk Action Bar (#1) */}
      {(selectedIds.length > 0 || selectAllMatching) && (
        <div className="space-y-3 rounded-2xl border-2 border-[#FF6B00] bg-[#FFF7ED] p-4 shadow-sm">
          {allOnPageSelected && !selectAllMatching && totalCount > questions.length && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-xs">
              <span className="font-medium text-[#0E1324]">
                All <strong>{questions.length}</strong> questions on this page
                are selected.
              </span>
              <button
                type="button"
                onClick={() => setSelectAllMatching(true)}
                className="font-extrabold text-[#FF6B00] hover:underline"
              >
                Select all {totalCount} matching questions across all pages
              </button>
            </div>
          )}

          {selectAllMatching && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-300 bg-white px-3.5 py-2 text-xs">
              <span className="font-bold text-[#FF6B00]">
                Selected ALL {totalCount} matching questions across all pages!
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectAllMatching(false);
                  setSelectedIds([]);
                }}
                className="font-semibold text-slate-600 hover:underline"
              >
                Clear Selection
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-extrabold text-[#0E1324]">
              {effectiveSelectedCount} Question(s) Selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {canPublish && (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => executeBulk('publish')}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> Bulk Publish
                </button>
              )}
              {canReview && (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => executeBulk('approve')}
                  className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Bulk Approve
                </button>
              )}
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => executeBulk('draft')}
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
              >
                Move to Draft
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => {
                  setBulkExamIds([]);
                  setShowBulkMapModal(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B00] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                <Layers className="h-3.5 w-3.5" /> Bulk Map to Exams (#17)
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setShowBulkTaxModal(true)}
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00]"
              >
                Assign Subject/Topic
              </button>
              {statusFilter === 'archived' || archivedFilter === 'only' ? (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => executeBulk('restore')}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Bulk Restore
                </button>
              ) : (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => executeBulk('archive')}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                >
                  <Archive className="h-3.5 w-3.5" /> Bulk Archive
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Map to Exams Modal */}
      {showBulkMapModal && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-md">
          <h3 className="text-sm font-extrabold text-[#0E1324]">
            Bulk Map {effectiveSelectedCount} Question(s) to Exams (#17)
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Select target exams to map all chosen questions without duplicating records.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {exams.map((ex) => {
              const active = bulkExamIds.includes(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() =>
                    setBulkExamIds((prev) =>
                      prev.includes(ex.id)
                        ? prev.filter((x) => x !== ex.id)
                        : [...prev, ex.id]
                    )
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    active
                      ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324]'
                  }`}
                >
                  {ex.name}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={bulkBusy || bulkExamIds.length === 0}
              onClick={() =>
                executeBulk('map_exams', { examIds: bulkExamIds })
              }
              className="rounded-xl bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Confirm Exam Mapping
            </button>
            <button
              type="button"
              onClick={() => setShowBulkMapModal(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Bulk Assign Subject / Topic Modal */}
      {showBulkTaxModal && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-md">
          <h3 className="text-sm font-extrabold text-[#0E1324]">
            Bulk Assign Subject &amp; Topic ({effectiveSelectedCount} Questions)
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={bulkSubjectInput}
              onChange={(e) => setBulkSubjectInput(e.target.value)}
              placeholder="New Subject (leave blank to keep)"
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
            <input
              type="text"
              value={bulkTopicInput}
              onChange={(e) => setBulkTopicInput(e.target.value)}
              placeholder="New Chapter / Topic (leave blank to keep)"
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() =>
                executeBulk('assign_taxonomy', {
                  subject: bulkSubjectInput,
                  topic: bulkTopicInput,
                })
              }
              className="rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white"
            >
              Apply Taxonomy
            </button>
            <button
              type="button"
              onClick={() => setShowBulkTaxModal(false)}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Paginated Question Bank Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#0E1324]">
              {loading ? 'Loading...' : `${questions.length} shown on page ${page}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setArchivedFilter((prev) =>
                  prev === 'exclude' ? 'only' : 'exclude'
                );
                setPage(1);
              }}
              className="font-semibold text-slate-500 hover:text-[#FF6B00]"
            >
              {archivedFilter === 'only'
                ? 'Viewing Archived (Show Active)'
                : 'View Archived Questions'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">Rows per page:</span>
            {[25, 50].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 font-bold ${
                  pageSize === sz
                    ? 'bg-[#0E1324] text-white'
                    : 'bg-[#F8FAFC] text-slate-600'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectPage}
                    aria-label="Select all on page"
                    className="h-4 w-4 accent-[#FF6B00]"
                  />
                </th>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Mapped Exams (#17)</th>
                <th className="px-4 py-3">Subject &amp; Topic</th>
                <th className="px-4 py-3">Status &amp; Level</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-xs text-slate-500"
                  >
                    No questions match your selected filters.
                  </td>
                </tr>
              ) : (
                questions.map((q) => {
                  const checked =
                    selectAllMatching || selectedIds.includes(q.id);
                  const missingIssues = [];
                  if (!q.question_hi) missingIssues.push('No Hindi');
                  if (!q.explanation_en) missingIssues.push('No Solution');
                  if ((q.mapped_exam_ids?.length ?? 0) === 0)
                    missingIssues.push('Unmapped Exam');

                  return (
                    <tr key={q.id} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-4 py-3 align-top">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(q.id)}
                          aria-label="Select question"
                          className="mt-1 h-4 w-4 accent-[#FF6B00]"
                        />
                      </td>
                      <td className="max-w-md px-4 py-3 align-top">
                        <p className="line-clamp-2 text-xs font-semibold text-[#0E1324]">
                          {q.question_en}
                        </p>
                        {missingIssues.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {missingIssues.map((iss) => (
                              <span
                                key={iss}
                                className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
                              >
                                <AlertTriangle className="h-2.5 w-2.5" />
                                {iss}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap gap-1">
                          {(q.mapped_exam_ids ?? []).length === 0 ? (
                            <span className="text-[11px] text-slate-400">
                              Unmapped
                            </span>
                          ) : (
                            q.mapped_exam_ids.map((eid) => (
                              <span
                                key={eid}
                                className="rounded-full bg-[#F3F8FF] px-2 py-0.5 text-[10px] font-bold text-[#0E1324]"
                              >
                                {examNameById[eid] || 'Exam'}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top text-xs">
                        <p className="font-bold text-[#0E1324]">{q.subject}</p>
                        {q.topic && (
                          <p className="text-[11px] text-slate-500">{q.topic}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-block w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              STATUS_BADGE[q.status] || STATUS_BADGE.draft
                            }`}
                          >
                            {String(q.status || 'published').replace('_', ' ')}
                          </span>
                          <span className="text-[10px] font-semibold uppercase text-slate-500">
                            {q.difficulty || 'moderate'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditorQuestion(q)}
                            className="rounded-lg border border-[#E2E8F0] p-1.5 text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                            title="Edit Question"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchiveSingle(q)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Archive / Delete Question"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 font-bold text-[#0E1324] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </button>
          <span className="font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-3 py-1.5 font-bold text-[#0E1324] disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Pro Question Editor Modal (#10, #17, #18) */}
      {editorQuestion !== undefined && (
        <AdminQuestionEditorModal
          initialQuestion={editorQuestion}
          exams={exams}
          userRole={userRole}
          onClose={() => setEditorQuestion(undefined)}
          onSaved={async (_, msg) => {
            setEditorQuestion(undefined);
            setStatusMsg(msg);
            await fetchQuestions();
          }}
        />
      )}
    </div>
  );
}
