export default function PageSkeleton({ variant = 'catalog' }) {
  if (variant === 'cbt') {
    return (
      <div className="flex min-h-screen flex-col bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 sm:px-6">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-800" />
          <div className="flex gap-2">
            <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-800" />
            <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-800" />
          </div>
        </div>
        <div className="flex flex-1 flex-col lg:flex-row">
          <div className="flex-1 space-y-5 p-6">
            <div className="h-6 w-40 animate-pulse rounded bg-slate-800" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-slate-900" />
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-12 w-full animate-pulse rounded-xl border border-slate-800 bg-slate-900/70"
                />
              ))}
            </div>
          </div>
          <div className="w-full border-t border-slate-800 bg-slate-900/60 p-4 lg:w-80 lg:border-l lg:border-t-0">
            <div className="h-5 w-32 animate-pulse rounded bg-slate-800" />
            <div className="mt-4 grid grid-cols-5 gap-2">
              {Array.from({ length: 15 }).map((_, i) => (
                <div
                  key={i}
                  className="h-9 animate-pulse rounded-lg bg-slate-800"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="h-4 w-32 animate-pulse rounded bg-slate-800" />
        <div className="mt-3 h-8 w-64 animate-pulse rounded bg-slate-800" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-slate-800/70" />
      </div>

      {variant === 'dashboard' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70 lg:col-span-2" />
          <div className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
        </div>
      )}

      {variant === 'leaderboard' && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70"
            />
          ))}
        </div>
      )}

      {variant === 'admin' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70"
            />
          ))}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="flex h-48 flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
          >
            <div className="space-y-3">
              <div className="h-4 w-20 animate-pulse rounded bg-slate-800" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-slate-800" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-800/70" />
            </div>
            <div className="h-9 w-full animate-pulse rounded-xl bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
