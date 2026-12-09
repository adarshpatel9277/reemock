'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookX,
  Flame,
  Target,
  TrendingUp,
} from 'lucide-react';

export default function StudentAnalyticsClient({
  trendAttempts = [],
  weakSections = [],
  streakDays = 0,
  mistakeCount = 0,
}) {
  const chartPoints = trendAttempts.slice(0, 10).reverse();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const svgWidth = 560;
  const svgHeight = 180;
  const padX = 28;
  const padY = 22;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const coordinates = chartPoints.map((item, idx) => {
    const x =
      chartPoints.length === 1
        ? padX + plotW / 2
        : padX + (idx / (chartPoints.length - 1)) * plotW;
    const acc = Math.min(100, Math.max(0, Number(item.accuracy || 0)));
    const y = padY + plotH - (acc / 100) * plotH;
    return { x, y, acc, item, idx };
  });

  const polylinePoints = coordinates
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const hoveredPoint =
    hoveredIdx !== null && coordinates[hoveredIdx]
      ? coordinates[hoveredIdx]
      : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">
            Deep Performance Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
                ? `${streakDays}-Day Streak (IST)`
                : '0-Day Streak'}
            </span>
          </div>

          <Link
            href="/mistakes"
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <BookX className="h-4 w-4 text-rose-400" />
            <span>Mistake Notebook ({mistakeCount})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Score & Accuracy Trend (Last 10 Tests) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Score &amp; Accuracy Trend (Last 10 Mocks)
              </h3>
              <p className="text-xs text-slate-400">
                Hover over any point to inspect score &amp; accuracy %
              </p>
            </div>
            <Target className="h-4 w-4 text-cyan-400" />
          </div>

          {chartPoints.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="relative rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
                {hoveredPoint && (
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-500/40 bg-indigo-950/50 px-3 py-1.5 text-xs">
                    <span className="truncate font-semibold text-white">
                      {hoveredPoint.item.mock_tests?.title || 'Mock Test'}
                    </span>
                    <span className="font-mono font-bold text-cyan-300">
                      Score: {Number(hoveredPoint.item.score).toFixed(2)} •{' '}
                      {hoveredPoint.acc.toFixed(1)}% Accuracy
                    </span>
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-44 w-full overflow-visible"
                  role="img"
                  aria-label="Last 10 mock tests score and accuracy trend"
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
                        <text x={0} y={y + 3} fill="#64748b" fontSize="9">
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {coordinates.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                  )}

                  {coordinates.map((pt) => {
                    const isHovered = hoveredIdx === pt.idx;
                    return (
                      <g
                        key={pt.item.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(pt.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? '7' : '5'}
                          fill={isHovered ? '#a5b4fc' : '#22d3ee'}
                          stroke="#0f172a"
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 10}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          {pt.acc.toFixed(0)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {chartPoints.map((item, idx) => (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 transition ${
                      hoveredIdx === idx
                        ? 'border-indigo-500 bg-indigo-950/30'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <p className="truncate text-[11px] font-medium text-slate-300">
                      #{idx + 1} {item.mock_tests?.title || 'Mock'}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-indigo-300">
                      {Number(item.score).toFixed(1)}{' '}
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
              trend chart.
            </div>
          )}
        </div>

        {/* Weak Section / Topic Detector */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Weak Section / Topic Detector
                </h3>
                <p className="text-xs text-slate-400">
                  Sorted weakest → strongest across all attempts
                </p>
              </div>
              <AlertCircle className="h-4 w-4 text-amber-400" />
            </div>

            {weakSections.length > 0 ? (
              <div className="mt-4 space-y-3">
                {weakSections.map((sec) => {
                  let barColor = 'bg-emerald-500';
                  let badgeText = 'Strong';
                  let badgeStyle = 'bg-emerald-500/15 text-emerald-300';

                  if (sec.accuracy < 50) {
                    barColor = 'bg-rose-500';
                    badgeText = 'Needs Revision';
                    badgeStyle = 'bg-rose-500/15 text-rose-300';
                  } else if (sec.accuracy <= 75) {
                    barColor = 'bg-amber-400';
                    badgeText = 'Improving';
                    badgeStyle = 'bg-amber-500/15 text-amber-300';
                  }

                  return (
                    <div key={sec.sectionName} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-slate-200">
                          {sec.sectionName}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                        >
                          {badgeText}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          {sec.accuracy}% accuracy • {sec.wrong} wrong
                        </span>
                        <span>
                          {sec.correct}/{sec.attempted}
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
                Section-level diagnostics will appear here once you attempt a
                mock test.
              </div>
            )}
          </div>

          <Link
            href="/mistakes"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <BookX className="h-4 w-4" />
            <span>
              Review {mistakeCount} Auto-Collected Mistake
              {mistakeCount === 1 ? '' : 's'}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
