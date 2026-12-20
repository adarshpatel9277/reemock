'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  FileText,
  Flame,
  Lock,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';
import GatedStartButton from '@/components/GatedStartButton';

const PINNED_YEARS = ['all', '2025', '2024', '2023', '2022', '2021'];

const TRENDING_PRIORITY = [
  'SSC CGL',
  'UP Police SI / Daroga',
  'UP Police Constable',
  'RRB NTPC',
  'SSC CHSL',
  'UPSSSC PET',
  'BCA',
  'B.Sc.',
];

export default function PyqLibraryClient({
  papers = [],
  filterGroups = [],
  availableYears = [],
  initialQuery = '',
  initialYear = 'all',
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedYear, setSelectedYear] = useState(initialYear || 'all');

  const yearPills = useMemo(() => {
    const merged = new Set(PINNED_YEARS);
    availableYears.forEach((y) => merged.add(String(y)));
    return Array.from(merged).sort((a, b) => {
      if (a === 'all') return -1;
      if (b === 'all') return 1;
      return Number(b) - Number(a);
    });
  }, [availableYears]);

  const trendingGroups = useMemo(() => {
    const populated = filterGroups.filter((g) => g.count > 0);
    const source = populated.length > 0 ? populated : filterGroups;
    return [...source]
      .sort((a, b) => {
        const ai = TRENDING_PRIORITY.indexOf(a.label);
        const bi = TRENDING_PRIORITY.indexOf(b.label);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label);
      })
      .slice(0, 8);
  }, [filterGroups]);

  const competitiveOptions = useMemo(
    () =>
      filterGroups
        .filter((g) => g.type === 'exam')
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    [filterGroups]
  );

  const universityOptions = useMemo(
    () =>
      filterGroups
        .filter((g) => g.type === 'course')
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    [filterGroups]
  );

  const yearCountMap = useMemo(() => {
    const map = new Map();
    const normQuery = searchQuery.trim().toLowerCase();
    papers.forEach((p) => {
      if (selectedGroup !== 'all' && p.groupKey !== selectedGroup) return;
      if (normQuery && !p.searchText.includes(normQuery)) return;
      if (!p.year) return;
      const y = String(p.year);
      map.set(y, (map.get(y) || 0) + 1);
    });
    return map;
  }, [papers, selectedGroup, searchQuery]);

  const filteredPapers = useMemo(() => {
    const normQuery = searchQuery.trim().toLowerCase();
    return papers.filter((p) => {
      if (selectedGroup !== 'all' && p.groupKey !== selectedGroup) return false;
      if (selectedYear !== 'all' && String(p.year || '') !== selectedYear) {
        return false;
      }
      if (normQuery && !p.searchText.includes(normQuery)) return false;
      return true;
    });
  }, [papers, selectedGroup, selectedYear, searchQuery]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedGroup !== 'all' ||
    selectedYear !== 'all';

  function resetAllFilters() {
    setSearchQuery('');
    setSelectedGroup('all');
    setSelectedYear('all');
  }

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              <FileText className="h-3.5 w-3.5" />
              <span>QUESTION-ONLY PYQ LIBRARY</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
              Previous Year Question Papers
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Attempt real year-wise exam papers directly in Fullscreen CBT mode with bilingual EN/HI toggle and instant solutions.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
            <span className="text-xl font-extrabold text-[#0E1324]">
              {papers.length}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              Playable PYQ Papers
            </span>
          </div>
        </div>

        {/* Instant Search + Exam/Course Selector */}
        <div className="mt-5 grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by exam, course, subject, or year (e.g. SSC CGL, UP Police, BCA, 2024, 2025)..."
              aria-label="Search previous year question papers"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-10 pr-9 text-sm text-[#0E1324] placeholder:text-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-[#0E1324]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              aria-label="Filter by exam or course"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0E1324] focus:border-[#FF6B00] focus:bg-white focus:outline-none"
            >
              <option value="all">All Exams &amp; Courses</option>
              {competitiveOptions.length > 0 && (
                <optgroup label="Competitive Exams">
                  {competitiveOptions.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label} {g.count > 0 ? `(${g.count})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {universityOptions.length > 0 && (
                <optgroup label="University Courses">
                  {universityOptions.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label} {g.count > 0 ? `(${g.count})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        </div>

        {/* Active / Trending Exams Strip */}
        {trendingGroups.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Flame className="h-3.5 w-3.5 text-[#FF6B00]" />
                Trending Exams:
              </span>
              {trendingGroups.map((g) => {
                const isActive = selectedGroup === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() =>
                      setSelectedGroup((prev) =>
                        prev === g.key ? 'all' : g.key
                      )
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-xs'
                        : 'border-[#E2E8F0] bg-[#F3F8FF] text-[#0E1324] hover:border-[#FF6B00] hover:bg-white'
                    }`}
                  >
                    <span>{g.label}</span>
                    {g.count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-slate-600'
                        }`}
                      >
                        {g.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Year-Wise Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Year:
            </span>
            {yearPills.map((yearVal) => {
              const isAll = yearVal === 'all';
              const isSelected = selectedYear === yearVal;
              const count = isAll
                ? papers.filter((p) => {
                    if (selectedGroup !== 'all' && p.groupKey !== selectedGroup) {
                      return false;
                    }
                    const q = searchQuery.trim().toLowerCase();
                    return !q || p.searchText.includes(q);
                  }).length
                : yearCountMap.get(yearVal) || 0;

              return (
                <button
                  key={yearVal}
                  type="button"
                  onClick={() => setSelectedYear(yearVal)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold transition ${
                    isSelected
                      ? 'border-[#0E1324] bg-[#0E1324] text-white shadow-xs'
                      : count > 0
                        ? 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <span>{isAll ? 'All' : yearVal}</span>
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-[#F3F8FF] text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="cursor-pointer text-xs font-bold text-[#FF6B00] hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filteredPapers.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPapers.map((paper) => (
            <div
              key={paper.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {paper.year && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#0E1324] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <Calendar className="h-3 w-3 text-[#FF6B00]" />
                        {paper.year}
                      </span>
                    )}
                    <span className="rounded-md bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B00]">
                      {paper.groupLabel}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-semibold ${
                      paper.unlocked ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {paper.isFree ? 'Free CBT' : paper.unlocked ? 'Unlocked' : 'Batch'}
                  </span>
                </div>

                <h2 className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#0E1324]">
                  {paper.title}
                </h2>

                {paper.subBadge && (
                  <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-500">
                    {paper.subBadge}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  {paper.questionCount > 0 && (
                    <span className="font-bold text-[#0E1324]">
                      {paper.questionCount} Qs
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B00]" />
                    {paper.durationMinutes} min
                  </span>
                  <span className="rounded bg-[#F3F8FF] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                    +{paper.positiveMarks} /{' '}
                    {paper.negativeMarks > 0 ? `-${paper.negativeMarks}` : '0 Neg'}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-2">
                {paper.unlocked ? (
                  <GatedStartButton
                    href={`/test/${paper.id}`}
                    requiredPassKey={paper.requiredPassKey || null}
                    targetTitle={paper.targetTitle || paper.title}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#EA580C]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start CBT Paper →</span>
                  </GatedStartButton>
                ) : (
                  <Link
                    href="/batches"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Unlock via Batch →</span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#FFFFFF] p-10 text-center">
          <div className="mx-auto w-28">
            <EmptyStateGraphic />
          </div>
          <p className="mt-3 text-base font-bold text-[#0E1324]">
            {hasActiveFilters
              ? 'No matching PYQ papers found'
              : 'No PYQ papers published yet'}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {hasActiveFilters
              ? 'Try another year, exam, or clear your search filter.'
              : 'You can generate custom question practice sets anytime in Custom Practice Builder.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="cursor-pointer rounded-xl bg-[#0E1324] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Show All PYQ Papers
              </button>
            )}
            <Link
              href="/practice"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0E1324] hover:border-[#FF6B00] hover:text-[#FF6B00]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
              <span>Custom Practice Builder</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
