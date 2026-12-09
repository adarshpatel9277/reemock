'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BadgeCheck,
  Building2,
  ChevronDown,
  ChevronUp,
  Landmark,
  LayoutGrid,
  Shield,
  TrainFront,
} from 'lucide-react';
import { useSiteLang } from '@/components/SiteLangProvider';

const PRIMARY_EXAMS = [
  { key: 'ssc', label: 'SSC', labelHi: 'SSC', Icon: Landmark },
  { key: 'bank', label: 'Banking', labelHi: 'बैंकिंग', Icon: Building2 },
  { key: 'rail', label: 'Railway', labelHi: 'रेलवे', Icon: TrainFront },
  { key: 'upsc', label: 'UPSC', labelHi: 'UPSC', Icon: Shield },
  { key: 'uppsc', label: 'UPPSC', labelHi: 'UPPSC', Icon: Award },
  { key: 'police', label: 'Police', labelHi: 'पुलिस', Icon: BadgeCheck },
];

function findMatchingExamHref(keyword, flatExams) {
  const found = flatExams.find(
    (ex) =>
      ex.name?.toLowerCase().includes(keyword) ||
      ex.slug?.toLowerCase().includes(keyword) ||
      ex.categoryName?.toLowerCase().includes(keyword)
  );
  if (found?.slug) {
    return `/exams/${found.slug}`;
  }
  return `/mocks?q=${encodeURIComponent(keyword)}`;
}

export default function ExamSelectionBar({ categories = [] }) {
  const lang = useSiteLang();
  const [showMore, setShowMore] = useState(false);

  const flatExams = useMemo(() => {
    const list = [];
    categories.forEach((cat) => {
      (cat.exams ?? [])
        .filter((ex) => ex.is_active !== false)
        .forEach((ex) => {
          list.push({ ...ex, categoryName: cat.name });
        });
    });
    return list;
  }, [categories]);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_8px_30px_rgba(16,24,39,0.06)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
          <div className="shrink-0 lg:w-40 lg:border-r lg:border-slate-200 lg:pr-5">
            <h2 className="text-base font-bold leading-snug text-[#101827]">
              {lang === 'hi'
                ? 'अपनी परीक्षा चुनें'
                : 'Choose Your Examination'}
            </h2>
          </div>

          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1 lg:grid lg:flex-1 lg:grid-cols-7 lg:overflow-visible lg:pb-0">
            {PRIMARY_EXAMS.map((item) => {
              const Icon = item.Icon;
              const href = findMatchingExamHref(item.key, flatExams);
              return (
                <Link
                  key={item.key}
                  href={href}
                  className="group flex min-w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-3 py-3 text-center transition hover:border-[#F36B21]/60 hover:bg-white hover:shadow-xs lg:min-w-0"
                >
                  <Icon className="h-6 w-6 text-[#101827] transition group-hover:text-[#F36B21]" />
                  <span className="text-xs font-semibold text-[#101827]">
                    {lang === 'hi' ? item.labelHi : item.label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setShowMore((prev) => !prev)}
              aria-expanded={showMore}
              className={`flex min-w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-center transition lg:min-w-0 ${
                showMore
                  ? 'border-[#F36B21] bg-[#FFF4EC] text-[#101827]'
                  : 'border-slate-200/80 bg-[#F5F7FA] text-[#101827] hover:border-[#F36B21]/60 hover:bg-white'
              }`}
            >
              <LayoutGrid className="h-6 w-6 text-[#101827]" />
              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                <span>{lang === 'hi' ? 'अन्य' : 'More'}</span>
                {showMore ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </span>
            </button>
          </div>
        </div>

        {showMore && (
          <div className="mt-4 border-t border-slate-200 pt-4">
            {categories.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((cat) => {
                  const activeExams = (cat.exams ?? []).filter(
                    (ex) => ex.is_active !== false
                  );
                  return (
                    <div
                      key={cat.id}
                      className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        {cat.name}
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {activeExams.length > 0 ? (
                          activeExams.map((ex) => (
                            <Link
                              key={ex.id}
                              href={`/exams/${ex.slug}`}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#101827] transition hover:border-[#F36B21] hover:text-[#F36B21]"
                            >
                              {ex.name}
                            </Link>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            Coming soon
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F7FA] px-4 py-3 text-xs text-slate-600">
                <span>
                  Explore all available Mock Tests, PYQs, and Daily Quizzes across national &amp; state exams.
                </span>
                <div className="flex gap-2">
                  <Link
                    href="/mocks"
                    className="rounded-full bg-[#101827] px-3.5 py-1.5 font-semibold text-white"
                  >
                    Browse All Mocks
                  </Link>
                  <Link
                    href="/pyq"
                    className="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-[#101827]"
                  >
                    PYQ Library
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
