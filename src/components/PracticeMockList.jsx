'use client';

import { useMemo, useRef, useState } from 'react';
import { Lock, Play, Search } from 'lucide-react';
import GatedStartButton from '@/components/GatedStartButton';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';

const PAGE_SIZE = 25;

export default function PracticeMockList({
  subjectName,
  mocksByNumber = {},
  totalMocks = 50,
  practiceHref = '/practice',
  appendSlotParam = false,
  defaultMeta = 'Bilingual',
  zeroNegativeMeta = false,
  requiredPassKey = null,
  targetTitle = '',
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const allRows = useMemo(() => {
    const liveEntries = [];
    const openEntries = [];
    const seenTestIds = new Set();

    for (let num = 1; num <= totalMocks; num += 1) {
      const test = mocksByNumber[num] || null;
      if (test?.id) {
        if (seenTestIds.has(test.id)) continue;
        seenTestIds.add(test.id);
        liveEntries.push({ num, test });
      } else {
        openEntries.push({ num, test: null });
      }
    }

    // Keep live DB-backed mocks pinned at the top and number display rows #001..#050 sequentially.
    return [...liveEntries, ...openEntries].map((entry, idx) => ({
      ...entry,
      displayCode: `#${String(idx + 1).padStart(3, '0')}`,
    }));
  }, [mocksByNumber, totalMocks]);

  const rows = useMemo(() => {
    if (!normalizedQuery) return allRows;
    return allRows.filter(({ test, displayCode }) => {
      const title = test?.title || `${subjectName} Practice Mock ${displayCode}`;
      return (
        title.toLowerCase().includes(normalizedQuery) ||
        displayCode.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [allRows, normalizedQuery, subjectName]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(totalPages, Math.max(1, currentPage));
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const visibleRows = rows.slice(startIndex, startIndex + PAGE_SIZE);

  function goToPage(nextPage) {
    const clamped = Math.min(totalPages, Math.max(1, nextPage));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div ref={containerRef} className="mt-6 scroll-mt-24 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-lg">
          <ExplorerSearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            onClear={() => {
              setSearchQuery('');
              setCurrentPage(1);
            }}
            placeholder={`Search ${subjectName} mocks (e.g., #001, Sectional, Topic)...`}
            ariaLabel={`Search ${subjectName} mock tests`}
          />
        </div>
        <p className="text-xs text-slate-500">
          Showing{' '}
          <strong className="font-semibold text-[#0E1324]">
            {rows.length}
          </strong>{' '}
          of {allRows.length} mocks
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
      {visibleRows.length === 0 ? (
        <div className="p-10 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-[#0E1324]">
            No mocks match &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCurrentPage(1);
            }}
            className="mt-4 inline-flex h-9 items-center rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
          >
            Clear Search
          </button>
        </div>
      ) : null}
      {visibleRows.map(({ num, test, displayCode }) => {
        const isLive = Boolean(test?.id) && Number(test?.questionCount || 0) > 0;
        const href = isLive ? `/test/${test.id}` : null;
        const isFreeDemo = isLive && test?.is_free === true && test?.is_demo === true;
        const title = isLive
          ? test.title
          : `${subjectName} Practice Mock ${displayCode}`;

        const metaParts = [];
        if (isLive) {
          if (Number(test.questionCount) > 0) {
            metaParts.push(`${test.questionCount} Qs`);
          }
          if (Number(test.duration_minutes) > 0) {
            metaParts.push(`${test.duration_minutes} min`);
          }
          if (zeroNegativeMeta && Number(test.negative_marks ?? 0) === 0) {
            metaParts.push('0 Negative');
          } else if (defaultMeta) {
            metaParts.push(defaultMeta);
          }
        } else {
          metaParts.push('No questions published yet');
        }

        return (
          <div
            key={num}
            className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
              isLive ? 'bg-white hover:bg-[#FFF7ED]/30' : 'bg-white'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
              <span
                className={`inline-flex w-[64px] shrink-0 items-center justify-center rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                  isLive
                    ? 'border-[#FF6B00]/30 bg-[#FFF7ED] text-[#FF6B00]'
                    : 'border-[#E2E8F0] bg-white text-slate-400'
                }`}
              >
                {displayCode}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-bold ${
                    isLive ? 'text-[#0E1324]' : 'text-slate-400'
                  }`}
                >
                  {title}
                </p>
                {metaParts.length > 0 && (
                  <p
                    className={`mt-0.5 text-xs ${
                      isLive ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {metaParts.join(' • ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
              {isLive ? (
                <>
                  {isFreeDemo ? (
                    <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Free
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#0E1324]">
                      <Lock className="h-2.5 w-2.5 text-[#FF6B00]" />
                      Paid
                    </span>
                  )}
                  <GatedStartButton
                    href={href}
                    requiredPassKey={requiredPassKey}
                    targetTitle={targetTitle || title}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E65C00]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Mock</span>
                  </GatedStartButton>
                </>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-slate-400"
                >
                  <span>Unavailable</span>
                </button>
              )}
            </div>
          </div>
        );
      })}

      <div className="flex flex-col gap-3 bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-xs font-medium text-slate-600">
          Page {safePage} of {totalPages} • {visibleRows.length} items
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => goToPage(safePage - 1)}
            disabled={safePage <= 1}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-[#0E1324]/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, idx) => {
            const pageNum = idx + 1;
            const isActive = pageNum === safePage;
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => goToPage(pageNum)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-w-[32px] rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? 'border-[#0E1324] bg-[#0E1324] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#0E1324] hover:border-[#0E1324]/30'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => goToPage(safePage + 1)}
            disabled={safePage >= totalPages}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E1324] transition hover:border-[#0E1324]/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
