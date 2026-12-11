'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Newspaper,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import AdminField from '@/components/AdminField';

const CATEGORIES = [
  'National',
  'Economy',
  'Polity',
  'Science & Tech',
  'Sports',
  'State',
];

const PERIOD_TYPES = [
  { value: 'daily', label: 'Daily Capsule' },
  { value: 'weekly', label: 'Weekly Digest' },
  { value: 'monthly', label: 'Monthly Digest' },
];

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function parseBulletLines(summary) {
  return String(summary || '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export default function AdminCurrentAffairsClient({
  initialItems = [],
  mockTests = [],
  loadError = '',
}) {
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('National');
  const [periodType, setPeriodType] = useState('daily');
  const [publishedDate, setPublishedDate] = useState(getTodayDateString);
  const [eventDate, setEventDate] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [linkedMockId, setLinkedMockId] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState(loadError);

  const mockTitleById = Object.fromEntries(
    mockTests.map((t) => [t.id, t.title])
  );
  const previewBullets = parseBulletLines(summary);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory('National');
    setPeriodType('daily');
    setPublishedDate(getTodayDateString());
    setEventDate('');
    setSourceUrl('');
    setSummary('');
    setLinkedMockId('');
    setIsPublished(true);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setTitle(item.title || item.headline || '');
    setCategory(item.category || 'National');
    setPeriodType(item.period_type || 'daily');
    setPublishedDate(
      item.published_date
        ? String(item.published_date).slice(0, 10)
        : getTodayDateString()
    );
    setEventDate(item.event_date ? String(item.event_date).slice(0, 10) : '');
    setSourceUrl(item.source_url || '');
    setSummary(item.summary || '');
    setLinkedMockId(item.linked_mock_id || '');
    setIsPublished(item.is_published !== false);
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
        title: title.trim(),
        category,
        period_type: periodType,
        published_date: publishedDate || getTodayDateString(),
        event_date: eventDate || null,
        source_url: sourceUrl.trim() || null,
        summary: summary.trim(),
        linked_mock_id: linkedMockId || null,
        is_published: isPublished,
      };

      const res = await fetch('/api/admin/current-affairs', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingId ? { id: editingId, payload } : payload
        ),
      });
      const result = await res.json();
      if (!res.ok || !result?.item) {
        setErrorMsg(result?.error || 'Could not save current affairs entry.');
        return;
      }

      const savedItem = {
        ...result.item,
        title: result.item.title ?? payload.title,
        period_type: result.item.period_type ?? payload.period_type,
        published_date: result.item.published_date ?? payload.published_date,
        event_date: result.item.event_date ?? payload.event_date,
        source_url: result.item.source_url ?? payload.source_url,
      };
      const itemTitle = savedItem.title || savedItem.headline || 'capsule';

      if (editingId) {
        setItems((prev) =>
          prev.map((it) => (it.id === editingId ? savedItem : it))
        );
        setStatusMsg(`Updated "${itemTitle}".`);
      } else {
        setItems((prev) => [savedItem, ...prev]);
        setStatusMsg(`Published "${itemTitle}".`);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    const label = item.headline || item.title || 'capsule';
    if (!window.confirm(`Delete "${label}"?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(
        `/api/admin/current-affairs?id=${encodeURIComponent(item.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== item.id));
        if (editingId === item.id) resetForm();
        setStatusMsg(`Deleted "${label}".`);
      }
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#0E1324]">
          <Newspaper className="h-6 w-6 text-[#FF6B00]" />
          <span>Daily Current Affairs Capsules</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish crisp exam-oriented daily news capsules linked to practice
          quizzes.
        </p>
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

      {/* 2-Column Form + Live Magazine Card Preview */}
      <form
        onSubmit={handleSave}
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-[#0E1324]">
              {editingId ? 'Edit Capsule' : 'Publish New Capsule'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <AdminField
            label="Headline / Title"
            required
            helper="Crisp newspaper-style headline readable in one glance."
          >
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. RBI Launches Unified Digital Credit Regulatory Framework"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <div className="grid gap-4 sm:grid-cols-3">
            <AdminField label="Digest Period" required>
              <select
                value={periodType}
                onChange={(e) => setPeriodType(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                {PERIOD_TYPES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Category" required>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Published Date" required>
              <input
                type="date"
                required
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Event Date (Optional)"
              helper="Actual date when the news or announcement occurred."
            >
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>

            <AdminField
              label="Source Reference URL (Optional)"
              helper="Official PIB, RBI, or government press release link."
            >
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://pib.gov.in/..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              />
            </AdminField>
          </div>

          <AdminField
            label="Bullet Summary"
            required
            helper="Write each exam takeaway on a new line; rendered cleanly as bullet points."
          >
            <textarea
              required
              rows={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                'Key regulatory objective and governing body\nEffective timeline for banks and NBFCs\nKey statistics relevant for Prelims and Mains'
              }
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
          </AdminField>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Linked Related Quiz (Optional)"
              helper="Displays a direct Take Related Quiz CTA on the capsule card."
            >
              <select
                value={linkedMockId}
                onChange={(e) => setLinkedMockId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
              >
                <option value="">No linked quiz</option>
                {mockTests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField
              label="Visibility"
              helper="Publish immediately to the student Current Affairs feed."
            >
              <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0E1324]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#FF6B00]"
                />
                <span>Published Live</span>
              </label>
            </AdminField>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#EA580C] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'Saving Capsule...'
                : editingId
                  ? 'Update Capsule'
                  : 'Publish Capsule'}
            </span>
          </button>
        </div>

        {/* Right Sticky Live Card Preview */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Magazine Card Preview
            </p>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
                    {category}
                  </span>
                  <span className="rounded-full bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold uppercase text-[#0E1324]">
                    {periodType}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {eventDate || publishedDate || getTodayDateString()}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-extrabold leading-snug text-[#0E1324]">
                {title.trim() || 'Headline Preview Appears Here'}
              </h3>

              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                {previewBullets.length > 0 ? (
                  previewBullets.map((line, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6B00]" />
                      <span>{line}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-slate-400">
                    Bullet points added on the left will format cleanly here.
                  </li>
                )}
              </ul>

              {(linkedMockId || sourceUrl.trim()) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  {linkedMockId && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6B00]">
                      <span>
                        Take Related Quiz:{' '}
                        {mockTitleById[linkedMockId] || 'Linked Mock'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {sourceUrl.trim() && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Source Reference</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Existing Capsules */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-[#0E1324]">
            Published &amp; Draft Capsules ({items.length})
          </h2>
        </div>

        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No current affairs capsules published yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                      {item.category || 'National'}
                    </span>
                    <span className="rounded-full bg-[#F3F8FF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0E1324]">
                      {item.period_type || 'daily'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {String(item.published_date || '').slice(0, 10)}
                    </span>
                    {item.event_date && (
                      <span className="text-xs font-medium text-slate-400">
                        Event: {String(item.event_date).slice(0, 10)}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.is_published !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.is_published !== false ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-[#0E1324]">
                    {item.title || item.headline}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#FF6B00] hover:text-[#FF6B00]"
                    title="Edit capsule"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    title="Delete capsule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
