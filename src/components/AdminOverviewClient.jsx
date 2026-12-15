'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Crown,
  Database,
  Download,
  FileText,
  Flag,
  FolderTree,
  History,
  IndianRupee,
  Layers,
  Newspaper,
  Sliders,
  Sparkles,
  Tag,
  Upload,
  Users,
} from 'lucide-react';
import AdminReportsList from '@/components/AdminReportsList';
import { isAdminOrOwner } from '@/lib/rbac';

const ICON_MAP = {
  Sliders,
  FolderTree,
  BookOpen,
  FileText,
  Crown,
  Tag,
  Users,
  Award,
  IndianRupee,
  Flag,
  Database,
  Upload,
  Sparkles,
  BarChart3,
  History,
  Download,
  Newspaper,
};

function MiniBarChart({
  title,
  subtitle,
  series = [],
  color = '#FF6B00',
  valueLabel = 'count',
}) {
  const maxVal = Math.max(1, ...series.map((d) => Number(d.value || 0)));
  const totalVal = series.reduce((sum, d) => sum + Number(d.value || 0), 0);
  const svgW = 460;
  const svgH = 140;
  const padX = 10;
  const padTop = 16;
  const padBottom = 22;
  const plotH = svgH - padTop - padBottom;
  const barSlot = series.length > 0 ? (svgW - padX * 2) / series.length : 20;
  const barW = Math.max(4, Math.min(28, barSlot * 0.68));

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#0E1324]">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-xs font-extrabold text-[#0E1324]">
          {totalVal} {valueLabel}
        </span>
      </div>

      {series.length === 0 ? (
        <div className="mt-4 flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] text-xs text-slate-500">
          No activity recorded in this date window.
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-36 w-full min-w-[280px]"
            role="img"
            aria-label={title}
          >
            <line
              x1={padX}
              y1={padTop + plotH}
              x2={svgW - padX}
              y2={padTop + plotH}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            {series.map((pt, idx) => {
              const val = Number(pt.value || 0);
              const h = val > 0 ? Math.max(4, (val / maxVal) * plotH) : 2;
              const x = padX + idx * barSlot + (barSlot - barW) / 2;
              const y = padTop + plotH - h;
              const showLabel =
                series.length <= 10 ||
                idx === 0 ||
                idx === series.length - 1 ||
                idx % Math.ceil(series.length / 5) === 0;
              return (
                <g key={pt.label}>
                  <title>{`${pt.label}: ${val}`}</title>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx="4"
                    fill={val > 0 ? color : '#E2E8F0'}
                  />
                  {showLabel && (
                    <text
                      x={x + barW / 2}
                      y={svgH - 5}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748B"
                    >
                      {pt.shortLabel || pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

export default function AdminOverviewClient({
  role,
  rangeKey = '30d',
  customFrom = '',
  customTo = '',
  kpis,
  charts,
  quickLinks = [],
  openReports = [],
}) {
  const router = useRouter();
  const [fromInput, setFromInput] = useState(customFrom);
  const [toInput, setToInput] = useState(customTo);
  const isAdmin = isAdminOrOwner(role);

  function selectRange(nextRange) {
    if (nextRange === 'custom') {
      if (fromInput && toInput) {
        router.push(`/admin?range=custom&from=${fromInput}&to=${toInput}`);
      }
      return;
    }
    router.push(`/admin?range=${nextRange}`);
  }

  return (
    <div className="space-y-8">
      {/* Title & Date Range Filter (#7) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {isAdmin ? 'Admin Control Center' : 'Editorial & Review Workspace'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Real-time analytics, shared multi-exam question bank metrics, user governance, and content operations.'
              : 'Author questions, review pending items, map exams, and resolve reported student doubts.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-xs">
          <Calendar className="ml-1.5 h-4 w-4 text-[#FF6B00]" />
          {[
            { key: 'today', label: 'Today' },
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => selectRange(opt.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                rangeKey === opt.key
                  ? 'bg-[#0E1324] text-white'
                  : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0E1324]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <div className="flex flex-wrap items-center gap-1.5 border-l border-slate-200 pl-2">
            <input
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              aria-label="Custom start date"
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#0E1324]"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              aria-label="Custom end date"
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#0E1324]"
            />
            <button
              type="button"
              onClick={() => selectRange('custom')}
              disabled={!fromInput || !toInput}
              className="rounded-xl bg-[#FF6B00] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-40"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {/* Live KPIs + #17 Unique Questions vs Exam Mappings */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Database className="h-4 w-4 text-[#FF6B00]" />
            <span>Unique Questions</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {kpis.uniqueQuestions}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            Zero duplicate rows
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Layers className="h-4 w-4 text-blue-600" />
            <span>Exam Mappings (#17)</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {kpis.totalExamMappings}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            Cross-exam appearances
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Activity className="h-4 w-4 text-emerald-600" />
            <span>Range Attempts</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
            {kpis.rangeAttempts}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            {kpis.completionRate}% completion rate
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Flag className="h-4 w-4 text-rose-600" />
            <span>Open Reports</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rose-600">
            {kpis.openReportsCount}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            {kpis.publishedTests} live mocks
          </p>
        </div>

        {isAdmin && (
          <>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Users className="h-4 w-4 text-[#0E1324]" />
                <span>Total Learners</span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0E1324]">
                {kpis.totalStudents}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                +{kpis.rangeSignups} in range
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <IndianRupee className="h-4 w-4 text-emerald-600" />
                <span>Paid Revenue</span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                ₹{Number(kpis.totalRevenue || 0).toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                {kpis.activeEnrollments} active passes
              </p>
            </div>
          </>
        )}
      </div>

      {/* Real Data Trend Charts (#7) */}
      <section className="grid gap-5 lg:grid-cols-2">
        <MiniBarChart
          title="Student Registration Trends"
          subtitle="New registered accounts inside selected window"
          series={charts.registrations}
          color="#0E1324"
          valueLabel="signups"
        />
        <MiniBarChart
          title="Daily Test Attempts"
          subtitle="Mock test sessions started per day"
          series={charts.attempts}
          color="#FF6B00"
          valueLabel="attempts"
        />
        <MiniBarChart
          title="Question-Bank Growth"
          subtitle="Unique questions added per day"
          series={charts.questionGrowth}
          color="#2563EB"
          valueLabel="questions"
        />
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0E1324]">
                  Test Completion Rate
                </h3>
                <p className="text-xs text-slate-500">
                  Submitted attempts vs total started attempts in range
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {kpis.completionRate}%
              </span>
            </div>

            <div className="mt-6 space-y-3">
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${Math.min(100, kpis.completionRate)}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 text-center">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-lg font-extrabold text-[#0E1324]">
                    {kpis.rangeAttempts}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Started
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-lg font-extrabold text-emerald-700">
                    {kpis.rangeSubmitted}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Submitted
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-lg font-extrabold text-amber-600">
                    {Math.max(0, kpis.rangeAttempts - kpis.rangeSubmitted)}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    In Progress
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Management Modules Grid */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#0E1324]">
          Management Modules
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((card) => {
            const Icon = ICON_MAP[card.iconName] || Layers;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#FF6B00]"
              >
                <div>
                  <Icon className={`h-6 w-6 ${card.accent}`} />
                  <h3 className="mt-3 text-base font-bold text-[#0E1324]">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {card.desc}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] transition group-hover:translate-x-0.5">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Open Reports Queue */}
      <AdminReportsList initialReports={openReports} />
    </div>
  );
}
