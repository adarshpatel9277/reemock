'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminPaginationBar({
  page = 1,
  totalPages = 1,
  totalCount = 0,
  pageSize = 25,
  onPageChange,
  label = 'records',
  loading = false,
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safePage = Math.min(safeTotalPages, Math.max(1, Number(page) || 1));
  const start = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = totalCount === 0 ? 0 : Math.min(totalCount, safePage * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs text-slate-600 shadow-xs">
      <p className="font-medium">
        Showing <span className="font-bold text-[#0E1324]">{start}–{end}</span> of{' '}
        <span className="font-bold text-[#0E1324]">{totalCount}</span> {label}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-semibold text-[#0E1324] hover:border-[#FF6B00] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>

        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
          <span>Page</span>
          <select
            value={safePage}
            disabled={loading || safeTotalPages <= 1}
            onChange={(e) => onPageChange?.(Number(e.target.value) || 1)}
            aria-label="Select page"
            className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-bold text-[#0E1324] disabled:opacity-60"
          >
            {Array.from({ length: safeTotalPages }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
          <span>of {safeTotalPages}</span>
        </label>

        <button
          type="button"
          disabled={loading || safePage >= safeTotalPages}
          onClick={() => onPageChange?.(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-semibold text-[#0E1324] hover:border-[#FF6B00] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
