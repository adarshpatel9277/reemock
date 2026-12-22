'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  ChevronRight,
  Cpu,
  GraduationCap,
  Landmark,
  Layers,
  Search,
  Shield,
  TrainFront,
} from 'lucide-react';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';
import SyllabusDrawer from '@/components/SyllabusDrawer';
import { EXAM_CATEGORIES } from '@/data/examCategories';

const DIFFICULTY_STYLES = {
  Easy: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  Moderate: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  Hard: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
};

function getCategoryIcon(iconType, slug) {
  const key = String(iconType || slug || '').toLowerCase();
  if (key.includes('landmark') || key.includes('ssc')) return Landmark;
  if (key.includes('badge') || key.includes('police')) return BadgeCheck;
  if (key.includes('train') || key.includes('rail')) return TrainFront;
  if (key.includes('building') || key.includes('bank')) return Building2;
  if (key.includes('shield') || key.includes('upsc')) return Shield;
  if (key.includes('grad') || key.includes('teach')) return GraduationCap;
  if (key.includes('award') || key.includes('defen')) return Award;
  if (key.includes('cpu') || key.includes('engin') || key.includes('med')) {
    return Cpu;
  }
  return Layers;
}

function categoryMatchesQuery(cat, query) {
  if (!query) return true;
  const haystacks = [
    cat.name,
    cat.nameHi,
    cat.shortCode,
    cat.tagline,
    ...(cat.subExams || []).flatMap((sub) => [
      sub.name,
      sub.conductingBody,
      sub.stages,
    ]),
  ];
  return haystacks.some((val) =>
    String(val || '')
      .toLowerCase()
      .includes(query)
  );
}

function subExamMatchesQuery(sub, query) {
  if (!query) return true;
  const haystacks = [
    sub.name,
    sub.conductingBody,
    sub.stages,
    sub.negativeMarking,
    sub.qualifyingCutoff,
    sub.difficultyLevel,
    sub.alert || '',
    ...(sub.subjects || []).flatMap((s) => [s.name, ...(s.topics || [])]),
  ];
  return haystacks.some((val) =>
    String(val || '')
      .toLowerCase()
      .includes(query)
  );
}

export default function ExamExplorerClient({ categories = [] }) {
  const [categoryQuery, setCategoryQuery] = useState('');
  const [subExamQuery, setSubExamQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [drawerState, setDrawerState] = useState({
    isOpen: false,
    category: null,
    subExam: null,
  });

  // Preserve live DB route slugs & counts without breaking 2026 static data.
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

  const enrichedCategories = useMemo(() => {
    return EXAM_CATEGORIES.map((cat) => {
      const routeSlug = String(cat.routeHref || '')
        .replace(/^\/exams\//, '')
        .trim();
      const liveInfo = liveRouteMap.get(routeSlug);
      return {
        ...cat,
        routeHref: liveInfo?.href || cat.routeHref,
        liveExamCount: liveInfo?.liveCount || 0,
      };
    });
  }, [liveRouteMap]);

  const selectedCategory = useMemo(
    () =>
      selectedCategoryId
        ? enrichedCategories.find((c) => c.id === selectedCategoryId) || null
        : null,
    [selectedCategoryId, enrichedCategories]
  );

  const normalizedCategoryQuery = categoryQuery.trim().toLowerCase();
  const normalizedSubExamQuery = subExamQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedCategoryQuery) return enrichedCategories;
    return enrichedCategories.filter((cat) =>
      categoryMatchesQuery(cat, normalizedCategoryQuery)
    );
  }, [enrichedCategories, normalizedCategoryQuery]);

  // Direct sub-exam matches shown when searching from the main categories view.
  const matchingSubExamsGlobal = useMemo(() => {
    if (!normalizedCategoryQuery) return [];
    const results = [];
    enrichedCategories.forEach((cat) => {
      (cat.subExams || []).forEach((sub) => {
        if (
          [sub.name, sub.conductingBody, sub.stages].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(normalizedCategoryQuery)
          )
        ) {
          results.push({ category: cat, subExam: sub });
        }
      });
    });
    return results.slice(0, 12);
  }, [enrichedCategories, normalizedCategoryQuery]);

  const filteredSubExams = useMemo(() => {
    if (!selectedCategory) return [];
    if (!normalizedSubExamQuery) return selectedCategory.subExams || [];
    return (selectedCategory.subExams || []).filter((sub) =>
      subExamMatchesQuery(sub, normalizedSubExamQuery)
    );
  }, [selectedCategory, normalizedSubExamQuery]);

  const handleOpenCategory = (catId) => {
    setSelectedCategoryId(catId);
    setSubExamQuery('');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToCategories = () => {
    setSelectedCategoryId(null);
    setSubExamQuery('');
  };

  const openSyllabus = (category, subExam) => {
    setDrawerState({ isOpen: true, category, subExam });
  };

  const closeSyllabus = () => {
    setDrawerState({ isOpen: false, category: null, subExam: null });
  };

  // =========================================================================
  // VIEW 2: Selected Category -> Sub-Exams Block/Card Grid with Search
  // =========================================================================
  if (selectedCategory) {
    const CatIcon = getCategoryIcon(
      selectedCategory.iconType,
      selectedCategory.slug
    );

    return (
      <div className="space-y-6 overflow-x-clip">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <button
              type="button"
              onClick={handleBackToCategories}
              className="transition hover:text-[#FF6B00] hover:underline"
            >
              Exams
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold text-[#0E1324]">
              {selectedCategory.name}
            </span>
          </nav>
          <button
            type="button"
            onClick={handleBackToCategories}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Categories</span>
          </button>
        </div>

        {/* Category Header Card */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0]"
                style={{
                  backgroundColor: selectedCategory.logoBg,
                  color: selectedCategory.logoColor,
                }}
              >
                <CatIcon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[11px] font-bold text-[#0E1324]">
                    {selectedCategory.shortCode}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {selectedCategory.nameHi}
                  </span>
                </div>
                <h1 className="mt-1.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
                  {selectedCategory.name}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {selectedCategory.examCount} exams with verified 2026
                  patterns, negative marking, qualifying cutoffs, and bilingual
                  (EN + HI) syllabus.
                </p>
              </div>
            </div>

            <Link
              href={selectedCategory.routeHref}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 text-xs font-bold text-white transition hover:bg-[#E65C00]"
            >
              <span>Live {selectedCategory.shortCode} Mocks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Sub-Exam Search Bar + Explicit Search Button */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-lg">
            <ExplorerSearchBar
              value={subExamQuery}
              onChange={setSubExamQuery}
              onClear={() => setSubExamQuery('')}
              placeholder={`Search ${selectedCategory.shortCode} exams (e.g., CGL, NDA, NEET, BPSC TRE)...`}
              ariaLabel={`Search exams in ${selectedCategory.name}`}
            />
          </div>
          <p className="text-xs text-slate-500">
            Showing{' '}
            <strong className="font-semibold text-[#0E1324]">
              {filteredSubExams.length}
            </strong>{' '}
            of {selectedCategory.subExams.length} exams
          </p>
        </div>

        {/* Sub-Exams Responsive Card Grid */}
        {filteredSubExams.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubExams.map((sub) => {
              const diffStyle = DIFFICULTY_STYLES[sub.difficultyLevel] || {
                badge: 'bg-[#EEF2F6] text-[#0E1324] border-[#E2E8F0]',
                dot: 'bg-slate-400',
              };

              return (
                <div
                  key={sub.id}
                  className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00]/70 hover:bg-[#F3F8FF]/30 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[11px] font-bold text-[#0E1324]">
                        {sub.conductingBody}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {sub.alert && (
                          <span
                            title={sub.alert}
                            className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                          >
                            <AlertTriangle className="h-2.5 w-2.5" />
                            2026
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold ${diffStyle.badge}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${diffStyle.dot}`}
                            aria-hidden="true"
                          />
                          {sub.difficultyLevel}
                        </span>
                      </div>
                    </div>

                    <h2 className="mt-3 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                      {sub.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {sub.stages}
                    </p>

                    <dl className="mt-3.5 space-y-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-slate-500">Questions</dt>
                        <dd className="text-right font-semibold text-[#0E1324]">
                          {sub.questions}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-slate-500">Marks</dt>
                        <dd className="text-right font-semibold text-[#0E1324]">
                          {sub.marks}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-slate-500">Duration</dt>
                        <dd className="text-right font-semibold text-[#0E1324]">
                          {sub.duration}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-slate-500">Neg. Mark</dt>
                        <dd className="text-right font-semibold text-[#0E1324]">
                          {sub.negativeMarking}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="shrink-0 text-slate-500">Min. Qual.</dt>
                        <dd className="text-right font-semibold text-[#0E1324]">
                          {sub.qualifyingCutoff}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-[11px] font-medium text-slate-500">
                      {(sub.subjects || []).length}{' '}
                      {(sub.subjects || []).length === 1
                        ? 'Subject'
                        : 'Subjects'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openSyllabus(selectedCategory, sub)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0E1324] px-3 text-xs font-semibold text-white transition hover:bg-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>View Syllabus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
            <Search className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-[#0E1324]">
              No exams found matching &ldquo;{subExamQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try searching another exam name, subject, or clear your search.
            </p>
            <button
              type="button"
              onClick={() => setSubExamQuery('')}
              className="mt-4 inline-flex h-9 items-center rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
            >
              Clear Search
            </button>
          </div>
        )}

        <SyllabusDrawer
          isOpen={drawerState.isOpen}
          onClose={closeSyllabus}
          category={drawerState.category}
          subExam={drawerState.subExam}
        />
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: Main Exam Categories Original Block/Card Grid with Search
  // =========================================================================
  return (
    <div className="space-y-6 overflow-x-clip">
      <ExplorerBreadcrumb items={[{ label: 'Exams' }]} />

      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
          <Layers className="h-3.5 w-3.5" />
          2026 Verified Competitive Exam Explorer
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
          Choose Your Examination Category
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Drill down from Category → Exam → Subject → Topic-Wise bilingual (EN
          + HI) Syllabus & Practice Tests.
        </p>
      </div>

      {/* Main Search Bar + Explicit Search Button */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-lg">
          <ExplorerSearchBar
            value={categoryQuery}
            onChange={setCategoryQuery}
            onClear={() => setCategoryQuery('')}
            placeholder="Search categories (EN/HI), codes (SSC, RRB), or exams (CGL, NEET)..."
            ariaLabel="Search exam categories and sub-exams"
          />
        </div>
        <p className="text-xs text-slate-500">
          Showing{' '}
          <strong className="font-semibold text-[#0E1324]">
            {filteredCategories.length}
          </strong>{' '}
          of {enrichedCategories.length} categories
        </p>
      </div>

      {filteredCategories.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.iconType, cat.slug);
            const examNames = (cat.subExams || []).map((e) => e.name);

            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenCategory(cat.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenCategory(cat.id);
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition hover:border-[#FF6B00]/70 hover:bg-[#F3F8FF]/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] transition-colors group-hover:border-[#FF6B00]/40 group-hover:bg-[#FFF7ED] group-hover:text-[#FF6B00]"
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md bg-[#F3F8FF] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]">
                      {cat.examCount} Exams
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                    {cat.name}
                  </h2>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    {cat.nameHi}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {examNames.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00]">
                    <span>Explore Exams</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <Link
                    href={cat.routeHref}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    Live Mocks
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-white p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-[#0E1324]">
            No exam categories match &ldquo;{categoryQuery}&rdquo;.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try searching another category, Hindi title, short code (SSC, RRB),
            or exam name.
          </p>
          <button
            type="button"
            onClick={() => setCategoryQuery('')}
            className="mt-4 inline-flex h-9 items-center rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Quick Direct Sub-Exam Matches when searching */}
      {normalizedCategoryQuery && matchingSubExamsGlobal.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Direct Exam Matches ({matchingSubExamsGlobal.length})
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchingSubExamsGlobal.map(({ category, subExam }) => {
              const diffStyle = DIFFICULTY_STYLES[subExam.difficultyLevel] || {
                badge: 'bg-[#EEF2F6] text-[#0E1324] border-[#E2E8F0]',
                dot: 'bg-slate-400',
              };
              return (
                <div
                  key={`${category.id}-${subExam.id}`}
                  className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#FF6B00]/70 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[10px] font-bold text-[#0E1324]">
                        {category.shortCode} · {subExam.conductingBody}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${diffStyle.badge}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${diffStyle.dot}`}
                          aria-hidden="true"
                        />
                        {subExam.difficultyLevel}
                      </span>
                    </div>
                    <h4 className="mt-2.5 text-base font-extrabold text-[#0E1324]">
                      {subExam.name}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {subExam.questions} · {subExam.marks} ·{' '}
                      {subExam.negativeMarking}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleOpenCategory(category.id)}
                      className="text-xs font-semibold text-slate-600 hover:text-[#FF6B00]"
                    >
                      Open {category.shortCode}
                    </button>
                    <button
                      type="button"
                      onClick={() => openSyllabus(category, subExam)}
                      className="inline-flex h-8 items-center gap-1 rounded-md bg-[#0E1324] px-3 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>View Syllabus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <SyllabusDrawer
        isOpen={drawerState.isOpen}
        onClose={closeSyllabus}
        category={drawerState.category}
        subExam={drawerState.subExam}
      />
    </div>
  );
}
