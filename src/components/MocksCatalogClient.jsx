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
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import ResumeUnfinishedBanner from '@/components/ResumeUnfinishedBanner';

export default function MocksCatalogClient({
  categories,
  exams,
  tests,
  initialQuery = '',
  queryError = null,
  serverInProgress = null,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [visibleCounts, setVisibleCounts] = useState({
    full_mock: 6,
    sectional: 6,
    topic: 4,
  });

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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
            <ClipboardList className="h-3.5 w-3.5" />
            Bilingual EN / Hindi CBT Practice
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            Mock Tests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse all published full-length mocks, sectional drills, and PYQ
            mock tests.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#EA580C]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Custom Practice</span>
          </Link>
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-right">
            <p className="text-xl font-extrabold text-[#0E1324]">
              {tests.length}
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              Published Tests
            </p>
          </div>
        </div>
      </div>

      <ResumeUnfinishedBanner
        publishedTests={tests}
        serverInProgress={serverInProgress}
      />

      {/* Browse Specialized Views (#20 Sectional & Topic-Wise Links) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-xl bg-[#0E1324] px-3.5 py-2 text-xs font-bold text-white">
          All Mocks Catalog
        </span>
        <Link
          href="/tests/sectional"
          className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
        >
          Sectional Tests
        </Link>
        <Link
          href="/tests/topic-wise"
          className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
        >
          Topic-Wise Practice
        </Link>
        <Link
          href="/practice"
          className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#FF6B00] hover:border-[#FF6B00]"
        >
          Custom Builder →
        </Link>
      </div>

      {/* Category, Exam & Search Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
            <Search className="h-3 w-3" /> Search Exam / Test
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SSC, Banking, Railway..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
            <Filter className="h-3 w-3" /> Exam Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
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
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Exam Name
          </label>
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0E1324] focus:border-blue-500 focus:bg-white focus:outline-none"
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
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          <div className="flex items-center gap-2 font-semibold text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Failed to load mock tests from Supabase</span>
          </div>
          <p className="mt-1.5 font-mono text-xs text-rose-600">
            {queryError}
          </p>
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <EmptyStateGraphic />
          <p className="mt-4 text-base font-bold text-[#0E1324]">
            No mock tests have been published yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Publish a test from the Admin Panel (`Mock Tests &amp; Questions`)
            and it will appear here immediately.
          </p>
        </div>
      ) : filteredTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <EmptyStateGraphic />
          <p className="mt-3 text-sm font-semibold text-slate-600">
            No published mock tests match the selected filter.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {[
            {
              key: 'full_mock',
              title: 'Full-Length Mock Tests',
              items: filteredTests.filter((t) => t.test_type === 'full_mock'),
              step: 6,
            },
            {
              key: 'sectional',
              title: 'Sectional Tests',
              items: filteredTests.filter((t) => t.test_type === 'sectional'),
              step: 6,
            },
            {
              key: 'topic',
              title: 'Topic-Wise & PYQ Practice Tests',
              items: filteredTests.filter(
                (t) => t.test_type !== 'full_mock' && t.test_type !== 'sectional'
              ),
              step: 6,
            },
          ]
            .filter((group) => group.items.length > 0)
            .map((group) => {
              const limit = visibleCounts[group.key] ?? 6;
              const visibleItems = group.items.slice(0, limit);
              const remaining = group.items.length - visibleItems.length;
              return (
                <section key={group.key}>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#0E1324]">
                      {group.title}
                    </h2>
                    <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-600 border border-[#E2E8F0]">
                      Showing {visibleItems.length} of {group.items.length}
                    </span>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleItems.map((test) => (
            <div
              key={test.id}
              className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#FF6B00]/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  {test.is_free ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <Sparkles className="h-3 w-3" /> Free
                    </span>
                  ) : test.unlocked ? (
                    <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      Premium • Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#FF6B00]">
                      <Lock className="h-3 w-3" /> Premium
                    </span>
                  )}

                  <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    {(test.test_type || 'full_mock').replace(/_/g, ' ')}
                  </span>
                </div>

                <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] text-base font-bold leading-snug text-[#0E1324]">
                  {test.title}
                </h3>

                {(test.examName || test.categoryName) && (
                  <p className="mt-1 text-xs font-semibold text-[#FF6B00]">
                    {[test.categoryName, test.examName]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
                    {test.questionCount} Qs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                    {test.duration_minutes} mins
                  </span>
                  <span className="text-slate-400">
                    +{test.positive_marks} / -{test.negative_marks}
                  </span>
                </div>
              </div>

              <Link
                href={`/test/${test.id}`}
                style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
              >
                <Play className="h-4 w-4" />
                <span>Start Mock Test</span>
              </Link>
            </div>
          ))}
                  </div>
                  {remaining > 0 && (
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleCounts((prev) => ({
                            ...prev,
                            [group.key]: (prev[group.key] ?? 6) + group.step,
                          }))
                        }
                        className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2 text-xs font-bold text-[#0E1324] shadow-xs transition hover:border-[#FF6B00] hover:bg-orange-50 hover:text-[#FF6B00]"
                      >
                        View More ({remaining} more)
                      </button>
                    </div>
                  )}
                </section>
              );
            })}
        </div>
      )}
    </div>
  );
}
