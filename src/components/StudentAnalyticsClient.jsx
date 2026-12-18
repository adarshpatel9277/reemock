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
import EmptyStateGraphic from '@/components/graphics/EmptyStateGraphic';

export default function StudentAnalyticsClient({
  trendAttempts = [],
  weakSections = [],
  streakDays = 0,
  mistakeCount = 0,
}) {
  const chartPoints = trendAttempts.slice(0, 10).reverse();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const svgWidth = 560;
  const svgHeight = 205;
  const padX = 28;
  const padTop = 48;
  const padBottom = 18;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padTop - padBottom;

  const coordinates = chartPoints.map((item, idx) => {
    const x =
      chartPoints.length === 1
        ? padX + plotW / 2
        : padX + (idx / (chartPoints.length - 1)) * plotW;
    const acc = Math.min(100, Math.max(0, Number(item.accuracy || 0)));
    const y = padTop + plotH - (acc / 100) * plotH;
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
          <TrendingUp className="h-5 w-5 text-[#FF6B00]" />
          <h2 className="text-lg font-extrabold text-[#0E1324]">
            Deep Performance Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
              streakDays > 0
                ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Flame
              className={`h-4 w-4 ${
                streakDays > 0 ? 'text-[#FF6B00]' : 'text-slate-400'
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
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <BookX className="h-4 w-4 text-rose-600" />
            <span>Mistake Notebook ({mistakeCount})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Score & Accuracy Trend (Last 10 Tests) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0E1324]">
                Score &amp; Accuracy Trend (Last 10 Mocks)
              </h3>
              <p className="text-xs text-slate-500">
                Hover over any point to inspect score &amp; accuracy %
              </p>
            </div>
            <Target className="h-4 w-4 text-blue-600" />
          </div>

          {chartPoints.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="relative h-[240px] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                {/* Fixed-height, pointer-events-none floating tooltip — zero layout shift */}
                <div
                  aria-hidden={!hoveredPoint}
                  style={{
                    left: hoveredPoint
                      ? `clamp(10px, calc(${(hoveredPoint.x / svgWidth) * 100}% - 115px), calc(100% - 240px))`
                      : '10px',
                  }}
                  className={`pointer-events-none absolute top-2.5 z-10 w-[230px] rounded-lg border border-orange-200 bg-white/95 px-3 py-1.5 text-xs shadow-sm backdrop-blur-xs transition-opacity duration-150 ${
                    hoveredPoint ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {hoveredPoint && (
                    <>
                      <p className="truncate font-semibold text-[#0E1324]">
                        {hoveredPoint.item.mock_tests?.title ||
                          `Mock #${hoveredPoint.idx + 1}`}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] font-bold text-[#FF6B00]">
                        Score: {Number(hoveredPoint.item.score).toFixed(2)} •{' '}
                        {hoveredPoint.acc.toFixed(1)}% Accuracy
                      </p>
                    </>
                  )}
                </div>

                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-full w-full select-none"
                  role="img"
                  aria-label="Last 10 mock tests score and accuracy trend"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padTop + plotH - (tick / 100) * plotH;
                    return (
                      <g key={tick} className="pointer-events-none">
                        <line
                          x1={padX}
                          y1={y}
                          x2={svgWidth - padX}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                        />
                        <text x={0} y={y + 3} fill="#64748B" fontSize="9">
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {coordinates.length > 1 && (
                    <polyline
                      className="pointer-events-none"
                      fill="none"
                      stroke="#FF6B00"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                  )}

                  {/* Vertical crosshair line behind active dot */}
                  {hoveredPoint && (
                    <line
                      x1={hoveredPoint.x}
                      y1={padTop}
                      x2={hoveredPoint.x}
                      y2={svgHeight - padBottom}
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                      className="pointer-events-none transition-opacity duration-150"
                    />
                  )}

                  {/* Visual dots & labels — pointer-events-none so hover targets never jitter */}
                  {coordinates.map((pt) => {
                    const isHovered = hoveredIdx === pt.idx;
                    return (
                      <g
                        key={`dot-${pt.item.id}`}
                        className="pointer-events-none"
                      >
                        {isHovered && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="11"
                            fill="#FF6B00"
                            fillOpacity="0.16"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? '6.5' : '4.5'}
                          fill={isHovered ? '#0E1324' : '#FF6B00'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 10}
                          textAnchor="middle"
                          fill="#0E1324"
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          {pt.acc.toFixed(0)}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Full-height contiguous hit bands — stable hover with zero gaps */}
                  {coordinates.map((pt, idx) => {
                    const prevX =
                      idx === 0 ? 0 : (coordinates[idx - 1].x + pt.x) / 2;
                    const nextX =
                      idx === coordinates.length - 1
                        ? svgWidth
                        : (pt.x + coordinates[idx + 1].x) / 2;
                    return (
                      <rect
                        key={`hit-${pt.item.id}`}
                        x={prevX}
                        y={0}
                        width={Math.max(12, nextX - prevX)}
                        height={svgHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(pt.idx)}
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {chartPoints.map((item, idx) => (
                  <div
                    key={item.id}
                    title={item.mock_tests?.title || `Mock #${idx + 1}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2 transition ${
                      hoveredIdx === idx
                        ? 'border-[#FF6B00] bg-orange-50'
                        : 'border-slate-200 bg-[#F8FAFC]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-slate-600">
                      Mock #{idx + 1}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#0E1324]">
                      {Number(item.score).toFixed(1)}{' '}
                      <span className="text-[#FF6B00]">
                        ({Number(item.accuracy).toFixed(0)}%)
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center text-xs text-slate-500">
              <EmptyStateGraphic />
              <p className="mt-2 font-medium text-[#0E1324]">
                Submit your first mock test to unlock your Score &amp; Accuracy
                trend chart.
              </p>
            </div>
          )}
        </div>

        {/* Weak Section / Topic Detector */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0E1324]">
                  Weak Section / Topic Detector
                </h3>
                <p className="text-xs text-slate-500">
                  Sorted weakest → strongest across all attempts
                </p>
              </div>
              <AlertCircle className="h-4 w-4 text-[#FF6B00]" />
            </div>

            {weakSections.length > 0 ? (
              <div className="mt-4 space-y-3">
                {weakSections.map((sec) => {
                  let barColor = 'bg-emerald-500';
                  let badgeText = 'Strong';
                  let badgeStyle = 'bg-emerald-50 text-emerald-700';

                  if (sec.accuracy < 50) {
                    barColor = 'bg-rose-500';
                    badgeText = 'Needs Revision';
                    badgeStyle = 'bg-rose-50 text-rose-700';
                  } else if (sec.accuracy <= 75) {
                    barColor = 'bg-amber-500';
                    badgeText = 'Improving';
                    badgeStyle = 'bg-amber-50 text-amber-700';
                  }

                  return (
                    <div key={sec.sectionName} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-[#0E1324]">
                          {sec.sectionName}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                        >
                          {badgeText}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {sec.accuracy}% accuracy • {sec.wrong} wrong
                        </span>
                        <span>
                          {sec.correct}/{sec.attempted}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center text-xs text-slate-500">
                Section-level diagnostics will appear here once you attempt a
                mock test.
              </div>
            )}
          </div>

          <Link
            href="/mistakes"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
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
