export default function ExamSubjectLoading() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <div className="h-14 border-b border-slate-200 bg-white lg:h-16" />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Breadcrumb skeleton */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="h-3.5 w-12 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-28 animate-pulse rounded bg-gray-200/70" />
        </div>

        {/* Subject header */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="h-3 w-40 animate-pulse rounded bg-gray-200/70" />
          <div className="mt-2 h-8 w-72 max-w-full animate-pulse rounded bg-gray-200/70" />
          <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-gray-200/70" />
        </div>

        {/* Compact mock slot list rows */}
        <div className="mt-6 divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex flex-1 items-center gap-4">
                <div className="h-7 w-16 shrink-0 animate-pulse rounded-lg bg-gray-200/70" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-56 max-w-full animate-pulse rounded bg-gray-200/70" />
                  <div className="h-3 w-36 animate-pulse rounded bg-gray-200/70" />
                </div>
              </div>
              <div className="h-8 w-28 shrink-0 animate-pulse rounded-md bg-gray-200/70" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
