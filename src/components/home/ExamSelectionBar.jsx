'use client';

import Link from 'next/link';
import {
  Award,
  BadgeCheck,
  Building2,
  ChevronDown,
  Landmark,
  LayoutGrid,
  Shield,
  TrainFront,
} from 'lucide-react';

const PRIMARY_CATEGORIES = [
  {
    key: 'ssc',
    label: 'SSC',
    href: '/exams?category=ssc',
    Icon: Landmark,
  },
  {
    key: 'banking',
    label: 'Banking',
    href: '/exams?category=banking',
    Icon: Building2,
  },
  {
    key: 'railways',
    label: 'Railway',
    href: '/exams?category=railways',
    Icon: TrainFront,
  },
  {
    key: 'upsc',
    label: 'UPSC',
    href: '/exams?category=upsc-state-psc',
    Icon: Shield,
  },
  {
    key: 'uppsc',
    label: 'UPPSC',
    href: '/exams?category=upsc-state-psc&exam=uppsc-pcs',
    Icon: Award,
  },
  {
    key: 'police',
    label: 'Police',
    href: '/exams?category=police',
    Icon: BadgeCheck,
  },
];

export default function ExamSelectionBar({ categories = [] }) {
  const categorySlugs = new Set(categories.map((c) => c.slug));

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_8px_30px_rgba(14,19,36,0.05)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
          <div className="shrink-0 lg:w-44 lg:border-r lg:border-[#E2E8F0] lg:pr-5">
            <h2 className="text-base font-bold leading-snug text-[#0E1324]">
              Choose Your Examination
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              SSC · Police · UPSC · NEET
            </p>
          </div>

          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1 lg:grid lg:flex-1 lg:grid-cols-7 lg:overflow-visible lg:pb-0">
            {PRIMARY_CATEGORIES.map((item) => {
              const Icon = item.Icon;
              const targetHref =
                item.key === 'railways' &&
                !categorySlugs.has('railways') &&
                categorySlugs.has('ssc-banking-railways')
                  ? '/exams'
                  : item.href;

              return (
                <Link
                  key={item.key}
                  href={targetHref}
                  prefetch={true}
                  className="group flex min-w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 text-center transition hover:border-[#FF6B00]/70 hover:bg-[#FFF7ED]/50 hover:shadow-xs lg:min-w-0"
                >
                  <Icon className="h-6 w-6 text-[#0E1324] transition group-hover:text-[#FF6B00]" />
                  <span className="text-xs font-semibold text-[#0E1324]">
                    {item.label}
                  </span>
                </Link>
              );
            })}

            <Link
              href="/exams"
              prefetch={true}
              className="group flex min-w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F3F8FF] px-3 py-3 text-center text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED] lg:min-w-0"
            >
              <LayoutGrid className="h-6 w-6 text-[#0E1324] transition group-hover:text-[#FF6B00]" />
              <span className="inline-flex items-center gap-1 text-xs font-bold">
                <span>More</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#FF6B00]" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
