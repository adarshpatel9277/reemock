export default function RootLoading() {
  return (
    <div className="min-h-screen bg-white px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-64 animate-pulse rounded-2xl bg-[#F5F7FA]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-[#F5F7FA]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
