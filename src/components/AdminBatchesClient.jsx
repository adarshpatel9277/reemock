'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminBatchesClient({ exams, initialBatches }) {
  const [batches, setBatches] = useState(initialBatches);
  const [editingId, setEditingId] = useState(null);
  const [planType, setPlanType] = useState('batch');
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [priceInr, setPriceInr] = useState(299);
  const [validityDays, setValidityDays] = useState(180);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function resetForm() {
    setEditingId(null);
    setPlanType('batch');
    setExamId(exams[0]?.id ?? '');
    setTitle('');
    setSlug('');
    setDescription('');
    setPriceInr(299);
    setValidityDays(180);
    setIsPublished(true);
  }

  function startEdit(batch) {
    setEditingId(batch.id);
    setPlanType(batch.plan_type);
    setExamId(batch.exam_id ?? '');
    setTitle(batch.title);
    setSlug(batch.slug);
    setDescription(batch.description ?? '');
    setPriceInr(batch.price_inr);
    setValidityDays(batch.validity_days);
    setIsPublished(Boolean(batch.is_published));
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const payload = {
        exam_id: planType === 'all_access_pass' ? null : examId || null,
        title: title.trim(),
        slug: slug.trim() || toSlug(title),
        plan_type: planType,
        description: description.trim() || null,
        price_inr: Number(priceInr),
        validity_days: Number(validityDays),
        is_published: isPublished,
      };

      const res = await fetch('/api/admin/batches', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'batch',
          ...(editingId ? { id: editingId } : {}),
          payload,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result?.batch) {
        setErrorMsg(result?.error || 'Failed to save batch.');
        return;
      }

      const data = result.batch;
      if (editingId) {
        setBatches((prev) => prev.map((b) => (b.id === editingId ? data : b)));
        setStatusMsg(`Updated "${data.title}".`);
      } else {
        setBatches((prev) => [data, ...prev]);
        setStatusMsg(`Created "${data.title}".`);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(batch) {
    setBusyId(batch.id);
    try {
      const res = await fetch('/api/admin/batches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'batch',
          id: batch.id,
          payload: { is_published: !batch.is_published },
        }),
      });

      if (res.ok) {
        setBatches((prev) =>
          prev.map((b) =>
            b.id === batch.id ? { ...b, is_published: !b.is_published } : b
          )
        );
      }
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(batch) {
    if (!window.confirm(`Delete batch "${batch.title}"?`)) return;
    setBusyId(batch.id);
    try {
      const res = await fetch(
        `/api/admin/batches?kind=batch&id=${encodeURIComponent(batch.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not delete batch.');
        return;
      }
      setBatches((prev) => prev.filter((b) => b.id !== batch.id));
      if (editingId === batch.id) resetForm();
      setStatusMsg(`Deleted "${batch.title}".`);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Paid Batches &amp; All-Access Passes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, publish, or remove exam batches and All-Access Passes.
          </p>
        </div>

        <Link
          href="/admin/coupons"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0E1324] shadow-sm hover:border-[#FF6B00] hover:text-[#FF6B00]"
        >
          <Tag className="h-4 w-4 text-[#FF6B00]" />
          <span>Manage Discount Coupons</span>
        </Link>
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

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0E1324]">
            {editingId ? 'Edit Plan' : 'Create New Batch / Pass'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={planType}
            onChange={(e) => setPlanType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          >
            <option value="batch">Individual Paid Batch (batch)</option>
            <option value="all_access_pass">
              All-Access Pass (all_access_pass)
            </option>
          </select>

          {planType === 'batch' && (
            <select
              required
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="">Select Exam</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Plan Title"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug (optional)"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <input
            type="number"
            required
            min={1}
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            placeholder="Price (INR ₹)"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />

          <input
            type="number"
            required
            min={1}
            value={validityDays}
            onChange={(e) => setValidityDays(e.target.value)}
            placeholder="Validity (Days)"
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#FF6B00]"
            />
            Published on Storefront
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#EA580C] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Plan'
                  : 'Create Plan'}
            </span>
          </button>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {batches.map((b) => {
          const isPass = b.plan_type === 'all_access_pass';
          return (
            <div
              key={b.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm ${
                isPass
                  ? 'border-orange-200 bg-[#FFFDFB]'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-xs font-semibold text-[#0E1324]">
                    {isPass && <Sparkles className="h-3 w-3 text-[#FF6B00]" />}
                    {isPass
                      ? 'All-Access Pass'
                      : b.exams?.name ?? 'Exam Batch'}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => togglePublish(b)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      b.is_published
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {b.is_published ? 'Published' : 'Draft'}
                  </button>
                </div>
                <h3 className="mt-3 text-lg font-bold text-[#0E1324]">
                  {b.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                <p className="mt-3 text-xl font-extrabold text-[#0E1324]">
                  ₹{b.price_inr}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    / {b.validity_days} days
                  </span>
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(b)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => handleDelete(b)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
