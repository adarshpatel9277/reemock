'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Layers,
  Search,
  X,
} from 'lucide-react';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import SyllabusDrawer from '@/components/SyllabusDrawer';
import {
  EXAM_CATEGORIES,
  EXAM_FILTER_GROUPS,
} from '@/data/examCategories';

const DIFFICULTY_STYLES = {
  Easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Moderate: 'bg-amber-50 text-amber-700 border-amber-200',
  Hard: 'bg-rose-50 text-rose-700 border-rose-200',
};

function matchesQuery(category, subExam, normalizedQuery) {
  if (!normalizedQuery) return true;
  const haystacks = [
    category.name,
    category.nameHi,
    category.shortCode,
    category.tagline,
    subExam.name,
    subExam.conductingBody,
    subExam.stages,
    subExam.alert || '',
    ...(subExam.subjects || []).flatMap((s) => [s.name, ...(s.topics || [])]),
  ];
  return haystacks.some((text) =>
    String(text || '')
      .toLowerCase()
      .includes(normalizedQuery)
  );
}

export default function ExamExplorerClient({ categories = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState({ ssc: true });
  const [drawerState, setDrawerState] = useState({
    isOpen: false,
    category: null,
    subExam: null,
  });

  // Map live Supabase exam counts by route slug so mock links stay accurate.
  const liveRouteMap = useMemo(() => {
    const map = new Map();
    categories.forEach((cat) => {
      const slug = String(cat?.slug || cat?.name || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (slug) {
        map.set(slug, {
          href: `/exams/${slug}`,
          liveCount: (cat.exams || []).length,
        });
      }
    });
    return map;
  }, [categories]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return EXAM_CATEGORIES.filter((cat) => {
      if (activeFilter !== 'all' && cat.filterGroup !== activeFilter) {
        return false;
      }
      return true;
    })
      .map((cat) => {
        const routeSlug = String(cat.routeHref || '')
          .replace(/^\/exams\//, '')
          .trim();
        const liveInfo = liveRouteMap.get(routeSlug);

        const matchedSubExams = normalizedQuery
          ? cat.subExams.filter((sub) =>
              matchesQuery(cat, sub, normalizedQuery)
            )
          : cat.subExams;

        if (normalizedQuery && matchedSubExams.length === 0) {
          return null;
        }

        return {
          ...cat,
          routeHref: liveInfo?.href || cat.routeHref,
          liveExamCount: liveInfo?.liveCount || 0,
          visibleSubExams: matchedSubExams,
        };
      })
      .filter(Boolean);
  }, [activeFilter, normalizedQuery, liveRouteMap]);

  const totalVisibleSubExams = useMemo(
    () =>
      filteredCategories.reduce(
        (sum, cat) => sum + cat.visibleSubExams.length,
        0
      ),
    [filteredCategories]
  );

  const toggleCategory = (catId) => {
    setExpandedIds((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const openSyllabus = (category, subExam) => {
    setDrawerState({ isOpen: true, category, subExam });
  };

  const closeSyllabus = () => {
    setDrawerState({ isOpen: false, category: null, subExam: null });
  };

  return (
    <div className="space-y-5 overflow-x-clip">
      <ExplorerBreadcrumb items={[{ label: 'Exams' }]} />

      {/* Header */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-5 sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-bold text-[#FF6B00]">
          <Layers className="h-3.5 w-3.5" />
          2026 Verified Competitive Exam Explorer
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0E1324] sm:text-3xl">
          Exam Categories & 2026 Syllabus Directory
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Compare patterns, negative marking, qualifying cutoffs, and full
          bilingual (EN + HI) subject-wise syllabus across all 8 major exam
          categories.
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams, subjects, or topics..."
            aria-label="Search exam categories, exams, or topics"
            className="h-10 w-full rounded-md border border-[#E2E8F0] bg-white pl-9 pr-9 text-sm text-[#0E1324] placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-[#F8FAFC] hover:text-[#0E1324]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Filter exam categories"
        >
          {EXAM_FILTER_GROUPS.map((group) => {
            const isActive = activeFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(group.id)}
                className={`h-8 shrink-0 whitespace-nowrap rounded-md border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
                  isActive
                    ? 'border-[#0E1324] bg-[#0E1324] text-white'
                    : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Summary Line */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing{' '}
          <strong className="font-semibold text-[#0E1324]">
            {filteredCategories.length}
          </strong>{' '}
          {filteredCategories.length === 1 ? 'category' : 'categories'} ·{' '}
          <strong className="font-semibold text-[#0E1324]">
            {totalVisibleSubExams}
          </strong>{' '}
          {totalVisibleSubExams === 1 ? 'exam' : 'exams'}
        </span>
        {(searchQuery || activeFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="font-semibold text-[#FF6B00] hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Full-Width Bordered List Container (NO cards) */}
      {filteredCategories.length > 0 ? (
        <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          {filteredCategories.map((cat) => {
            // Auto-expand when user is actively searching so matching exams are immediately visible.
            const isExpanded = Boolean(normalizedQuery || expandedIds[cat.id]);

            return (
              <section key={cat.id} aria-labelledby={`cat-heading-${cat.id}`}>
                {/* Category Row */}
                <button
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  aria-expanded={isExpanded}
                  aria-controls={`cat-panel-${cat.id}`}
                  className="flex w-full items-center gap-3.5 px-4 py-4 text-left transition hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF6B00] sm:gap-4 sm:px-5"
                >
                  {/* LEFT: 40x40 rounded-md monogram badge */}
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] text-[10px] font-extrabold tracking-tight"
                    style={{
                      backgroundColor: cat.logoBg,
                      color: cat.logoColor,
                    }}
                    aria-hidden="true"
                  >
                    {cat.shortCode}
                  </div>

                  {/* CENTER: Category Title + Hindi subtitle + single-line meta */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2
                        id={`cat-heading-${cat.id}`}
                        className="text-sm font-semibold text-[#0E1324] sm:text-[15px]"
                      >
                        {cat.name}
                      </h2>
                      <span className="text-xs font-medium text-slate-400">
                        {cat.nameHi}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {cat.examCount} Exams • Pattern, Neg. Marking & 2026
                      Syllabus
                    </p>
                  </div>

                  {/* RIGHT: Count pill + Chevron */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                      {cat.visibleSubExams.length}{' '}
                      {cat.visibleSubExams.length === 1 ? 'Exam' : 'Exams'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-[#FF6B00]' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Nested Sub-Exam List (Accordion) */}
                {isExpanded && (
                  <div
                    id={`cat-panel-${cat.id}`}
                    className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] bg-[#F8FAFC]/60"
                  >
                    {cat.visibleSubExams.map((sub) => {
                      const diffClass =
                        DIFFICULTY_STYLES[sub.difficultyLevel] ||
                        'bg-[#EEF2F6] text-[#0E1324] border-[#E2E8F0]';

                      return (
                        <div
                          key={sub.id}
                          className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-white sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4"
                        >
                          {/* Sub-exam Left: Name + Body + Alert indicator */}
                          <div className="min-w-0 lg:w-64 lg:shrink-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-semibold text-[#0E1324]">
                                {sub.name}
                              </span>
                              {sub.alert && (
                                <span
                                  title={sub.alert}
                                  className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                                >
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  2026 Note
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {sub.conductingBody} · {sub.stages}
                            </p>
                          </div>

                          {/* Sub-exam Middle: Compact inline stats wrapping gracefully on 375px+ */}
                          <div className="flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 lg:min-w-0">
                            <span className="whitespace-nowrap">
                              <strong className="font-semibold text-[#0E1324]">
                                Qs:
                              </strong>{' '}
                              {sub.questions}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span className="whitespace-nowrap">
                              <strong className="font-semibold text-[#0E1324]">
                                Marks:
                              </strong>{' '}
                              {sub.marks}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span className="whitespace-nowrap">
                              <strong className="font-semibold text-[#0E1324]">
                                Time:
                              </strong>{' '}
                              {sub.duration}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span>
                              <strong className="font-semibold text-[#0E1324]">
                                Neg:
                              </strong>{' '}
                              {sub.negativeMarking}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span>
                              <strong className="font-semibold text-[#0E1324]">
                                Min. Qual:
                              </strong>{' '}
                              {sub.qualifyingCutoff}
                            </span>
                          </div>

                          {/* Sub-exam Right: Difficulty + View Syllabus */}
                          <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-start lg:justify-end">
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${diffClass}`}
                            >
                              {sub.difficultyLevel}
                            </span>
                            <button
                              type="button"
                              onClick={() => openSyllabus(cat, sub)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED] hover:text-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>View Syllabus</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {/* Direct Route Footer to Live Mock Tests */}
                    <div className="flex flex-col gap-2 bg-white/80 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <span className="text-[11px] text-slate-500">
                        {cat.liveExamCount > 0
                          ? `${cat.liveExamCount} live exam tracks ready for bilingual CBT practice.`
                          : 'Browse available live mock tests and topic-wise practice sets.'}
                      </span>
                      <Link
                        href={cat.routeHref}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00] transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                      >
                        <span>Open live {cat.shortCode} mock tests</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white px-6 py-12 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2.5 text-sm font-semibold text-[#0E1324]">
            No matching exams found for &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try searching by exam name (CGL, NTPC, NEET), subject, or reset
            your category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
          >
            Reset Search & Filters
          </button>
        </div>
      )}

      {/* Slide-over Syllabus Drawer */}
      <SyllabusDrawer
        isOpen={drawerState.isOpen}
        onClose={closeSyllabus}
        category={drawerState.category}
        subExam={drawerState.subExam}
      />
    </div>
  );
}
