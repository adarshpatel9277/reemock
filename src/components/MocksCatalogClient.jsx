'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ClipboardList,
  Clock,
  Filter,
  HelpCircle,
  Lock,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';

export default function MocksCatalogClient({
  categories,
  exams,
  tests,
  initialQuery = '',
  queryError = null,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  const visibleExams = useMemo(() => {
    if (categoryFilter === 'all') return exams;
    return exams.filter((ex) => ex.category_id === categoryFilter);
  }, [exams, categoryFilter]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) {
        return false;
      }
      if (examFilter !== 'all' && t.exam_id !== examFilter) {
        return false;
      }
      if (q) {
        const haystack =
          `${t.title} ${t.examName} ${t.categoryName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tests, categoryFilter, examFilter, searchQuery]);

  function handleCategoryChange(nextCatId) {
    setCategoryFilter(nextCatId);
    if (nextCatId !== 'all' && examFilter !== 'all') {
      const stillValid = exams.some(
        (ex) => ex.id === examFilter && ex.category_id === nextCatId
      );
      if (!stillValid) setExamFilter('all');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
            <ClipboardList className="h-3.5 w-3.5" />
            Bilingual EN / हिन्दी CBT Practice
          </span>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Mock Tests
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse all published full-length mocks, sectional drills, and PYQ
            mock tests.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold text-white">{tests.length}</p>
          <p className="text-xs text-slate-400">Published Tests</p>
        </div>
      </div>

      {/* Category, Exam & Search Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
            <Search className="h-3 w-3" /> Search Exam / Test
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SSC, Banking, Railway..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
            <Filter className="h-3 w-3" /> Exam Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">
            Exam Name
          </label>
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Exams</option>
            {visibleExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {queryError ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
          <div className="flex items-center gap-2 font-semibold text-rose-100">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>Failed to load mock tests from Supabase</span>
          </div>
          <p className="mt-1.5 font-mono text-xs text-rose-300">
            {queryError}
          </p>
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <ClipboardList className="mx-auto h-9 w-9 text-indigo-400" />
          <p className="mt-3 text-base font-semibold text-white">
            No mock tests have been published yet
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Publish a test from the Admin Panel (`Exams &amp; Tests`) and it
            will appear here immediately.
          </p>
        </div>
      ) : filteredTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
          No published mock tests match the selected category or exam filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTests.map((test) => (
            <div
              key={test.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-indigo-500/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  {test.is_free ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      <Sparkles className="h-3 w-3" /> Free
                    </span>
                  ) : test.unlocked ? (
                    <span className="rounded-md bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                      Premium • Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                      <Lock className="h-3 w-3" /> Premium
                    </span>
                  )}

                  <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-white">
                  {test.title}
                </h2>

                {(test.examName || test.categoryName) && (
                  <p className="mt-1 text-xs font-medium text-indigo-300">
                    {[test.categoryName, test.examName]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                    {test.questionCount} Qs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" />
                    {test.duration_minutes} mins
                  </span>
                  <span className="text-slate-400">
                    +{test.positive_marks} / -{test.negative_marks}
                  </span>
                </div>
              </div>

              <Link
                href={`/test/${test.id}`}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-500"
              >
                <Play className="h-4 w-4" />
                <span>Start Mock Test</span>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
