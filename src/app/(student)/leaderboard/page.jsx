import Link from 'next/link';
import { Award, Medal, Play, Trophy, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getSiteSettings } from '@/lib/siteSettings';
import { withTimeout } from '@/lib/async';
import FeatureDisabledNotice from '@/components/FeatureDisabledNotice';
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export const dynamic = 'force-dynamic';

export default async function LeaderboardPage() {
  const [settings, supabase] = await Promise.all([
    getSiteSettings(),
    createClient(),
  ]);
  if (settings.feature_flags?.leaderboard_enabled === false) {
    return <FeatureDisabledNotice title="Global Leaderboard" />;
  }

  let rows = [];
  let rpcError = null;

  try {
    const result = await withTimeout(
      supabase.rpc('get_global_leaderboard'),
      8000,
      {
        data: null,
        error: { message: 'Leaderboard request timed out. Please refresh.' },
      }
    );
    if (result?.error) {
      rpcError = result.error.message;
    } else {
      rows = Array.isArray(result?.data) ? result.data : [];
    }
  } catch {
    rows = [];
  }

  const topThree = rows.slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
            <Trophy className="h-3.5 w-3.5" />
            100% Real Verified Rankings
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {settings.site_name} All-India Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ranked from real submitted mock test scores, accuracy, and XP
            points.
          </p>
        </div>

        <Link
          href="/mocks"
          style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
        >
          <Play className="h-4 w-4" />
          <span>Attempt a Mock</span>
        </Link>
      </div>

      {rpcError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          Could not load leaderboard: {rpcError}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <EmptyStateGraphic />
          <h2 className="mt-4 text-lg font-extrabold text-[#0E1324]">
            Be the first to top the {settings.site_name} All-India Leaderboard!
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Submit any mock test or daily quiz to earn XP and claim Rank #1.
          </p>
          <Link
            href="/mocks"
            style={{ backgroundColor: 'var(--brand-accent, #FF6B00)' }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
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
                'border-amber-300 bg-gradient-to-b from-amber-50 to-white',
                'border-slate-300 bg-gradient-to-b from-slate-50 to-white',
                'border-orange-300 bg-gradient-to-b from-orange-50 to-white',
              ];
              const medalColors = [
                'text-amber-600',
                'text-slate-600',
                'text-[#FF6B00]',
              ];
              const labels = ['Gold • #1', 'Silver • #2', 'Bronze • #3'];

              return (
                <div
                  key={`${entry.rank}-${entry.student_name}`}
                  className={`rounded-2xl border p-5 shadow-xs ${podiumStyles[idx]}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase ${medalColors[idx]}`}
                    >
                      <Medal className="h-4 w-4" />
                      {labels[idx]}
                    </span>
                    {entry.is_current_user && (
                      <span className="rounded-md bg-[#0E1324] px-2 py-0.5 text-[11px] font-bold text-white">
                        You
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 truncate text-lg font-extrabold text-[#0E1324]">
                    {entry.student_name}
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="text-slate-500">Total Score</p>
                      <p className="font-bold text-[#0E1324]">
                        {Number(entry.total_score).toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="text-slate-500">XP Points</p>
                      <p className="font-bold text-[#FF6B00]">
                        {entry.xp_points} XP
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] font-medium text-slate-500">
                    {entry.tests_taken} tests •{' '}
                    {Number(entry.avg_accuracy).toFixed(1)}% avg accuracy
                  </p>
                </div>
              );
            })}
          </section>

          {/* Ranked Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Tests Taken</th>
                    <th className="px-4 py-3">Total Score</th>
                    <th className="px-4 py-3">Avg Accuracy</th>
                    <th className="px-4 py-3 text-right">XP Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr
                      key={`${row.rank}-${row.student_name}`}
                      className={
                        row.is_current_user
                          ? 'bg-orange-50/70'
                          : 'hover:bg-[#F8FAFC]'
                      }
                    >
                      <td className="px-4 py-3 font-extrabold text-[#0E1324]">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0E1324]">
                            {row.student_name}
                          </span>
                          {row.is_current_user && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0E1324] px-2 py-0.5 text-[10px] font-bold text-white">
                              <Award className="h-3 w-3" /> You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.tests_taken}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0E1324]">
                        {Number(row.total_score).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {Number(row.avg_accuracy).toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#FF6B00]">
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
