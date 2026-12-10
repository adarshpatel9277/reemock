'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  TrendingUp,
} from 'lucide-react';
import ProtectedGraphic from '@/components/graphics/ProtectedGraphic';

function CardCbtPreview() {
  const paletteStates = [
    'ans',
    'ans',
    'ans',
    'rev',
    'ans',
    'ans',
    'ans',
    'rev',
    'ans',
    'ans',
    'ans',
    'ans',
    'ans',
    'active',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
    'idle',
  ];

  const options = [
    { key: 'A', text: '11.5%', active: false },
    { key: 'B', text: '12.5%', active: true },
    { key: 'C', text: '14.5%', active: false },
    { key: 'D', text: '15.0%', active: false },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0E1324]">
      {/* Midnight Navy CBT Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#0E1324] px-3.5 py-2 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF6B00]" />
          <span className="truncate text-[11px] font-bold tracking-tight sm:text-xs">
            ReeMock — SSC CGL Full Mock #1
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200 sm:inline-flex">
            English / हिंदी
          </span>
          <span className="hidden items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 md:inline-flex">
            <Calculator className="h-2.5 w-2.5 text-[#FF6B00]" />
            <span>Calc</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            <Clock className="h-2.5 w-2.5" />
            <span>14:32</span>
          </span>
          <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
            Submit
          </span>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 bg-[#F8FAFC] px-3.5 text-[10px] font-semibold text-slate-500 sm:text-[11px]">
        <span className="py-1.5">General Awareness</span>
        <span className="border-b-2 border-[#FF6B00] py-1.5 font-bold text-[#FF6B00]">
          Quantitative Aptitude
        </span>
        <span className="py-1.5">Reasoning</span>
      </div>

      {/* Split Exam Room */}
      <div className="grid flex-1 grid-cols-12 gap-2.5 p-3 sm:p-3.5">
        {/* Left Question + Options */}
        <div className="col-span-12 flex flex-col justify-between gap-2 sm:col-span-8">
          <div>
            <p className="text-[11px] font-semibold leading-snug text-[#0E1324] sm:text-xs">
              <span className="mr-1 font-extrabold text-[#FF6B00]">
                Question 14:
              </span>
              A shopkeeper marks his goods 25% above the cost price and allows a
              discount of 10% on the marked price. What is his net profit
              percentage?
            </p>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {options.map((opt) => (
                <div
                  key={opt.key}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                    opt.active
                      ? 'border-[#FF6B00] bg-[#FFF7ED] font-bold text-[#0E1324]'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                      opt.active
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span>{opt.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-1 text-[10px] font-semibold text-purple-700">
                Mark for Review
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                Clear
              </span>
            </div>
            <span className="rounded-md bg-[#FF6B00] px-2.5 py-1 text-[10px] font-bold text-white shadow-xs">
              Save &amp; Next →
            </span>
          </div>
        </div>

        {/* Right Mini Question Palette */}
        <div className="hidden flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:col-span-4 sm:flex">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Question Palette
            </p>
            <div className="mt-2 grid grid-cols-5 gap-1">
              {paletteStates.map((st, idx) => {
                const num = idx + 1;
                let cls = 'bg-white border border-slate-200 text-slate-600';
                if (st === 'ans') {
                  cls = 'bg-emerald-500 text-white';
                } else if (st === 'rev') {
                  cls = 'bg-purple-600 text-white';
                } else if (st === 'active') {
                  cls =
                    'bg-[#FF6B00] text-white ring-2 ring-[#FF6B00]/40 ring-offset-1';
                }
                return (
                  <span
                    key={num}
                    className={`flex h-5 items-center justify-center rounded text-[9px] font-bold ${cls}`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1 border-t border-slate-200 pt-1.5 text-[9px] font-medium text-slate-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-emerald-500" />
              Answered
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-purple-600" />
              Review
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardScorecardPreview() {
  const sections = [
    { name: 'Reasoning', pct: 96, color: 'bg-emerald-500' },
    { name: 'Quantitative Aptitude', pct: 94, color: 'bg-[#FF6B00]' },
    { name: 'English Comprehension', pct: 88, color: 'bg-blue-600' },
    { name: 'General Awareness', pct: 82, color: 'bg-amber-500' },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0E1324]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#0E1324] px-3.5 py-2 text-white">
        <div className="flex items-center gap-2">
          <Award className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span className="text-[11px] font-bold sm:text-xs">
            Mock Test Scorecard — All-India Rank
          </span>
        </div>
        <span className="rounded-full bg-[#FF6B00]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF6B00]">
          AIR #124 / 14,820
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2 p-3 pb-2">
        <div className="rounded-xl border border-orange-200 bg-[#FFF7ED] p-2">
          <p className="text-[9px] font-semibold uppercase text-[#C2410C]">
            Score
          </p>
          <p className="text-sm font-extrabold text-[#0E1324] sm:text-base">
            164.5 <span className="text-[10px] text-slate-500">/ 200</span>
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-[#F3F8FF] p-2">
          <p className="text-[9px] font-semibold uppercase text-blue-700">
            Percentile
          </p>
          <p className="text-sm font-extrabold text-[#0E1324] sm:text-base">
            98.6%
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2">
          <p className="text-[9px] font-semibold uppercase text-emerald-700">
            Accuracy
          </p>
          <p className="text-sm font-extrabold text-[#0E1324] sm:text-base">
            92%
          </p>
        </div>
      </div>

      {/* Section Accuracy Bars */}
      <div className="flex-1 space-y-2 px-3 py-1">
        {sections.map((sec) => (
          <div key={sec.name} className="space-y-0.5">
            <div className="flex justify-between text-[10px] font-semibold text-slate-700">
              <span>{sec.name}</span>
              <span className="text-[#0E1324]">{sec.pct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${sec.pct}%` }}
                className={`h-full rounded-full ${sec.color}`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Solution Preview Footer */}
      <div className="mx-3 mb-3 mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold text-[#0E1324]">
            Q.14 Solution: Net % = +25 − 10 − (25×10)/100 = 12.5%
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white">
          <CheckCircle2 className="h-2.5 w-2.5" />
          +2.0
        </span>
      </div>
    </div>
  );
}

function CardAnalyticsPreview() {
  const chapters = [
    { name: 'Percentage', count: '42 PYQs', acc: '94%' },
    { name: 'Profit & Loss', count: '38 PYQs', acc: '86%' },
    { name: 'Trigonometry', count: '55 PYQs', acc: '72%' },
  ];

  const weakAreas = [
    { name: 'Geometry', pct: 52, color: 'bg-rose-500', label: 'Revise' },
    {
      name: 'Current Affairs',
      pct: 64,
      color: 'bg-amber-500',
      label: 'Improving',
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0E1324]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#0E1324] px-3.5 py-2 text-white">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span className="text-[11px] font-bold sm:text-xs">
            Chapter PYQ &amp; Readiness Analytics
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6B00] px-2 py-0.5 text-[10px] font-bold text-white">
          <Flame className="h-2.5 w-2.5 fill-white" />
          12 Day Streak
        </span>
      </div>

      {/* Mini Sidebar + Content */}
      <div className="grid flex-1 grid-cols-12">
        <div className="hidden border-r border-slate-100 bg-[#F8FAFC] p-2.5 text-[10px] font-semibold text-slate-500 sm:col-span-4 sm:flex sm:flex-col sm:gap-1.5">
          <span className="rounded-lg px-2 py-1">Dashboard</span>
          <span className="rounded-lg px-2 py-1">Analytics</span>
          <span className="rounded-lg bg-[#FFF3EB] px-2 py-1 font-bold text-[#FF6B00]">
            Chapter PYQ
          </span>
          <span className="rounded-lg px-2 py-1">Mistakes</span>
        </div>

        <div className="col-span-12 flex flex-col justify-between gap-2 p-3 sm:col-span-8">
          {/* Exam Readiness Bar */}
          <div className="rounded-xl border border-blue-100 bg-[#F3F8FF] p-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#0E1324]">
              <span className="inline-flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-blue-600" />
                Exam Readiness Score
              </span>
              <span className="text-[#FF6B00]">84% Ready</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white">
              <div className="h-full w-[84%] rounded-full bg-[#FF6B00]" />
            </div>
          </div>

          {/* Weak Area Detector */}
          <div className="space-y-1.5">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              Weak-Area Detector
            </p>
            {weakAreas.map((w) => (
              <div key={w.name} className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-semibold">
                  <span>{w.name}</span>
                  <span className="text-slate-500">
                    {w.pct}% · {w.label}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${w.pct}%` }}
                    className={`h-full rounded-full ${w.color}`}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Chapter PYQ Rows */}
          <div className="space-y-1">
            {chapters.map((ch) => (
              <div
                key={ch.name}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#F8FAFC] px-2.5 py-1 text-[10px]"
              >
                <span className="flex items-center gap-1.5 font-semibold text-[#0E1324]">
                  <BookOpen className="h-3 w-3 text-[#FF6B00]" />
                  {ch.name}
                </span>
                <span className="font-medium text-slate-500">{ch.count}</span>
                <span className="rounded bg-white px-1.5 py-0.5 font-bold text-[#FF6B00] shadow-2xs">
                  Practice →
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const SLIDES = [
  { id: 'cbt', label: 'Real TCS-Pattern CBT', Component: CardCbtPreview },
  { id: 'scorecard', label: 'Instant Rank & Scorecard', Component: CardScorecardPreview },
  { id: 'analytics', label: 'Chapter PYQ & Analytics', Component: CardAnalyticsPreview },
];

export default function HeroPreviewCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const startXRef = useRef(null);
  const didDragRef = useRef(false);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(goNext, 4500);
    return () => clearInterval(timer);
  }, [isPaused, goNext]);

  function handlePointerDown(e) {
    startXRef.current = e.clientX;
    didDragRef.current = false;
  }

  function handlePointerUp(e) {
    if (startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    startXRef.current = null;
    if (Math.abs(dx) > 40) {
      didDragRef.current = true;
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  return (
    <ProtectedGraphic interactive className="w-full">
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="relative mx-auto w-full touch-pan-y"
      >
        {/* Subtle ambient radial tint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-4 bottom-8 rounded-3xl bg-gradient-to-br from-[#F3F8FF] via-white to-[#FFF7ED]"
        />

        {/* 3D Coverflow Stage */}
        <div className="relative flex h-[310px] items-center justify-center overflow-hidden sm:h-[330px]">
          {SLIDES.map((slide, idx) => {
            const SlideComponent = slide.Component;
            const total = SLIDES.length;
            const offset = (idx - activeIndex + total) % total;

            let positionClasses =
              'translate-x-0 scale-100 opacity-100 z-20 shadow-2xl shadow-slate-900/15';
            if (offset === 1) {
              positionClasses =
                'translate-x-[24%] sm:translate-x-[27%] scale-[0.82] opacity-65 z-10 cursor-pointer hover:opacity-85 shadow-lg shadow-slate-900/10';
            } else if (offset === total - 1) {
              positionClasses =
                '-translate-x-[24%] sm:-translate-x-[27%] scale-[0.82] opacity-65 z-10 cursor-pointer hover:opacity-85 shadow-lg shadow-slate-900/10';
            }

            return (
              <div
                key={slide.id}
                role={offset !== 0 ? 'button' : undefined}
                tabIndex={offset !== 0 ? 0 : undefined}
                aria-label={
                  offset !== 0 ? `Show ${slide.label} preview` : undefined
                }
                onClick={() => {
                  if (didDragRef.current) {
                    didDragRef.current = false;
                    return;
                  }
                  if (offset !== 0) {
                    setActiveIndex(idx);
                  }
                }}
                onKeyDown={(e) => {
                  if (offset !== 0 && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                className={`absolute h-[286px] w-[84%] rounded-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[304px] sm:w-[76%] ${positionClasses}`}
              >
                <div className={offset !== 0 ? 'pointer-events-none h-full' : 'h-full'}>
                  <SlideComponent />
                </div>
              </div>
            );
          })}

          {/* Subtle Prev / Next Buttons */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous preview"
            className="absolute left-1 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-[#0E1324] shadow-md transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next preview"
            className="absolute right-1 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-[#0E1324] shadow-md transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Indicator Dots + Active Label */}
        <div className="relative z-20 mt-2 flex items-center justify-center gap-3">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Select ${slide.label}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? 'w-6 bg-[#FF6B00]'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            {SLIDES[activeIndex].label}
          </span>
        </div>
      </div>
    </ProtectedGraphic>
  );
}
