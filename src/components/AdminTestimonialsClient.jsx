'use client';

import { useState } from 'react';
import { Award, Plus, Star, Trash2 } from 'lucide-react';

export default function AdminTestimonialsClient({ initialTestimonials = [] }) {
  const [items, setItems] = useState(initialTestimonials);
  const [studentName, setStudentName] = useState('');
  const [examCleared, setExamCleared] = useState('');
  const [rankOrScore, setRankOrScore] = useState('');
  const [message, setMessage] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!studentName.trim() || !examCleared.trim() || !message.trim()) {
      setError('Please enter student name, exam cleared, and testimonial message.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_name: studentName.trim(),
          exam_cleared: examCleared.trim(),
          rank_or_score: rankOrScore.trim(),
          message: message.trim(),
          is_featured: isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to add testimonial.');
        return;
      }

      if (data?.testimonial) {
        setItems((prev) => [data.testimonial, ...prev]);
      }
      setStudentName('');
      setExamCleared('');
      setRankOrScore('');
      setMessage('');
      setIsFeatured(true);
      setFeedback('Testimonial added to Toppers Wall.');
    } catch {
      setError('Network error while saving testimonial.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleFeatured(item) {
    setError('');
    setFeedback('');
    setBusyId(item.id);
    try {
      const res = await fetch('/api/admin/testimonials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          is_featured: !item.is_featured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to update featured status.');
        return;
      }

      if (data?.testimonial) {
        setItems((prev) =>
          prev.map((row) => (row.id === item.id ? data.testimonial : row))
        );
      }
    } catch {
      setError('Network error while updating testimonial.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(id) {
    setError('');
    setFeedback('');
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to delete testimonial.');
        return;
      }

      setItems((prev) => prev.filter((row) => row.id !== id));
      setFeedback('Testimonial removed.');
    } catch {
      setError('Network error while deleting testimonial.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Award className="h-5 w-5 text-amber-400" />
            Toppers Wall &amp; Student Testimonials
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Featured testimonials appear on the public homepage Toppers Wall.
          </p>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-300">
          {items.filter((i) => i.is_featured).length} featured / {items.length} total
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="mt-5 grid gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:grid-cols-2"
      >
        <div>
          <label className="block text-xs font-medium text-slate-300">
            Student Name *
          </label>
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="e.g. Ananya Verma"
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Exam Cleared / Target Exam *
          </label>
          <input
            type="text"
            value={examCleared}
            onChange={(e) => setExamCleared(e.target.value)}
            placeholder="e.g. SSC CGL 2025"
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Rank / Score
          </label>
          <input
            type="text"
            value={rankOrScore}
            onChange={(e) => setRankOrScore(e.target.value)}
            placeholder="e.g. AIR 142 · 174/200"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
            />
            Feature on Homepage
          </label>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-300">
            Student Story / Testimonial *
          </label>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="How Null Mock helped improve speed and accuracy..."
            required
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Adding...' : 'Add Real Testimonial'}
          </button>
        </div>
      </form>

      <div className="mt-5 space-y-3">
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-5 text-center text-xs text-slate-400">
            No testimonials added yet. Add verified student stories above to display the Toppers Wall on the homepage.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-start"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {item.student_name}
                  </span>
                  <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                    {item.exam_cleared}
                  </span>
                  {item.rank_or_score && (
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      {item.rank_or_score}
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  &ldquo;{item.message}&rdquo;
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleToggleFeatured(item)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    item.is_featured
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  } disabled:opacity-50`}
                >
                  <Star className="h-3.5 w-3.5" />
                  {item.is_featured ? 'Featured' : 'Hidden'}
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleDelete(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
