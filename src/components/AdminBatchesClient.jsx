'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';
import { getBatchDiscountPercent, getBatchFeaturesList } from '@/lib/pricing';

const VALIDITY_PRESETS = [30, 90, 180, 365];

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getDefaultFeaturesInput(list) {
  if (Array.isArray(list) && list.length > 0) {
    return list.map((item) => String(item || '').trim()).filter(Boolean);
  }
  return [
    'Full-length bilingual mock tests (EN & HI)',
    'All year-wise question-based PYQ CBT papers',
    'All-India rank, percentile & weak-section analytics',
  ];
}

export default function AdminBatchesClient({ exams, initialBatches }) {
  const [batches, setBatches] = useState(initialBatches);
  const [editingId, setEditingId] = useState(null);

  // Basic Info
  const [planType, setPlanType] = useState('batch');
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [isPopular, setIsPopular] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  // Pricing & Validity
  const [priceInr, setPriceInr] = useState('199');
  const [mrpInr, setMrpInr] = useState('499');
  const [validityDays, setValidityDays] = useState('90');

  // Features Builder
  const [features, setFeatures] = useState(() => getDefaultFeaturesInput());
  const [newFeatureText, setNewFeatureText] = useState('');

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const numericPrice = Math.max(0, Number(priceInr) || 0);
  const numericMrp = mrpInr !== '' ? Math.max(0, Number(mrpInr) || 0) : null;
  const numericValidity = Math.max(1, Number(validityDays) || 1);
  const discountPercent = getBatchDiscountPercent(numericPrice, numericMrp);

  const selectedExamName =
    exams.find((item) => item.id === examId)?.name || 'Target Exam';

  const previewFeatures =
    features.length > 0
      ? features
      : getBatchFeaturesList({ plan_type: planType });

  function resetForm() {
    setEditingId(null);
    setPlanType('batch');
    setExamId(exams[0]?.id ?? '');
    setTitle('');
    setSlug('');
    setDescription('');
    setIsPopular(false);
    setIsPublished(true);
    setPriceInr('199');
    setMrpInr('499');
    setValidityDays('90');
    setFeatures(getDefaultFeaturesInput());
    setNewFeatureText('');
  }

  function startEdit(batch) {
    setEditingId(batch.id);
    setPlanType(batch.plan_type || 'batch');
    setExamId(batch.exam_id ?? exams[0]?.id ?? '');
    setTitle(batch.title || '');
    setSlug(batch.slug || '');
    setDescription(batch.description ?? '');
    setIsPopular(Boolean(batch.is_popular));
    setIsPublished(Boolean(batch.is_published));
    setPriceInr(String(batch.price_inr ?? 199));
    setMrpInr(
      batch.original_price_inr !== null &&
        batch.original_price_inr !== undefined
        ? String(batch.original_price_inr)
        : batch.mrp_inr !== null && batch.mrp_inr !== undefined
          ? String(batch.mrp_inr)
          : ''
    );
    setValidityDays(String(batch.validity_days ?? 90));
    setFeatures(getDefaultFeaturesInput(batch.features));
    setNewFeatureText('');
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function addFeatureItem() {
    const cleaned = newFeatureText.trim();
    if (!cleaned) return;
    setFeatures((prev) => [...prev, cleaned]);
    setNewFeatureText('');
  }

  function moveFeature(index, direction) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= features.length) return;
    setFeatures((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIndex];
      copy[nextIndex] = temp;
      return copy;
    });
  }

  function removeFeature(index) {
    setFeatures((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      const cleanedTitle = title.trim();
      const cleanedSlug = slug.trim() || toSlug(cleanedTitle);
      const cleanedFeatures = features
        .map((item) => String(item || '').trim())
        .filter(Boolean);

      const payload = {
        exam_id: planType === 'all_access_pass' ? null : examId || null,
        title: cleanedTitle,
        slug: cleanedSlug,
        plan_type: planType,
        description: description.trim() || null,
        price_inr: numericPrice,
        original_price_inr:
          numericMrp && numericMrp > numericPrice ? numericMrp : null,
        validity_days: numericValidity,
        features: cleanedFeatures,
        is_popular: isPopular,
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

      // Preserve client-entered optional display fields if DB table lacks optional columns
      const mergedBatch = {
        ...result.batch,
        original_price_inr:
          result.batch.original_price_inr ?? payload.original_price_inr,
        features:
          Array.isArray(result.batch.features) && result.batch.features.length > 0
            ? result.batch.features
            : cleanedFeatures,
        is_popular:
          result.batch.is_popular !== undefined
            ? result.batch.is_popular
            : payload.is_popular,
      };

      if (editingId) {
        setBatches((prev) =>
          prev.map((b) => (b.id === editingId ? mergedBatch : b))
        );
        setStatusMsg(`Updated "${mergedBatch.title}".`);
      } else {
        setBatches((prev) => [mergedBatch, ...prev]);
        setStatusMsg(`Created "${mergedBatch.title}".`);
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324]">
            Batches &amp; All-Access Passes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure exam batches, pricing, discounts, validity, and plan
            features with real-time student card preview.
          </p>
        </div>

        <Link
          href="/admin/coupons"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0E1324] shadow-sm transition-colors hover:border-[#FF6B00] hover:text-[#FF6B00]"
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

      {/* 2-Column Builder + Live Student Preview */}
      <form
        onSubmit={handleSave}
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        {/* Left Column: Divided Form Sections */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {/* Section 1: Basic Info */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0E1324]">
                  1. Basic Information
                </h2>
                <p className="text-xs text-slate-500">
                  Identity, target examination, and store visibility settings.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#0E1324]"
                >
                  <X className="h-3.5 w-3.5" /> Cancel Edit
                </button>
              )}
            </div>

            <div className="space-y-4">
              <AdminField
                label="Plan Type"
                helper="All-Access Pass unlocks every published batch and mock test across exams."
              >
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setPlanType('batch')}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                      planType === 'batch'
                        ? 'bg-[#0E1324] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0E1324]'
                    }`}
                  >
                    Exam Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanType('all_access_pass')}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                      planType === 'all_access_pass'
                        ? 'bg-[#FF6B00] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0E1324]'
                    }`}
                  >
                    All-Access Pass
                  </button>
                </div>
              </AdminField>

              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  label="Batch Name"
                  required
                  helper="Headline displayed on the student pricing card."
                >
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!editingId) setSlug(toSlug(val));
                    }}
                    placeholder="e.g. SSC CGL Tier-1 + Tier-2 Complete Pass"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  />
                </AdminField>

                <AdminField
                  label="Target Exam"
                  helper={
                    planType === 'all_access_pass'
                      ? 'Covers all active examinations automatically.'
                      : 'Select which exam this batch prepares students for.'
                  }
                >
                  {planType === 'batch' ? (
                    <select
                      value={examId}
                      onChange={(e) => setExamId(e.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                    >
                      <option value="">All Exams / General</option>
                      {exams.map((exam) => (
                        <option key={exam.id} value={exam.id}>
                          {exam.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex h-[42px] items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-semibold text-amber-800">
                      <Crown className="h-4 w-4 text-[#FF6B00]" />
                      <span>Unlocks All Exams Platform-Wide</span>
                    </div>
                  )}
                </AdminField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField
                  label="URL Slug"
                  helper="Auto-generated unique URL identifier."
                >
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(toSlug(e.target.value))}
                    placeholder="ssc-cgl-complete-pass"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                  />
                </AdminField>

                <AdminField
                  label="Store Badges & Status"
                  helper="Highlight the best value plan for faster decisions."
                >
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0E1324]">
                      <input
                        type="checkbox"
                        checked={isPopular}
                        onChange={(e) => setIsPopular(e.target.checked)}
                        className="h-4 w-4 accent-[#FF6B00]"
                      />
                      Highlight as Most Popular
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0E1324]">
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#0E1324]"
                      />
                      Publish Live
                    </label>
                  </div>
                </AdminField>
              </div>

              <AdminField
                label="Short Description"
                helper="One crisp line summarizing who should enroll in this batch."
              >
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Covers latest TCS pattern bilingual mocks, sectionals, and full PYQ solutions."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
                />
              </AdminField>
            </div>
          </section>

          {/* Section 2: Pricing & Validity */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0E1324]">
                  2. Pricing &amp; Validity
                </h2>
                <p className="text-xs text-slate-500">
                  Set selling price, optional strikethrough MRP, and access duration.
                </p>
              </div>
              {discountPercent > 0 && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                  {discountPercent}% OFF Calculated
                </span>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField
                label="Batch Price"
                required
                helper="Final amount students pay in INR."
              >
                <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                  <span className="border-r border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-extrabold text-slate-700">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="199"
                    className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-[#0E1324] focus:outline-none"
                  />
                </div>
              </AdminField>

              <AdminField
                label="Original MRP (Optional)"
                helper="Must be higher than selling price to show strikethrough and % OFF."
              >
                <div className="flex items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                  <span className="border-r border-[#E2E8F0] bg-slate-100 px-3 py-2.5 text-xs font-extrabold text-slate-700">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={mrpInr}
                    onChange={(e) => setMrpInr(e.target.value)}
                    placeholder="499"
                    className="w-full bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#0E1324] focus:outline-none"
                  />
                  {discountPercent > 0 && (
                    <span className="mr-2 shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              </AdminField>

              <AdminField
                label="Validity Period"
                required
                className="sm:col-span-2"
                helper="Choose a quick preset or enter custom access duration in days."
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  {VALIDITY_PRESETS.map((preset) => {
                    const active = Number(validityDays) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setValidityDays(String(preset))}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                          active
                            ? 'border-[#FF6B00] bg-[#FFF7ED] text-[#FF6B00]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {preset} Days
                      </button>
                    );
                  })}

                  <div className="flex w-36 items-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus-within:border-[#FF6B00] focus-within:bg-white">
                    <input
                      type="number"
                      min={1}
                      required
                      value={validityDays}
                      onChange={(e) => setValidityDays(e.target.value)}
                      className="w-full bg-transparent px-3 py-2 text-sm font-bold text-[#0E1324] focus:outline-none"
                    />
                    <span className="border-l border-[#E2E8F0] bg-slate-100 px-2.5 py-2 text-xs font-bold text-slate-600">
                      Days
                    </span>
                  </div>
                </div>
              </AdminField>
            </div>
          </section>

          {/* Section 3: Batch Features Builder */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="mb-4 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#0E1324]">
                3. Included Features Checklist
              </h2>
              <p className="text-xs text-slate-500">
                Add key deliverables shown with green checkmarks inside the pricing card.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newFeatureText}
                onChange={(e) => setNewFeatureText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeatureItem();
                  }
                }}
                placeholder="e.g. 25 Full-Length Bilingual Mocks"
                className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={addFeatureItem}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0E1324] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B]"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {features.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-500">
                  No custom items added yet — standard feature highlights will display automatically.
                </p>
              ) : (
                features.map((item, idx) => (
                  <div
                    key={`${idx}-${item}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm font-medium text-[#0E1324]">
                        {item}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveFeature(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-[#0E1324] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFeature(idx, 1)}
                        disabled={idx === features.length - 1}
                        title="Move down"
                        className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-[#0E1324] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFeature(idx)}
                        title="Remove feature"
                        className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                Changes reflect immediately on the student Pricing &amp; Batches store.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#EA580C] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Saving Plan...'
                    : editingId
                    ? 'Update Batch Plan'
                    : 'Save & Publish Batch'}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Live Student Preview Card */}
        <div className="lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <p className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Live Student Store Preview</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#0E1324] shadow-sm">
                Real-Time
              </span>
            </p>

            <div
              className={`relative flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ${
                isPopular
                  ? 'border-2 border-[#FF6B00] shadow-md'
                  : 'border border-[#E2E8F0]'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  Most Popular
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                      planType === 'all_access_pass'
                        ? 'bg-amber-50 text-[#FF6B00]'
                        : 'bg-[#F3F8FF] text-[#0E1324]'
                    }`}
                  >
                    {planType === 'all_access_pass'
                      ? 'All-Access Pass'
                      : selectedExamName}
                  </span>
                  {!isPublished && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      Draft
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-xl font-extrabold text-[#0E1324]">
                  {title.trim() || 'Your Batch Title Preview'}
                </h3>

                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {description.trim() ||
                    'Bilingual full-length mock tests, chapter PYQs, and instant scorecard analysis.'}
                </p>

                <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-[#0E1324]">
                    ₹{numericPrice}
                  </span>
                  {numericMrp && numericMrp > numericPrice && (
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      ₹{numericMrp}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                  <span>Valid for {numericValidity} Days</span>
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                  {previewFeatures.map((feat, idx) => (
                    <li
                      key={`${idx}-${feat}`}
                      className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-slate-700"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <div className="w-full rounded-xl bg-[#FF6B00] px-4 py-3 text-center text-sm font-bold text-white shadow-sm">
                  Enroll Now
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Existing Batches Inventory */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0E1324]">
            Configured Plans &amp; Batches ({batches.length})
          </h2>
          <span className="text-xs font-medium text-slate-500">
            All prices displayed in INR
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {batches.map((b) => {
            const mrpVal = b.original_price_inr ?? b.mrp_inr;
            const pctOff = getBatchDiscountPercent(b.price_inr, mrpVal);
            const planFeatures = getBatchFeaturesList(b);
            return (
              <div
                key={b.id}
                className={`flex h-full flex-col justify-between rounded-2xl bg-white p-5 shadow-sm ${
                  b.is_popular
                    ? 'border-2 border-[#FF6B00]'
                    : 'border border-[#E2E8F0]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          b.plan_type === 'all_access_pass'
                            ? 'bg-amber-50 text-[#FF6B00]'
                            : 'bg-[#F3F8FF] text-[#0E1324]'
                        }`}
                      >
                        {b.plan_type === 'all_access_pass'
                          ? 'All-Access Pass'
                          : b.exams?.name || 'Exam Batch'}
                      </span>

                      {b.is_popular && (
                        <span className="rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Most Popular
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          b.is_published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(b)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                        title="Edit batch"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleDelete(b)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        title="Delete batch"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-[#0E1324]">
                    {b.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {b.description || 'No description provided.'}
                  </p>

                  {/* Formatted Badges Row */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#0E1324] px-2.5 py-1 text-xs font-extrabold text-white">
                      ₹{b.price_inr}
                    </span>
                    {Number(mrpVal) > Number(b.price_inr) && (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500 line-through">
                        ₹{mrpVal} MRP
                      </span>
                    )}
                    {pctOff > 0 && (
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {pctOff}% OFF
                      </span>
                    )}
                    <span className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {b.validity_days} Days Validity
                    </span>
                    <span className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {planFeatures.length} Features
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono text-[11px] text-slate-400">
                    /{b.slug}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => togglePublish(b)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00] disabled:opacity-50"
                  >
                    {b.is_published ? 'Move to Draft' : 'Publish Batch'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
