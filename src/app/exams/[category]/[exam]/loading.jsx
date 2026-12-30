export default function ExamDetailLoading() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <div className="h-14 border-b border-slate-200 bg-white lg:h-16" />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Breadcrumb skeleton */}
        <div className="mb-4 flex items-center gap-2">
          <div className="h-3.5 w-12 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-3 animate-pulse rounded bg-gray-200/70" />
          <div className="h-3.5 w-28 animate-pulse rounded bg-gray-200/70" />
        </div>

        {/* Exam header + pattern pills */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl flex-1">
              <div className="h-3 w-32 animate-pulse rounded bg-gray-200/70" />
              <div className="mt-2 h-8 w-56 animate-pulse rounded bg-gray-200/70" />
              <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-gray-200/70" />
            </div>
            <div className="h-8 w-28 animate-pulse rounded-md bg-gray-200/70" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-24 animate-pulse rounded bg-gray-200/70" />
            ))}
          </div>
        </div>

        {/* Mode tabs */}
        <div className="mt-6 flex gap-2 border-b border-[#E2E8F0] pb-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-9 w-28 animate-pulse rounded-md bg-gray-200/70" />
          ))}
        </div>

        {/* Mock / Subject cards grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#E2E8F0] bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 animate-pulse rounded bg-gray-200/70" />
                <div className="h-5 w-14 animate-pulse rounded bg-gray-200/70" />
              </div>
              <div className="mt-3 h-5 w-48 animate-pulse rounded bg-gray-200/70" />
              <div className="mt-2 h-3.5 w-36 animate-pulse rounded bg-gray-200/70" />
              <div className="mt-5 h-9 w-full animate-pulse rounded-md bg-gray-200/70" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
