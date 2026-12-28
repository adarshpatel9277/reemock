'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Landmark,
  Shield,
  TrainFront,
} from 'lucide-react';

function getTestBadgeIcon(test) {
  const text = `${test.title || ''} ${test.exams?.name || ''}`.toLowerCase();
  if (text.includes('ssc')) {
    return { Icon: Landmark, wrap: 'bg-orange-50 text-[#F36B21]' };
  }
  if (text.includes('ibps') || text.includes('sbi') || text.includes('bank')) {
    return { Icon: Building2, wrap: 'bg-blue-50 text-blue-600' };
  }
  if (text.includes('rrb') || text.includes('rail') || text.includes('ntpc')) {
    return { Icon: TrainFront, wrap: 'bg-rose-50 text-rose-600' };
  }
  if (text.includes('police') || text.includes('si') || text.includes('constable')) {
    return { Icon: BadgeCheck, wrap: 'bg-amber-50 text-amber-600' };
  }
  if (text.includes('upsc') || text.includes('pcs') || text.includes('psc')) {
    return { Icon: Shield, wrap: 'bg-indigo-50 text-indigo-600' };
  }
  return { Icon: Award, wrap: 'bg-[#F5F7FA] text-[#101827]' };
}

export default function PopularTestsSection({ tests = [] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-10 pt-2 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight text-[#101827] sm:text-2xl">
          Popular Mock Tests
        </h2>
        <Link
          href="/mocks"
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#F36B21] transition hover:text-[#dc5b17]"
        >
          <span>View All Tests</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {tests.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tests.map((test) => {
            const { Icon, wrap } = getTestBadgeIcon(test);
            const hasCount = Number(test.questionCount) > 0;
            const attempts = Number(test.attemptCount) || 0;
            return (
              <div
                key={test.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200/90 bg-white p-5 shadow-[0_4px_20px_rgba(16,24,39,0.04)] transition hover:border-[#F36B21]/50 hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-slate-100 ${wrap}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#0E1324]">
                        {test.title}
                      </h3>
                      {test.is_free && (
                        <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                          Free
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {hasCount
                        ? `${test.questionCount} Questions • ${test.duration_minutes} Min`
                        : `${test.duration_minutes} Min • +${test.positive_marks}/-${test.negative_marks}`}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-400">
                      {test.exams?.name && (
                        <span className="truncate">{test.exams.name}</span>
                      )}
                      {attempts > 0 && (
                        <span className="whitespace-nowrap font-semibold text-slate-500">
                          • {attempts.toLocaleString('en-IN')}{' '}
                          {attempts === 1 ? 'attempt' : 'attempts'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/test/${test.id}`}
                  prefetch={false}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#EA580C]"
                >
                  <span>Start Test</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-[#F5F7FA] p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#F36B21]" />
          <p className="mt-3 text-sm font-semibold text-[#101827]">
            No published mock tests yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Publish mock tests from the Admin / Teacher panel or explore the PYQ archive.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/mocks"
              className="rounded-md bg-[#101827] px-4 py-2 text-xs font-semibold text-white"
            >
              Browse Mock Tests
            </Link>
            <Link
              href="/pyq"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#101827]"
            >
              Browse PYQs
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
