'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Layers, Search } from 'lucide-react';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';

const DIFFICULTY_DOTS = {
  Easy: 'bg-emerald-500',
  Moderate: 'bg-amber-500',
  Hard: 'bg-rose-500',
};

export default function CategoryExamsGridClient({
  categoryName,
  shortLabel,
  searchPlaceholder,
  exams = [],
}) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();

  const filteredExams = useMemo(() => {
    if (!normalized) return exams;
    return exams.filter((exam) =>
      [
        exam.name,
        exam.conductingBody,
        exam.stages,
        exam.description,
        exam.negativeMarking,
        ...(exam.subjectNames || []),
      ].some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(normalized)
      )
    );
  }, [exams, normalized]);

  const liveCount = useMemo(
    () => exams.filter((e) => Boolean(e.hasLiveQuestions)).length,
    [exams]
  );

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-lg">
          <ExplorerSearchBar
            value={query}
            onChange={setQuery}
            onClear={() => setQuery('')}
            placeholder={
              searchPlaceholder || `Search ${shortLabel || categoryName} exams...`
            }
            ariaLabel={`Search ${categoryName} exams`}
          />
        </div>
        <p className="text-xs text-slate-500">
          Showing{' '}
          <strong className="font-semibold text-[#0E1324]">
            {filteredExams.length}
          </strong>{' '}
          of {exams.length} exams
          {liveCount > 0 && (
            <>
              {' '}
              ·{' '}
              <span className="font-semibold text-[#FF6B00]">
                {liveCount} with live mocks
              </span>
            </>
          )}
        </p>
      </div>

      {filteredExams.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredExams.map((exam) => {
            const isLive = Boolean(exam.hasLiveQuestions);
            const diffDot = DIFFICULTY_DOTS[exam.difficultyLevel] || 'bg-slate-400';

            return (
              <Link
                key={exam.id}
                href={exam.href}
                className={`group flex flex-col justify-between rounded-lg border bg-white p-5 shadow-xs transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
                  isLive
                    ? 'border-[#FF6B00]/60 hover:border-[#FF6B00] hover:bg-[#FFF7ED]/25'
                    : 'border-[#E2E8F0] hover:border-[#0E1324]/40 hover:bg-[#F8FAFC]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-[#EEF2F6] px-2.5 py-0.5 text-[11px] font-bold text-[#0E1324]">
                      {exam.conductingBody || shortLabel || categoryName}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {exam.alert && (
                        <span
                          title={exam.alert}
                          className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          2026
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold ${
                          isLive
                            ? 'border-[#FF6B00]/30 bg-[#FFF7ED] text-[#FF6B00]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isLive ? 'bg-[#FF6B00]' : diffDot
                          }`}
                          aria-hidden="true"
                        />
                        {isLive ? `${exam.liveMockCount} Mocks` : '0 Live'}
                      </span>
                    </div>
                  </div>

                  <h2
                    className={`mt-3 text-lg font-extrabold text-[#0E1324] ${
                      isLive ? 'group-hover:text-[#FF6B00]' : ''
                    }`}
                  >
                    {exam.name}
                  </h2>

                  {exam.stages && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {exam.stages}
                    </p>
                  )}

                  {(exam.questions || exam.marks || exam.negativeMarking) && (
                    <dl className="mt-3 space-y-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px]">
                      {exam.questions && (
                        <div className="flex items-start justify-between gap-2">
                          <dt className="shrink-0 text-slate-500">Questions</dt>
                          <dd className="text-right font-semibold text-[#0E1324]">
                            {exam.questions}
                          </dd>
                        </div>
                      )}
                      {exam.marks && (
                        <div className="flex items-start justify-between gap-2">
                          <dt className="shrink-0 text-slate-500">Marks</dt>
                          <dd className="text-right font-semibold text-[#0E1324]">
                            {exam.marks}
                          </dd>
                        </div>
                      )}
                      {exam.negativeMarking && (
                        <div className="flex items-start justify-between gap-2">
                          <dt className="shrink-0 text-slate-500">Neg. Mark</dt>
                          <dd className="text-right font-semibold text-[#0E1324]">
                            {exam.negativeMarking}
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Layers
                      className={`h-3.5 w-3.5 ${
                        isLive ? 'text-[#FF6B00]' : 'text-slate-400'
                      }`}
                    />
                    {exam.subjectCount > 0
                      ? `${exam.subjectCount} ${
                          exam.subjectCount === 1 ? 'Subject' : 'Subjects'
                        }`
                      : 'Syllabus'}
                  </span>

                  <span
                    className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-bold transition ${
                      isLive
                        ? 'bg-[#FF6B00] text-white group-hover:bg-[#E65C00]'
                        : 'border border-[#E2E8F0] bg-[#0E1324] text-white group-hover:bg-slate-800'
                    }`}
                  >
                    <span>View Mocks</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-[#0E1324]">
            No exams match &ldquo;{query}&rdquo; in {categoryName}.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 inline-flex h-9 items-center rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#FF6B00]"
          >
            Clear Search
          </button>
        </div>
      )}
    </div>
  );
}
