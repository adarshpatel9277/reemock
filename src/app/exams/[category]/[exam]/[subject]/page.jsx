import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Play } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ExplorerBreadcrumb from '@/components/ExplorerBreadcrumb';
import { createPublicClient } from '@/lib/supabase/public';
import {
  decodeSlug,
  getCompetitiveExplorerData,
  toSlug,
} from '@/lib/explorerData';

export const dynamic = 'force-dynamic';

export default async function ExamSubjectSlotsPage({ params }) {
  const { category, exam, subject } = await params;
  const cleanCategory = decodeSlug(category);
  const cleanExam = decodeSlug(exam);
  const cleanSubject = decodeSlug(subject);

  const db = createPublicClient();
  const { categories, exams, subjects, slotsIndex } =
    await getCompetitiveExplorerData(db);

  const catRow = categories.find(
    (c) => decodeSlug(c.slug) === cleanCategory || toSlug(c.name) === cleanCategory
  );
  const examRow = exams.find(
    (e) =>
      (decodeSlug(e.slug) === cleanExam || toSlug(e.name) === cleanExam) &&
      (!catRow || e.category_id === catRow.id)
  );
  if (!catRow || !examRow) {
    notFound();
  }

  const subjectRow = subjects.find(
    (s) =>
      s.exam_id === examRow.id &&
      (decodeSlug(s.slug) === cleanSubject || toSlug(s.name) === cleanSubject)
  );
  if (!subjectRow) {
    notFound();
  }

  const slotsBucket = slotsIndex?.[examRow.id]?.[subjectRow.id] || {};
  const slots = Array.from({ length: 50 }, (_, idx) => {
    const slotNum = idx + 1;
    const matched = slotsBucket[slotNum] || null;
    return {
      slotNum,
      code: `#${String(slotNum).padStart(3, '0')}`,
      test: matched,
    };
  });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E1324]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ExplorerBreadcrumb
          items={[
            { label: 'Exams', href: '/exams' },
            { label: catRow.name, href: `/exams/${catRow.slug}` },
            { label: examRow.name, href: `/exams/${catRow.slug}/${examRow.slug}` },
            { label: subjectRow.name },
          ]}
        />

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
            {examRow.name} • Subject Practice
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0E1324] sm:text-3xl">
            {subjectRow.name} — 50 Practice Slots
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            All 50 slots are unlocked for practice. Click any live slot to launch the fullscreen bilingual CBT exam room, or practice from the question bank.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {slots.map(({ slotNum, code, test }) => {
            const href = test
              ? `/test/${test.id}`
              : `/practice?exam=${encodeURIComponent(examRow.id)}&section=${encodeURIComponent(subjectRow.name)}`;
            return (
              <Link
                key={slotNum}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#FF6B00] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0E1324]">
                      Slot {code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        test
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F3F8FF] text-[#0E1324]'
                      }`}
                    >
                      {test ? 'Live' : 'Open'}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug text-slate-700">
                    {test
                      ? test.title
                      : `${subjectRow.name} Practice Set ${code}`}
                  </p>
                  {test && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {test.questionCount > 0 ? `${test.questionCount} Qs • ` : ''}
                      {test.duration_minutes} min
                    </p>
                  )}
                </div>

                <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00] group-hover:underline">
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Slot</span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
