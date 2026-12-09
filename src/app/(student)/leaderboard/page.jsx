import Link from 'next/link';
import { Award, Medal, Play, Trophy, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function LeaderboardPage() {
  let rows = [];
  let rpcError = null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_global_leaderboard');
    if (error) {
      rpcError = error.message;
    } else {
      rows = Array.isArray(data) ? data : [];
    }
  } catch {
    rows = [];
  }

  const topThree = rows.slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            100% Real Verified Rankings
          </span>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Null Mock All-India Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Ranked from real submitted mock test scores, accuracy, and XP
            points.
          </p>
        </div>

        <Link
          href="/mocks"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Play className="h-4 w-4" />
          <span>Attempt a Mock</span>
        </Link>
      </div>

      {rpcError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          Could not load leaderboard: {rpcError}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-12 text-center">
          <Trophy className="mx-auto h-10 w-10 text-amber-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Be the first to top the Null Mock All-India Leaderboard!
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Submit any mock test or daily quiz to earn XP and claim Rank #1.
          </p>
          <Link
            href="/mocks"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Play className="h-4 w-4" />
            <span>Start Practicing</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <section className="grid gap-4 sm:grid-cols-3">
            {topThree.map((entry, idx) => {
              const podiumStyles = [
                'border-amber-400/70 bg-gradient-to-b from-amber-500/15 to-slate-900',
                'border-slate-400/60 bg-gradient-to-b from-slate-400/10 to-slate-900',
                'border-orange-500/60 bg-gradient-to-b from-orange-500/10 to-slate-900',
              ];
              const medalColors = [
                'text-amber-300',
                'text-slate-200',
                'text-orange-300',
              ];
              const labels = ['Gold • #1', 'Silver • #2', 'Bronze • #3'];

              return (
                <div
                  key={`${entry.rank}-${entry.student_name}`}
                  className={`rounded-2xl border p-5 ${podiumStyles[idx]}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase ${medalColors[idx]}`}
                    >
                      <Medal className="h-4 w-4" />
                      {labels[idx]}
                    </span>
                    {entry.is_current_user && (
                      <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">
                        You
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 truncate text-lg font-bold text-white">
                    {entry.student_name}
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-slate-950/70 p-2">
                      <p className="text-slate-400">Total Score</p>
                      <p className="font-bold text-white">
                        {Number(entry.total_score).toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 p-2">
                      <p className="text-slate-400">XP Points</p>
                      <p className="font-bold text-amber-300">
                        {entry.xp_points} XP
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    {entry.tests_taken} tests •{' '}
                    {Number(entry.avg_accuracy).toFixed(1)}% avg accuracy
                  </p>
                </div>
              );
            })}
          </section>

          {/* Ranked Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Tests Taken</th>
                    <th className="px-4 py-3">Total Score</th>
                    <th className="px-4 py-3">Avg Accuracy</th>
                    <th className="px-4 py-3 text-right">XP Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {rows.map((row) => (
                    <tr
                      key={`${row.rank}-${row.student_name}`}
                      className={
                        row.is_current_user
                          ? 'bg-indigo-950/40'
                          : 'hover:bg-slate-800/40'
                      }
                    >
                      <td className="px-4 py-3 font-bold text-white">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">
                            {row.student_name}
                          </span>
                          {row.is_current_user && (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Award className="h-3 w-3" /> You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {row.tests_taken}
                      </td>
                      <td className="px-4 py-3 font-semibold text-indigo-300">
                        {Number(row.total_score).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-emerald-300">
                        {Number(row.avg_accuracy).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-300">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="h-3.5 w-3.5" />
                          {row.xp_points}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
