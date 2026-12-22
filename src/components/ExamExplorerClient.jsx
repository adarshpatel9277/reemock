'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  ChevronRight,
  Cpu,
  GraduationCap,
  Landmark,
  Layers,
  Shield,
  TrainFront,
} from 'lucide-react';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';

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
    cat.shortLabel,
    cat.tagline,
    ...(cat.enrichedSubExams || cat.subExams || []).flatMap((sub) => [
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

export default function ExamExplorerClient({ categories = [] }) {
  const [categoryQuery, setCategoryQuery] = useState('');
  const normalizedQuery = categoryQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return categories;
    return categories.filter((cat) =>
      categoryMatchesQuery(cat, normalizedQuery)
    );
  }, [categories, normalizedQuery]);

  // Direct sub-exam matches shown when searching from the main /exams grid.
  const matchingSubExamsGlobal = useMemo(() => {
    if (!normalizedQuery) return [];
    const results = [];
    categories.forEach((cat) => {
      (cat.enrichedSubExams || []).forEach((sub) => {
        if (
          [sub.name, sub.conductingBody, sub.stages].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(normalizedQuery)
          )
        ) {
          results.push({ category: cat, subExam: sub });
        }
      });
    });
    return results.slice(0, 12);
  }, [categories, normalizedQuery]);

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
          Select a category to browse all 2026 exams, mock tests, and bilingual
          (EN + HI) syllabus &amp; pattern guides.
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
          of {categories.length} categories
        </p>
      </div>

      {/* Original 4-Column Category Card Grid with Real Route Links */}
      {filteredCategories.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.iconType, cat.slug);
            const subExams = cat.enrichedSubExams || cat.subExams || [];
            const examNames = subExams.map((e) => e.name);
            const isLive = Boolean(cat.hasLiveQuestions);

            return (
              <Link
                key={cat.id}
                href={cat.routeHref || `/exams/${cat.routeSlug || cat.slug}`}
                className={`group flex flex-col justify-between rounded-lg border bg-white p-5 text-left shadow-xs transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
                  isLive
                    ? 'border-[#FF6B00]/50 hover:border-[#FF6B00] hover:bg-[#FFF7ED]/30'
                    : 'border-[#E2E8F0] hover:border-[#0E1324]/40 hover:bg-[#F8FAFC]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-md border transition-colors ${
                        isLive
                          ? 'border-[#FF6B00]/30 bg-[#FFF7ED] text-[#FF6B00] group-hover:border-[#FF6B00]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E1324] group-hover:border-[#0E1324]/30'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isLive && (
                        <span
                          className="h-2 w-2 rounded-full bg-[#FF6B00]"
                          title={`${cat.liveMockCount} live mocks available`}
                          aria-label="Live questions available"
                        />
                      )}
                      <span className="rounded-md bg-[#EEF2F6] px-2.5 py-1 text-[11px] font-bold text-[#0E1324]">
                        {cat.examCount} Exams
                      </span>
                    </div>
                  </div>

                  <h2
                    className={`mt-4 text-lg font-extrabold text-[#0E1324] ${
                      isLive
                        ? 'group-hover:text-[#FF6B00]'
                        : 'group-hover:text-[#0E1324]'
                    }`}
                  >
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
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      isLive ? 'text-[#FF6B00]' : 'text-[#0E1324]'
                    }`}
                  >
                    <span>Explore Exams</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  {isLive ? (
                    <span className="text-[10px] font-semibold text-[#FF6B00]">
                      {cat.liveMockCount} Live Mocks
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400">
                      Syllabus Ready
                    </span>
                  )}
                </div>
              </Link>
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

      {/* Direct Sub-Exam Matches navigating directly to /exams/:categorySlug/:examSlug */}
      {normalizedQuery && matchingSubExamsGlobal.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Direct Exam Matches ({matchingSubExamsGlobal.length})
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchingSubExamsGlobal.map(({ category, subExam }) => {
              const isLive = Boolean(subExam.hasLiveQuestions);
              return (
                <Link
                  key={`${category.id}-${subExam.id}`}
                  href={subExam.href}
                  className={`group flex flex-col justify-between rounded-lg border bg-white p-4 shadow-xs transition hover:shadow-md ${
                    isLive
                      ? 'border-[#FF6B00]/50 hover:border-[#FF6B00]'
                      : 'border-[#E2E8F0] hover:border-[#0E1324]/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#EEF2F6] px-2 py-0.5 text-[10px] font-bold text-[#0E1324]">
                        {category.shortLabel || category.name}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isLive ? 'bg-[#FF6B00]' : 'bg-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={isLive ? 'text-[#FF6B00]' : 'text-slate-500'}
                        >
                          {isLive ? `${subExam.liveMockCount} Mocks` : '0 Live'}
                        </span>
                      </span>
                    </div>
                    <h4
                      className={`mt-2.5 text-base font-extrabold text-[#0E1324] ${
                        isLive ? 'group-hover:text-[#FF6B00]' : ''
                      }`}
                    >
                      {subExam.name}
                    </h4>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {subExam.stages}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-2.5">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        isLive ? 'text-[#FF6B00]' : 'text-[#0E1324]'
                      }`}
                    >
                      <span>View Mocks</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
