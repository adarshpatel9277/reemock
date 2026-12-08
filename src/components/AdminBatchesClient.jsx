'use client';

import { useState } from 'react';
import { CheckCircle2, Edit3, Plus, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function toSlug(text) {
  return text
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
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const supabase = createClient();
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

      if (editingId) {
        const { data, error } = await supabase
          .from('batches')
          .update(payload)
          .eq('id', editingId)
          .select('*, exams(name)')
          .single();

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        setBatches((prev) =>
          prev.map((b) => (b.id === editingId ? data : b))
        );
        setStatusMsg(`Updated "${data.title}".`);
        resetForm();
      } else {
        const { data, error } = await supabase
          .from('batches')
          .insert(payload)
          .select('*, exams(name)')
          .single();

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        setBatches((prev) => [data, ...prev]);
        setStatusMsg(`Created "${data.title}".`);
        resetForm();
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(batch) {
    const supabase = createClient();
    const { error } = await supabase
      .from('batches')
      .update({ is_published: !batch.is_published })
      .eq('id', batch.id);

    if (!error) {
      setBatches((prev) =>
        prev.map((b) =>
          b.id === batch.id ? { ...b, is_published: !b.is_published } : b
        )
      );
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Paid Batches &amp; All-Access Passes
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Create, edit, and publish individual exam batches (`batch`) or
          platform-wide passes (`all_access_pass`).
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            {editingId ? 'Edit Plan' : 'Create New Batch / Pass'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={planType}
            onChange={(e) => setPlanType(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug (optional)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            required
            min={1}
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            placeholder="Price (INR ₹)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <input
            type="number"
            required
            min={1}
            value={validityDays}
            onChange={(e) => setValidityDays(e.target.value)}
            placeholder="Validity (Days)"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Published on Storefront
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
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
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                isPass
                  ? 'border-indigo-500/50 bg-indigo-950/20'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-indigo-300">
                    {isPass && <Sparkles className="h-3 w-3 text-amber-400" />}
                    {isPass
                      ? 'All-Access Pass'
                      : b.exams?.name ?? 'Exam Batch'}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePublish(b)}
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      b.is_published
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {b.is_published ? 'Published' : 'Draft'}
                  </button>
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">{b.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{b.description}</p>
                <p className="mt-3 text-xl font-extrabold text-white">
                  ₹{b.price_inr}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    / {b.validity_days} days
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => startEdit(b)}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Plan
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
