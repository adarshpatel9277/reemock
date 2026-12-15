'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

export default function AdminPyqClient({
  exams = [],
  initialPapers = [],
  candidateTests = [],
}) {
  const [papers, setPapers] = useState(initialPapers);
  const [availableCandidates, setAvailableCandidates] = useState(candidateTests);
  const [editingId, setEditingId] = useState(null);
  const [selectedTestId, setSelectedTestId] = useState(
    candidateTests[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [shift, setShift] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [filterExamId, setFilterExamId] = useState('all');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setYear(new Date().getFullYear());
    setShift('');
    setIsFree(true);
    setIsPublished(true);
  }

  function startEdit(paper) {
    setEditingId(paper.id);
    setTitle(paper.title || '');
    setYear(paper.year || new Date().getFullYear());
    setShift(paper.shift || '');
    setIsFree(paper.is_free !== false);
    setIsPublished(paper.is_published !== false);
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e) {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    const targetId = editingId || selectedTestId;
    if (!targetId) {
      setErrorMsg('Please select a mock test to tag as a PYQ paper.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/pyqs', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingId
            ? {
                id: editingId,
                payload: {
                  title,
                  year: Number(year) || null,
                  shift: shift.trim() || null,
                  is_free: isFree,
                  is_published: isPublished,
                },
              }
            : {
                id: targetId,
                title: title.trim() || undefined,
                year: Number(year) || new Date().getFullYear(),
                shift: shift.trim() || null,
                is_free: isFree,
                is_published: isPublished,
              }
        ),
      });

      const result = await res.json();
      if (!res.ok || !result.paper) {
        throw new Error(result.error || 'Failed to save PYQ paper.');
      }

      const normalized = {
        ...result.paper,
        questionCount: Array.isArray(result.paper.mock_test_questions)
          ? Number(result.paper.mock_test_questions[0]?.count ?? 0)
          : result.paper.questionCount ?? 0,
      };

      if (editingId) {
        setPapers((prev) =>
          prev.map((p) => (p.id === normalized.id ? normalized : p))
        );
        setStatusMsg('Updated PYQ paper metadata cleanly.');
      } else {
        setPapers((prev) => [normalized, ...prev]);
        setAvailableCandidates((prev) => {
          const next = prev.filter((c) => c.id !== normalized.id);
          setSelectedTestId(next[0]?.id ?? '');
          return next;
        });
        setStatusMsg('Tagged test into the Question-Only PYQ Library.');
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleUntag(paper) {
    if (
      !window.confirm(
        `Remove "${paper.title}" from the PYQ Library? (Its questions and mock test record remain safe.)`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/admin/pyqs?id=${paper.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setPapers((prev) => prev.filter((p) => p.id !== paper.id));
      setAvailableCandidates((prev) => [{ ...paper, test_type: 'mock', year: null }, ...prev]);
      setStatusMsg('Removed PYQ tag (questions preserved).');
    } else {
      const json = await res.json().catch(() => ({}));
      setErrorMsg(json.error || 'Failed to update PYQ tag.');
    }
  }

  const filteredPapers = papers.filter((p) =>
    filterExamId === 'all' ? true : p.exam_id === filterExamId
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Question-Based PYQ Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage year-wise Previous Year Question CBT papers. Build new PYQ sets in Smart Mock Builder or edit year &amp; shift tags here.
          </p>
        </div>

        <Link
          href="/admin/mocks/builder"
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
        >
          <Sparkles className="h-4 w-4" />
          <span>Create New PYQ Test</span>
        </Link>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#FF6B00]" />
            <h2 className="text-base font-bold text-[#0E1324]">
              {editingId ? 'Edit PYQ Paper Details' : 'Tag Existing Mock Test as PYQ'}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-[#F8FAFC]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!editingId && (
            <div className="sm:col-span-2 lg:col-span-3">
              <AdminField label="Select Published or Draft Mock Test" required>
                <select
                  value={selectedTestId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedTestId(id);
                    const picked = availableCandidates.find((c) => c.id === id);
                    if (picked && !title) setTitle(picked.title || '');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
                >
                  {availableCandidates.length === 0 ? (
                    <option value="">No untagged mock tests available</option>
                  ) : (
                    availableCandidates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.questionCount} Qs)
                      </option>
                    ))
                  )}
                </select>
              </AdminField>
            </div>
          )}

          <div className="sm:col-span-2">
            <AdminField label="PYQ Paper Title" required={Boolean(editingId)}>
              <input
                type="text"
                required={Boolean(editingId)}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SSC CGL 2024 Tier-I Official Paper (12 Sep Shift 1)"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
              />
            </AdminField>
          </div>

          <AdminField label="Exam Year" required>
            <input
              type="number"
              required
              min="1990"
              max="2099"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
          </AdminField>

          <AdminField label="Shift / Session">
            <input
              type="text"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              placeholder="e.g. Shift 1 • 12 Sep"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324]"
            />
          </AdminField>

          <AdminField label="Access Mode">
            <label className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-[#0E1324]">
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="h-4 w-4 accent-[#FF6B00]"
              />
              Free CBT Access
            </label>
          </AdminField>

          <AdminField label="Visibility">
            <label className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-[#0E1324]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#FF6B00]"
              />
              Published on /pyq
            </label>
          </AdminField>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving || (!editingId && availableCandidates.length === 0)}
            className="rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#EA580C] disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Changes'
                : 'Tag as PYQ Paper'}
          </button>

          {statusMsg && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {statusMsg}
            </span>
          )}
          {errorMsg && (
            <span className="text-sm font-medium text-rose-600">{errorMsg}</span>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0E1324]">
            <FileText className="h-4 w-4 text-[#FF6B00]" />
            <span>Active PYQ CBT Papers ({filteredPapers.length})</span>
          </h2>

          <select
            value={filterExamId}
            onChange={(e) => setFilterExamId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0E1324]"
          >
            <option value="all">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredPapers.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No question-based PYQ papers match this filter yet.
            </p>
          ) : (
            filteredPapers.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#0E1324] px-2 py-0.5 text-[10px] font-bold text-white">
                      {p.year || 'N/A'}
                    </span>
                    {p.exams?.name && (
                      <span className="rounded-md bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#FF6B00]">
                        {p.exams.name}
                      </span>
                    )}
                    <span className="rounded-md bg-[#F3F8FF] px-2 py-0.5 text-[10px] font-bold text-[#0E1324]">
                      {p.questionCount} Qs
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        p.is_published
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {p.is_published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-[#0E1324]">
                    {p.title}
                  </p>
                  {p.shift && (
                    <p className="text-xs text-slate-500">{p.shift}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/test/${p.id}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Open CBT Test"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Preview</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUntag(p)}
                    title="Remove from PYQ Library"
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
