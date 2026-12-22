'use client';

import { Search, X } from 'lucide-react';

export default function ExplorerSearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  buttonLabel = 'Search',
  className = '',
}) {
  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (typeof onSubmit === 'function') {
      onSubmit(value);
    }
  };

  const handleClear = () => {
    if (typeof onClear === 'function') {
      onClear();
    } else if (typeof onChange === 'function') {
      onChange('');
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      role="search"
      className={`flex w-full min-w-0 items-center gap-2 ${className}`}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="h-10 w-full min-w-0 rounded-md border border-[#E2E8F0] bg-white pl-9 pr-9 text-sm text-[#0E1324] placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/15"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition hover:bg-[#F8FAFC] hover:text-[#0E1324]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <button
        type="submit"
        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#0E1324] px-4 text-xs font-semibold text-white transition hover:bg-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] sm:px-5"
      >
        <Search className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
        <span>{buttonLabel}</span>
      </button>
    </form>
  );
}
