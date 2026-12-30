export default function ExamCategoryLoading() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <div className="h-14 border-b border-slate-200 bg-white lg:h-16" />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Breadcrumb skeleton */}
        <div className="mb-4 flex items-center gap-2">
          <div className="h-3.5 w-14 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-gray-200/70" />
        </div>

        {/* Category header */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="h-3 w-24 animate-pulse rounded bg-gray-200/70" />
          <div className="mt-2.5 h-8 w-64 max-w-full animate-pulse rounded bg-gray-200/70" />
          <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-gray-200/70" />
        </div>

        {/* 3-col exam card grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="h-6 w-20 animate-pulse rounded-lg bg-gray-200/70" />
                  <div className="h-4 w-16 animate-pulse rounded bg-gray-200/70" />
                </div>
                <div className="mt-3 h-6 w-44 animate-pulse rounded bg-gray-200/70" />
                <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-gray-200/70" />
                <div className="mt-1.5 h-3.5 w-3/4 animate-pulse rounded bg-gray-200/70" />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="h-3.5 w-24 animate-pulse rounded bg-gray-200/70" />
                <div className="h-3.5 w-16 animate-pulse rounded bg-gray-200/70" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
