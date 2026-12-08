'use client';

import { AlertCircle, Flame, Target, TrendingUp } from 'lucide-react';

export default function StudentAnalytics({
  trendAttempts = [],
  weakSections = [],
  streakDays = 0,
}) {
  const chartPoints = trendAttempts.slice(0, 8).reverse();
  const svgWidth = 520;
  const svgHeight = 160;
  const padX = 24;
  const padY = 20;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const polylinePoints =
    chartPoints.length > 0
      ? chartPoints
          .map((item, idx) => {
            const x =
              chartPoints.length === 1
                ? padX + plotW / 2
                : padX + (idx / (chartPoints.length - 1)) * plotW;
            const acc = Math.min(100, Math.max(0, Number(item.accuracy || 0)));
            const y = padY + plotH - (acc / 100) * plotH;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">
            Performance Analytics
          </h2>
        </div>

        {/* Practice Streak Badge */}
        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
            streakDays > 0
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
              : 'border-slate-800 bg-slate-900 text-slate-400'
          }`}
        >
          <Flame
            className={`h-4 w-4 ${
              streakDays > 0 ? 'text-amber-400' : 'text-slate-500'
            }`}
          />
          <span>
            {streakDays > 0
              ? `${streakDays}-Day Practice Streak (IST)`
              : '0-Day Streak — Attempt a test today'}
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Score & Accuracy Trend (Last 8 Tests) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Score &amp; Accuracy Trend
              </h3>
              <p className="text-xs text-slate-400">
                Last {chartPoints.length || 0} submitted mock tests (oldest →
                latest)
              </p>
            </div>
            <Target className="h-4 w-4 text-cyan-400" />
          </div>

          {chartPoints.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-40 w-full overflow-visible"
                  role="img"
                  aria-label="Accuracy progression chart"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padY + plotH - (tick / 100) * plotH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={svgWidth - padX}
                          y2={y}
                          stroke="#1e293b"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={2}
                          y={y + 3}
                          fill="#64748b"
                          fontSize="9"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                  )}

                  {chartPoints.map((item, idx) => {
                    const x =
                      chartPoints.length === 1
                        ? padX + plotW / 2
                        : padX + (idx / (chartPoints.length - 1)) * plotW;
                    const acc = Math.min(
                      100,
                      Math.max(0, Number(item.accuracy || 0))
                    );
                    const y = padY + plotH - (acc / 100) * plotH;
                    return (
                      <g key={item.id}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4.5"
                          fill="#22d3ee"
                          stroke="#0f172a"
                          strokeWidth="2"
                        />
                        <text
                          x={x}
                          y={y - 9}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          {acc.toFixed(0)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {chartPoints.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-2"
                  >
                    <p className="truncate text-[11px] font-medium text-slate-300">
                      #{idx + 1} {item.mock_tests?.title || 'Mock'}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-indigo-300">
                      Score {Number(item.score).toFixed(1)}{' '}
                      <span className="text-cyan-300">
                        ({Number(item.accuracy).toFixed(0)}%)
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
              Submit your first mock test to unlock your Score &amp; Accuracy
              progression chart.
            </div>
          )}
        </div>

        {/* Weak Section Detector */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Weak Section Detector
              </h3>
              <p className="text-xs text-slate-400">
                Sorted weakest → strongest by section accuracy
              </p>
            </div>
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>

          {weakSections.length > 0 ? (
            <div className="mt-4 space-y-3">
              {weakSections.map((sec) => {
                const barColor =
                  sec.accuracy < 50
                    ? 'bg-rose-500'
                    : sec.accuracy < 75
                      ? 'bg-amber-400'
                      : 'bg-emerald-500';
                return (
                  <div key={sec.sectionName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-200">
                        {sec.sectionName}
                      </span>
                      <span className="shrink-0 font-semibold text-slate-300">
                        {sec.accuracy}% ({sec.correct}/{sec.attempted})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{
                          width: `${Math.min(100, Math.max(4, sec.accuracy))}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
              Section-level accuracy will appear here after you attempt
              questions in a mock test.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
