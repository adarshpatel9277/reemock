'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Search } from 'lucide-react';
import ExplorerSearchBar from '@/components/ExplorerSearchBar';

export default function CategoryExamsGridClient({
  categoryName,
  categorySlug,
  exams = [],
}) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();

  const filteredExams = useMemo(() => {
    if (!normalized) return exams;
    return exams.filter((exam) =>
      [exam.name, exam.description, ...(exam.subjectNames || [])].some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(normalized)
      )
    );
  }, [exams, normalized]);

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-lg">
          <ExplorerSearchBar
            value={query}
            onChange={setQuery}
            onClear={() => setQuery('')}
            placeholder={`Search ${categoryName} exams (e.g., CGL, CHSL, NTPC)...`}
            ariaLabel={`Search ${categoryName} exams`}
          />
        </div>
        <p className="text-xs text-slate-500">
          Showing{' '}
          <strong className="font-semibold text-[#0E1324]">
            {filteredExams.length}
          </strong>{' '}
          of {exams.length} exams
        </p>
      </div>

      {filteredExams.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredExams.map((exam) => (
            <Link
              key={exam.id}
              href={`/exams/${categorySlug}/${exam.slugPath}`}
              className="group flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#F3F8FF] px-2.5 py-1 text-xs font-bold text-[#0E1324]">
                    {categoryName}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {exam.mockCount} Mocks
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-extrabold text-[#0E1324] group-hover:text-[#FF6B00]">
                  {exam.name}
                </h2>
                {exam.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {exam.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#FF6B00]" />
                  {exam.subjectCount > 0
                    ? `${exam.subjectCount} Subjects`
                    : 'All Subjects'}
                </span>
                <span className="inline-flex items-center gap-1 text-[#FF6B00]">
                  Explore{' '}
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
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
